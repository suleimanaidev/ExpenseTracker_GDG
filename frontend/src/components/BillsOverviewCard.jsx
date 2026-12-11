'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { api } from '../lib/api';
import { useData } from '../lib/DataContext';
import { formatCurrency } from '../lib/categories';
import { daysUntil, formatDay } from '../lib/dates';
import '../styles/overview.css';

/**
 * Dashboard bills summary.
 *
 * Saving a bill also writes the linked expense, so its total lands in the
 * overview totals for the month of the bill's date — not necessarily the month
 * it was uploaded in. A bill from August therefore shows up in August's totals.
 * Because that is invisible from a monthly dashboard, this card lists the most
 * recent bills with their category, date and amount (including paid and
 * earlier-month ones) and shows an all-bills total, so nothing the user added
 * can look like it disappeared.
 *
 * The card renders nothing when the API is unavailable (offline demo mode), so
 * it never turns a missing endpoint into a broken dashboard.
 */

const kindOf = (bill) => (bill.invoiceNumber ? 'Invoice' : 'Bill');

const monthKey = (value) => (value ? String(value).slice(0, 7) : '');

const currentMonthKey = (now = new Date()) =>
  `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

const stateOf = (bill) => {
  if (bill.status === 'paid') return { text: 'Paid', tone: 'paid' };

  const due = bill.due_date || bill.dueDate;
  if (!due) return { text: 'No due date', tone: 'normal' };

  const days = daysUntil(due);
  if (bill.status === 'overdue' || (days !== null && days < 0)) {
    return { text: `Overdue since ${formatDay(due)}`, tone: 'overdue' };
  }
  if (days === 0) return { text: 'Due today', tone: 'soon' };
  if (days !== null && days <= 3) {
    return { text: `Due in ${days} ${days === 1 ? 'day' : 'days'}`, tone: 'soon' };
  }
  return { text: `Due ${formatDay(due)}`, tone: 'normal' };
};

export default function BillsOverviewCard() {
  const { currency, entries } = useData();
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  // `entries` changes when DataContext reloads after a bill is saved or
  // deleted, which keeps the widget in step without its own event bus.
  useEffect(() => {
    let cancelled = false;

    Promise.allSettled([api.get('/api/bills/summary'), api.get('/api/bills?limit=100')]).then(
      ([summaryResult, billsResult]) => {
        if (cancelled) return;

        const summary = summaryResult.status === 'fulfilled' ? summaryResult.value : null;
        const bills = billsResult.status === 'fulfilled' ? billsResult.value?.bills || [] : [];

        if (!summary && bills.length === 0) {
          setFailed(true);
          return;
        }

        setData({ summary, bills });
        setFailed(false);
      }
    );

    return () => {
      cancelled = true;
    };
  }, [entries]);

  if (failed || !data) return null;

  const { summary, bills } = data;
  const money = (value) => formatCurrency(value, currency);

  const thisMonthKey = currentMonthKey();
  const monthBills = bills.filter((bill) => monthKey(bill.issue_date) === thisMonthKey);
  const monthTotal = monthBills.reduce((sum, bill) => sum + (Number(bill.total) || 0), 0);
  const allTotal = bills.reduce((sum, bill) => sum + (Number(bill.total) || 0), 0);
  const olderBills = bills.length - monthBills.length;

  const unpaid = summary?.counts?.unpaid || 0;
  const overdue = summary?.counts?.overdue || 0;

  return (
    <section className="card bills-overview" aria-labelledby="bills-overview-title">
      <div className="bills-overview-head">
        <div>
          <h2 className="card-title" id="bills-overview-title">
            Bills &amp; invoices
          </h2>
          <p>
            Each bill counts in the month of its date, the same month as the transaction it creates.
          </p>
        </div>
        <Link className="btn btn--ghost btn--sm" href="/transactions?view=bills">
          View bills
        </Link>
      </div>

      <div className="bills-overview-stats">
        <div>
          <span>This month</span>
          <strong className="num">{money(monthTotal)}</strong>
          <small>
            {monthBills.length} {monthBills.length === 1 ? 'bill counted' : 'bills counted'}
          </small>
        </div>
        <div>
          <span>All bills</span>
          <strong className="num">{money(allTotal)}</strong>
          <small>
            {bills.length} {bills.length === 1 ? 'record' : 'records'}
            {olderBills > 0 ? ` · ${olderBills} in other months` : ''}
          </small>
        </div>
        <div>
          <span>Outstanding</span>
          <strong className="num">{summary ? money(summary.totalOutstanding) : '—'}</strong>
          <small>{summary ? `${unpaid + overdue} to pay` : 'Unavailable'}</small>
        </div>
      </div>

      {bills.length > 0 ? (
        <ul className="bills-overview-list">
          {bills.slice(0, 5).map((bill) => {
            const state = stateOf(bill);
            const kind = kindOf(bill);

            return (
              <li key={bill.id}>
                <span className={`bills-overview-kind bills-overview-kind--${kind.toLowerCase()}`}>
                  {kind}
                </span>

                <div className="bills-overview-bill">
                  <strong>{bill.category || 'Uncategorised'}</strong>
                  <span>
                    {bill.vendor || 'Untitled bill'}
                    {bill.invoiceNumber ? ` · #${bill.invoiceNumber}` : ''}
                    {bill.issue_date ? ` · ${formatDay(bill.issue_date)}` : ''}
                  </span>
                </div>

                <span className={`bills-overview-due bills-overview-due--${state.tone}`}>
                  {state.text}
                </span>

                <strong className="bills-overview-amount num">{money(bill.total)}</strong>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="tx-empty">
          No bills or invoices yet.{' '}
          <Link href="/transactions?view=bills">Add a bill or scan a receipt</Link> and its total is
          recorded here and in that month&apos;s spending.
        </p>
      )}
    </section>
  );
}
