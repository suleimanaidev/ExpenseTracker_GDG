import { Expense } from '../models/Expense.js';
import { Bill } from '../models/Bill.js';
import { deleteBillFile } from '../services/billStorageService.js';
import { isValidId } from '../utils/supabaseModel.js';
import { amountToMinor, calculateBudgetStatus } from '../utils/financeCalculations.js';

/**
 * Renders a Date as `YYYY-MM-DD` in local terms, the same way billController
 * stores issue dates: a calendar day, not an instant. Duplicated here rather
 * than imported because billController imports from this file already.
 */
const dateOnly = (value) => {
  if (!value) return null;
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;
};

/**
 * Keeps the invoice that generated this transaction in step with it.
 *
 * Saving a bill writes one linked Expense, and that row is editable in
 * Transactions. Without this the two would disagree about the price, category
 * and date: the bills list, the overview widget and the AI insight would all
 * keep quoting the bill's stale copy after the transaction moved.
 *
 * `changes` says which fields the caller actually touched, so an edit of only
 * the note never disturbs the invoice's money.
 */
const syncLinkedBill = async (expense, userId, changes) => {
  const linkedBill = await Bill.findOne({ expense: expense._id, user: userId });
  if (!linkedBill) return null;

  const set = {};

  if (changes.amount) {
    // The transaction's amount is now the invoice's price. Subtotal follows so
    // the invoice's own arithmetic (subtotal + tax - discount = total) still
    // reads correctly on the document.
    set.totalMinor = Number(expense.amountMinor);
    set.subtotalMinor = Math.max(
      0,
      Number(expense.amountMinor) -
        Number(linkedBill.taxMinor || 0) +
        Number(linkedBill.discountMinor || 0)
    );
  }

  if (changes.category) {
    set.category = expense.category;
    set.categoryRef = expense.categoryRef ?? null;
  }

  if (changes.date) {
    set.issueDate = new Date(`${dateOnly(expense.date)}T00:00:00`);
  }

  if (Object.keys(set).length === 0) return null;

  const updated = await Bill.findOneAndUpdate(
    { expense: expense._id, user: userId },
    { $set: set },
    { new: true }
  );
  return updated;
};

// Helper: Calculate total spent for the current month and compare with user budget
export const checkUserBudget = async (userId, monthlyBudget) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const expenses = await Expense.find({
    user: userId,
    date: { $gte: startOfMonth, $lte: endOfMonth },
  })
    .select('amountMinor')
    .lean();

  const totalMinor = expenses.reduce((sum, e) => sum + Number(e.amountMinor || 0), 0);
  const totalSpent = totalMinor / 100;
  return calculateBudgetStatus(totalSpent, monthlyBudget);
};

export const getExpenses = async (req, res, next) => {
  try {
    const { dateFrom, dateTo, category, search, sortBy, page, limit } = req.query;

    const query = { user: req.user._id };

    if (dateFrom || dateTo) {
      query.date = {};
      if (dateFrom) {
        query.date.$gte = new Date(dateFrom);
      }
      if (dateTo) {
        // Include full day if only date is passed
        const end = new Date(dateTo);
        if (dateTo.length <= 10) {
          end.setHours(23, 59, 59, 999);
        }
        query.date.$lte = end;
      }
    }

    if (category && category !== 'All') {
      query.category = category;
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), 'i');
      query.$or = [{ note: regex }, { category: regex }];
    }

    // Sort order
    let sortObj = { date: -1, createdAt: -1 };
    if (sortBy === 'date-asc') {
      sortObj = { date: 1, createdAt: 1 };
    } else if (sortBy === 'date-desc') {
      sortObj = { date: -1, createdAt: -1 };
    } else if (sortBy === 'amount-asc') {
      sortObj = { amountMinor: 1 };
    } else if (sortBy === 'amount-desc') {
      sortObj = { amountMinor: -1 };
    }

    let expensesQuery = Expense.find(query).sort(sortObj);

    // Optional pagination
    if (page && limit) {
      const pageNum = Math.max(1, parseInt(page, 10));
      const limitNum = Math.max(1, parseInt(limit, 10));
      expensesQuery = expensesQuery.skip((pageNum - 1) * limitNum).limit(limitNum);
    }

    const expenses = await expensesQuery.exec();

    // Map to JSON ensuring contract shape with `id`, `spent_at`, `amount`
    return res.json(expenses.map((e) => e.toJSON()));
  } catch (err) {
    next(err);
  }
};

export const createExpense = async (req, res, next) => {
  try {
    const { amount, category, category_id, note, spent_at, date } = req.body;

    const amountMinor = amountToMinor(amount);
    const expenseDate = spent_at ? new Date(spent_at) : date ? new Date(date) : new Date();

    let validCatRef = null;
    if (category_id && isValidId(category_id)) {
      validCatRef = String(category_id);
    }

    const expense = await Expense.create({
      user: req.user._id,
      category: category.trim(),
      categoryRef: validCatRef,
      amountMinor,
      note: (note || '').trim(),
      date: expenseDate,
    });

    const budgetStatus = await checkUserBudget(req.user._id, req.user.monthlyBudget);

    return res.status(201).json({
      expense: expense.toJSON(),
      ...budgetStatus,
    });
  } catch (err) {
    next(err);
  }
};

export const updateExpense = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // Scoped by req.user._id to prevent horizontal privilege escalation
    const expense = await Expense.findOne({ _id: id, user: req.user._id });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    const { amount, category, category_id, note, spent_at, date } = req.body;

    if (amount !== undefined) {
      expense.amountMinor = amountToMinor(amount);
    }
    if (category !== undefined) {
      expense.category = category.trim();
    }
    if (category_id !== undefined) {
      expense.categoryRef = isValidId(category_id) ? String(category_id) : null;
    }
    if (note !== undefined) {
      expense.note = (note || '').trim();
    }
    if (spent_at !== undefined || date !== undefined) {
      expense.date = new Date(spent_at || date);
    }

    await expense.save();

    // The invoice this transaction came from must quote the same price,
    // category and day, otherwise the bills list and the AI insight keep
    // showing the old figures after the transaction was edited here.
    const linkedBill = await syncLinkedBill(expense, req.user._id, {
      amount: amount !== undefined,
      category: category !== undefined,
      date: spent_at !== undefined || date !== undefined,
    });

    const budgetStatus = await checkUserBudget(req.user._id, req.user.monthlyBudget);

    return res.json({
      expense: expense.toJSON(),
      ...(linkedBill ? { bill: linkedBill.toJSON() } : {}),
      ...budgetStatus,
    });
  } catch (err) {
    next(err);
  }
};

export const deleteExpense = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!isValidId(id)) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    // Scoped by req.user._id. Look the invoice up before removing the row:
    // deleting a bill-linked transaction must also remove its invoice,
    // otherwise the bills list keeps quoting a payable whose spending no
    // longer exists anywhere.
    const linkedBill = await Bill.findOne({ expense: id, user: req.user._id });

    const expense = await Expense.findOneAndDelete({ _id: id, user: req.user._id });
    if (!expense) {
      return res.status(404).json({ error: 'Expense not found' });
    }

    if (linkedBill) {
      await Bill.deleteOne({ id: linkedBill.id });
      if (linkedBill.file?.storageKey) {
        await deleteBillFile(linkedBill.file.storageKey).catch(() => {});
      }
    }

    return res.json({
      message: 'Expense deleted successfully',
      data: expense.toJSON(),
      ...(linkedBill ? { bill: { deleted: true, id: linkedBill.id } } : {}),
    });
  } catch (err) {
    next(err);
  }
};
