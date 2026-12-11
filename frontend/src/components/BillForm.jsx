'use client';

import { useEffect, useState } from 'react';
import api from '../lib/api';
import { todayLocal } from '../lib/dates';
import BillScanner from './BillScanner';

// Mirrors SUPPORTED_CURRENCIES in backend/utils/billCalculations.js. The server
// rejects anything outside this list with a 400, so there is no point offering
// more here.
const CURRENCIES = ['PKR', 'USD'];

const STATUSES = [
  { value: 'unpaid', label: 'Unpaid' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
];

// The server rejects a bill with more than MAX_ITEMS line items; capped here so
// the form cannot build a payload that is guaranteed to fail validation.
const MAX_ITEMS = 50;

/**
 * Money handling.
 *
 * The write schema takes major units (4500.50) and the document stores minor
 * units as `totalMinor`, but Bill's `toJSON` transform already exposes `total`,
 * `amount` and `unitPrice` back in major units. So the form reads `total` and
 * `unitPrice` straight off the response and never divides by 100 itself.
 */
const asInput = (value) => (value === null || value === undefined ? '' : String(value));

// Bill's toJSON also emits `issue_date` / `due_date` as local calendar days, which
// is exactly what <input type="date"> wants. Deriving it from the raw ISO
// timestamp instead would roll the day back east of UTC.
const asDate = (value) => (value ? String(value).slice(0, 10) : '');

const emptyLine = () => ({ description: '', quantity: '1', unitPrice: '' });

/** Money to two decimals, the precision the write schema accepts. */
const round2 = (value) => Math.round((Number(value) || 0) * 100) / 100;

/** Sum of every line's quantity × unit price, in major units. */
const linesSum = (items) =>
  round2(
    items.reduce(
      (sum, line) => sum + (parseFloat(line.quantity) || 0) * (parseFloat(line.unitPrice) || 0),
      0
    )
  );

export default function BillForm({ categories, initial, onCancel, onSaved }) {
  const isEdit = Boolean(initial);

  const [vendor, setVendor] = useState(initial?.vendor || '');
  const [invoiceNumber, setInvoiceNumber] = useState(initial?.invoiceNumber || '');
  const [currency, setCurrency] = useState(initial?.currency || 'PKR');
  const [category, setCategory] = useState(initial?.category || categories[0]?.name || 'Other');
  const [issueDate, setIssueDate] = useState(asDate(initial?.issue_date) || todayLocal());
  const [dueDate, setDueDate] = useState(asDate(initial?.due_date));
  const [total, setTotal] = useState(asInput(initial?.total));
  const [status, setStatus] = useState(initial?.status || 'unpaid');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [items, setItems] = useState(() => {
    if (!initial?.items?.length) return [];
    return initial.items.map((item) => ({
      description: item.description || '',
      quantity: String(item.quantity ?? 1),
      unitPrice: asInput(item.unitPrice),
    }));
  });

  // The total follows the line items unless the user (or a scan) set it to
  // something else on purpose — an invoice's total usually includes tax and
  // discount that the line prices alone do not capture.
  const [totalFollowsLines, setTotalFollowsLines] = useState(() => {
    if (!initial?.items?.length) return false;
    return Math.abs(round2(Number(initial.total) || 0) - linesSum(initial.items)) < 0.01;
  });

  const linesTotal = linesSum(items);

  // An empty total with lines present always follows them, so a new bill never
  // submits with "Enter a total greater than zero" after pricing its lines.
  const totalFollows = totalFollowsLines || (items.length > 0 && total.trim() === '');

  // Pricing a line changes the bill's price everywhere it is quoted: the total
  // field, the saved bill, its linked transaction and every summary.
  useEffect(() => {
    if (!totalFollows) return;
    setTotal(String(linesTotal));
  }, [totalFollows, linesTotal]);

  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  // Non-null while the server is holding a rejected save for the user to rule on.
  const [duplicate, setDuplicate] = useState(null);
  // True while the scanner is reading the document, so a save cannot race the
  // autofill and be overwritten by it a moment later.
  const [scanBusy, setScanBusy] = useState(false);

  /**
   * Applies a scan result to the form.
   *
   * `/scan` is strictly read-only — it never writes — so nothing is saved until
   * the user submits. The document stays in browser memory and is re-uploaded as
   * the attachment on save, so the file is sent once for parsing and once for
   * storage. Only a field the scan actually has something for is overwritten, so
   * a partial read does not wipe what the user already typed.
   */
  function applyScan(parsed) {
    if (parsed.vendor) setVendor(parsed.vendor);
    if (parsed.invoiceNumber) setInvoiceNumber(parsed.invoiceNumber);
    if (parsed.issueDate) setIssueDate(parsed.issueDate);
    if (parsed.dueDate) setDueDate(parsed.dueDate);
    if (parsed.currency) setCurrency(parsed.currency);
    if (parsed.total) setTotal(parsed.total);
    if (parsed.suggestedCategory) setCategory(parsed.suggestedCategory);

    if (parsed.items?.length) {
      setItems(
        parsed.items.map((item) => ({
          description: item.description || '',
          quantity: String(item.quantity ?? 1),
          unitPrice: asInput(item.unitPrice),
        }))
      );
    }

    // A scanned total includes tax, discount and rounding the line prices do
    // not capture, so it wins and stops following the lines.
    setTotalFollowsLines(false);
  }

  function updateLine(index, patch) {
    setItems((prev) => prev.map((line, i) => (i === index ? { ...line, ...patch } : line)));
  }

  function removeLine(index) {
    setItems((prev) => prev.filter((_, i) => i !== index));
  }

  async function submit() {
    const amount = parseFloat(total);
    if (!Number.isFinite(amount) || amount <= 0) {
      setError('Enter a total greater than zero.');
      return;
    }
    if (!vendor.trim()) {
      setError('Vendor is required.');
      return;
    }

    setSaving(true);
    setError('');

    const cleanedItems = items
      .filter((line) => line.description.trim())
      .map((line) => ({
        description: line.description.trim(),
        quantity: parseFloat(line.quantity) || 1,
        unitPrice: parseFloat(line.unitPrice) || 0,
        lineTotal:
          Math.round((parseFloat(line.quantity) || 1) * (parseFloat(line.unitPrice) || 0) * 100) /
          100,
      }));

    const payload = {
      vendor: vendor.trim(),
      // null is meaningful: the schema turns it into an unset, which is what
      // keeps an unnumbered bill out of the partial unique index.
      invoiceNumber: invoiceNumber.trim() || null,
      issueDate: issueDate || undefined,
      dueDate: dueDate || null,
      currency,
      category,
      status,
      notes: notes.trim(),
      total: amount,
      items: cleanedItems,
    };

    try {
      let result;

      if (isEdit) {
        // PUT has no multer middleware on the server, so an attachment can only
        // be set at creation time. Sending FormData here would be silently
        // dropped, so edits always go as JSON.
        //
        // `id`, not `_id`: Bill's toJSON deletes _id and exposes id instead.
        result = await api.put(`/api/bills/${initial.id}`, payload);
      } else if (file) {
        // multipart/form-data: every value is a string and `items` has to be
        // JSON-encoded, because a form can only carry flat fields.
        const form = new FormData();
        form.append('vendor', payload.vendor);
        form.append('total', String(payload.total));
        form.append('currency', payload.currency);
        form.append('category', payload.category);
        form.append('status', payload.status);
        form.append('issueDate', payload.issueDate || '');
        form.append('dueDate', payload.dueDate || '');
        form.append('invoiceNumber', payload.invoiceNumber || '');
        form.append('notes', payload.notes);
        form.append('items', JSON.stringify(cleanedItems));
        form.append('bill', file);

        result = await api.post('/api/bills', form);
      } else {
        result = await api.post('/api/bills', payload);
      }

      onSaved(result?.bill);
    } catch (err) {
      const data = err?.data;

      if (err?.status === 409 && data?.code === 'DUPLICATE_BILL') {
        // Show the matching record; duplicate saves have no override path.
        setDuplicate({
          message: data.error,
          existing: data.duplicate,
        });
      } else {
        setError(data?.details?.[0] || err.message || 'Could not save this bill.');
      }
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    submit(false);
  }

  const lineTotal = (line) =>
    Math.round((parseFloat(line.quantity) || 0) * (parseFloat(line.unitPrice) || 0) * 100) / 100;

  return (
    <form onSubmit={handleSubmit} className="expense-form">
      {error && <div className="alert alert--error mb-4">{error}</div>}

      {/* Duplicate consent. Rendered in place of a plain error so the user is
          asked to rule on the collision rather than just told about it. */}
      {duplicate && (
        <div className="bill-duplicate">
          <div className="bill-duplicate-title">
            {duplicate.existing?.vendor || vendor} ·{' '}
            {duplicate.existing?.invoiceNumber || 'no invoice number'}
          </div>
          <div className="bill-duplicate-meta">
            {duplicate.existing?.total !== undefined &&
              duplicate.existing?.total !== null &&
              `${duplicate.existing.total} ${duplicate.existing.currency || ''}`.trim()}
            {duplicate.existing?.issue_date ? ` · ${duplicate.existing.issue_date}` : ''}
          </div>
          <p className="bill-duplicate-text">{duplicate.message}</p>
          <div className="form-actions" style={{ marginTop: '0.75rem' }}>
            <button type="button" className="btn btn--ghost" onClick={() => setDuplicate(null)}>
              Go back
            </button>
          </div>
          <p className="bill-duplicate-text" style={{ marginTop: '0.75rem' }}>
            This bill was not saved again. Change the invoice details only if this is genuinely a
            different bill.
          </p>
        </div>
      )}

      {!duplicate && (
        <>
          {/* One document serves both purposes: it is parsed by the scanner here,
              and uploaded as the attachment on save. */}
          <BillScanner
            file={file}
            onFileChange={setFile}
            onScanned={applyScan}
            onBusyChange={setScanBusy}
          />

          <div className="form-group">
            <label className="form-label">Vendor</label>
            <input
              type="text"
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="e.g. K-Electric"
              className="form-input"
              autoFocus
              required
            />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Invoice Number</label>
              <input
                type="text"
                value={invoiceNumber}
                onChange={(e) => setInvoiceNumber(e.target.value)}
                placeholder="Optional"
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Currency</label>
              <select
                value={currency}
                onChange={(e) => setCurrency(e.target.value)}
                className="form-select"
              >
                {CURRENCIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Issue Date</label>
              <input
                type="date"
                value={issueDate}
                onChange={(e) => setIssueDate(e.target.value)}
                className="form-input"
              />
            </div>
            <div className="form-group">
              <label className="form-label">Due Date</label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="form-input"
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Total</label>
              <input
                type="number"
                value={total}
                onChange={(e) => {
                  setTotal(e.target.value);
                  // Typing a number that matches the lines keeps the follow
                  // alive; anything else means the total is set on purpose.
                  const next = round2(parseFloat(e.target.value) || 0);
                  setTotalFollowsLines(items.length > 0 && Math.abs(next - linesTotal) < 0.01);
                }}
                placeholder="0"
                className="form-input num"
                step="any"
                min="0"
                required
              />
              {items.length > 0 && (
                <p className="form-hint">
                  Line items total {currency} {linesTotal.toFixed(2)}
                  {totalFollows ? ' — used as this bill’s total' : ''}
                </p>
              )}
              {items.length > 0 && !totalFollows && (
                <button
                  type="button"
                  className="btn btn--ghost btn--sm"
                  onClick={() => {
                    setTotal(String(linesTotal));
                    setTotalFollowsLines(true);
                  }}
                >
                  Use line-items total
                </button>
              )}
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="form-select"
              >
                {STATUSES.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="form-select"
            >
              {categories.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </div>

          {/* Line items are stored as bill metadata only; the linked transaction
              always uses the bill total. */}
          <div className="form-group">
            <div className="form-label-row">
              <label className="form-label">Line Items</label>
              {items.length > 0 && (
                <span className="form-hint">
                  {items.length} of {MAX_ITEMS}
                </span>
              )}
            </div>

            {items.map((line, index) => (
              <div className="bill-line" key={index}>
                <input
                  type="text"
                  value={line.description}
                  onChange={(e) => updateLine(index, { description: e.target.value })}
                  placeholder="Description"
                  className="form-input"
                />
                <input
                  type="number"
                  value={line.quantity}
                  onChange={(e) => updateLine(index, { quantity: e.target.value })}
                  placeholder="Qty"
                  className="form-input num"
                  step="any"
                  min="0"
                  aria-label="Quantity"
                />
                <input
                  type="number"
                  value={line.unitPrice}
                  onChange={(e) => updateLine(index, { unitPrice: e.target.value })}
                  placeholder="Unit price"
                  className="form-input num"
                  step="any"
                  min="0"
                  aria-label="Unit price"
                />
                <span className="bill-line-total num">{lineTotal(line).toFixed(2)}</span>
                <button
                  type="button"
                  className="tx-action-btn tx-delete-btn"
                  onClick={() => removeLine(index)}
                  aria-label="Remove line"
                >
                  <svg
                    width="15"
                    height="15"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  >
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              </div>
            ))}

            {items.length < MAX_ITEMS && (
              <button
                type="button"
                className="btn btn--ghost btn--sm mt-4"
                onClick={() => setItems((prev) => [...prev, emptyLine()])}
              >
                Add line
              </button>
            )}
          </div>

          <div className="form-group">
            <label className="form-label">Notes</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional"
              className="form-input"
            />
          </div>

          {/* The document field above is create-only: the server mounts multer on
              POST but not on PUT, so an existing bill's attachment cannot be
              replaced through the API. */}
          <div className="form-actions">
            <button type="button" className="btn btn--ghost" onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="btn btn--gold" disabled={saving || scanBusy}>
              {saving
                ? 'Saving...'
                : scanBusy
                  ? 'Reading document…'
                  : isEdit
                    ? 'Update Bill'
                    : 'Add Bill'}
            </button>
          </div>
        </>
      )}
    </form>
  );
}
