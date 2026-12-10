import crypto from 'node:crypto';
import { isValidId } from '../utils/supabaseModel.js';
import { User } from '../models/User.js';
import { Expense } from '../models/Expense.js';
import { Bill } from '../models/Bill.js';
import { Category } from '../models/Category.js';
import { AuditLog } from '../models/AuditLog.js';
import { AiUsage } from '../models/AiUsage.js';
import { PlatformSettings } from '../models/PlatformSettings.js';
import { invalidateMaintenanceCache } from '../middleware/maintenance.js';
import { pingDB } from '../config/db.js';
import { openBillFile } from '../services/billStorageService.js';
import { getPlatformStats } from '../services/statsService.js';
import { writeAuditLog } from '../services/auditService.js';
import { deleteBillFile } from '../services/billStorageService.js';
import { generateAIChatResponse } from '../services/aiService.js';
import { remember } from '../utils/cache.js';
import { isRedisReady, pingRedis } from '../config/redis.js';
import { configuredProviders, providerOrder } from '../services/aiProviders.js';
import { getAiQuotaSnapshot } from '../services/aiQuota.js';

const ADMIN_CACHE_SECONDS = 60;
const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const parsePage = (value) => Math.min(Math.max(Number.parseInt(value, 10) || 1, 1), 100000);
const parseLimit = (value) => Math.min(Math.max(Number.parseInt(value, 10) || 25, 1), 100);

const dateFromRange = (range = '30d') => {
  const now = new Date();
  const start = new Date(now);
  if (range === '7d') start.setDate(start.getDate() - 7);
  else if (range === '90d') start.setDate(start.getDate() - 90);
  else if (range === '12m') start.setMonth(start.getMonth() - 12);
  else start.setDate(start.getDate() - 30);
  return { start, end: now };
};

async function fetchUsersWithMetrics(match, sortSpec, skip, limit) {
  const [users, total] = await Promise.all([
    User.find(match).sort(sortSpec).skip(skip).limit(limit).lean(),
    User.countDocuments(match),
  ]);
  const userIds = users.map((u) => String(u.id));
  const [expenses, bills] = userIds.length
    ? await Promise.all([
        Expense.find({ user: { $in: userIds } })
          .select('user amountMinor')
          .lean(),
        Bill.find({ user: { $in: userIds } })
          .select('user')
          .lean(),
      ])
    : [[], []];

  const expMap = new Map();
  for (const e of expenses) {
    const uid = String(e.user);
    const cur = expMap.get(uid) || { count: 0, totalMinor: 0 };
    cur.count += 1;
    cur.totalMinor += Number(e.amountMinor || 0);
    expMap.set(uid, cur);
  }
  const billCountMap = new Map();
  for (const b of bills) {
    const uid = String(b.user);
    billCountMap.set(uid, (billCountMap.get(uid) || 0) + 1);
  }

  const now = Date.now();
  const rows = users.map((u) => {
    const uid = String(u.id);
    const exp = expMap.get(uid) || { count: 0, totalMinor: 0 };
    return {
      id: uid,
      fullName: u.fullName,
      email: u.email,
      isAdmin: u.isAdmin,
      isSuspended: u.isSuspended,
      lockUntil: u.lockUntil,
      isLocked: Boolean(u.lockUntil && new Date(u.lockUntil).getTime() > now),
      createdAt: u.createdAt,
      lastLoginAt: u.lastLoginAt,
      monthlyBudget: u.monthlyBudget,
      currency: u.currency,
      expenseCount: exp.count,
      totalSpent: exp.totalMinor / 100,
      billsCount: billCountMap.get(uid) || 0,
    };
  });

  return { rows, total };
}

export const getStats = async (req, res, next) => {
  try {
    const stats = await getPlatformStats();
    return res.json(stats);
  } catch (err) {
    next(err);
  }
};

export const getUsers = async (req, res, next) => {
  try {
    const {
      search = '',
      role = 'all',
      status = 'all',
      sort = '-createdAt',
      page = 1,
      limit = 25,
    } = req.query;
    const match = {};
    if (search.trim()) {
      const expression = new RegExp(escapeRegex(search.trim()), 'i');
      match.$or = [{ email: expression }, { fullName: expression }];
    }
    if (role === 'admin') match.isAdmin = true;
    if (role === 'user') match.isAdmin = false;
    if (status === 'active') match.isSuspended = { $ne: true };
    if (status === 'suspended') match.isSuspended = true;

    const sortField = ['createdAt', 'email', 'lastLoginAt', 'fullName'].includes(
      String(sort).replace(/^-/, '')
    )
      ? String(sort).replace(/^-/, '')
      : 'createdAt';
    const sortDirection = String(sort).startsWith('-') ? -1 : 1;
    const pageNumber = parsePage(page);
    const pageSize = parseLimit(limit);
    const result = await fetchUsersWithMetrics(
      match,
      { [sortField]: sortDirection },
      (pageNumber - 1) * pageSize,
      pageSize
    );
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.list.view',
      targetType: 'User',
      metadata: { page: pageNumber, limit: pageSize },
      req,
    });
    return res.json({
      users: result.rows,
      pagination: {
        page: pageNumber,
        limit: pageSize,
        total: result.total,
        pages: Math.ceil(result.total / pageSize),
      },
    });
  } catch (err) {
    next(err);
  }
};

export const getCharts = async (req, res, next) => {
  try {
    const range = ['7d', '30d', '90d', '12m'].includes(req.query.range) ? req.query.range : '30d';
    const payload = await remember(`admin:charts:${range}`, ADMIN_CACHE_SECONDS, async () => {
      const { start, end } = dateFromRange(range);
      const [recentUsers, recentExpenses, allExpenses, allBills] = await Promise.all([
        User.find({ createdAt: { $gte: start, $lte: end } })
          .select('createdAt')
          .lean(),
        Expense.find({ date: { $gte: start, $lte: end } })
          .select('date amountMinor')
          .lean(),
        Expense.find({}).select('category amountMinor').lean(),
        Bill.find({}).select('status').lean(),
      ]);

      const signupMap = new Map();
      for (const u of recentUsers) {
        const day = new Date(u.createdAt).toISOString().slice(0, 10);
        signupMap.set(day, (signupMap.get(day) || 0) + 1);
      }
      const signups = Array.from(signupMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([_id, count]) => ({ _id, count }));

      const volumeMap = new Map();
      for (const e of recentExpenses) {
        const month = new Date(e.date).toISOString().slice(0, 7);
        volumeMap.set(month, (volumeMap.get(month) || 0) + Number(e.amountMinor || 0));
      }
      const volume = Array.from(volumeMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([_id, totalMinor]) => ({ _id, totalMinor }));

      const catMap = new Map();
      for (const e of allExpenses) {
        const cur = catMap.get(e.category) || { totalMinor: 0, count: 0 };
        cur.totalMinor += Number(e.amountMinor || 0);
        cur.count += 1;
        catMap.set(e.category, cur);
      }
      const categories = Array.from(catMap.entries())
        .map(([_id, v]) => ({ _id, ...v }))
        .sort((a, b) => b.totalMinor - a.totalMinor)
        .slice(0, 10);

      const billMap = new Map();
      for (const b of allBills) {
        billMap.set(b.status, (billMap.get(b.status) || 0) + 1);
      }
      const billsByStatus = Array.from(billMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([_id, count]) => ({ _id, count }));
      return {
        signups,
        volume: volume.map((row) => ({ ...row, total: row.totalMinor / 100 })),
        categories: categories.map((row) => ({ ...row, total: row.totalMinor / 100 })),
        billsByStatus,
      };
    });
    return res.json(payload);
  } catch (err) {
    next(err);
  }
};

export const getOverviewStats = async (req, res, next) => {
  try {
    const range = ['7d', '30d', '90d', '12m'].includes(req.query.range) ? req.query.range : '30d';
    const value = await remember(`admin:stats:${range}`, ADMIN_CACHE_SECONDS, async () => {
      const { start, end } = dateFromRange(range);
      const [base, activeUsers, signups7, signups30, totalBills, scannedBills, unpaidBills] =
        await Promise.all([
          getPlatformStats(),
          User.countDocuments({
            lastLoginAt: { $gte: new Date(Date.now() - 30 * 86400000) },
            isSuspended: { $ne: true },
          }),
          User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 7 * 86400000) } }),
          User.countDocuments({ createdAt: { $gte: new Date(Date.now() - 30 * 86400000) } }),
          Bill.countDocuments(),
          Bill.countDocuments({ source: 'scanned' }),
          Bill.countDocuments({
            $or: [
              { status: 'unpaid' },
              { status: 'overdue' },
              { dueDate: { $lt: end }, status: 'unpaid' },
            ],
          }),
        ]);
      return {
        ...base,
        activeUsers,
        newSignups7d: signups7,
        newSignups30d: signups30,
        totalBills,
        billsScannedByAi: scannedBills,
        unpaidOrOverdueBills: unpaidBills,
        rangeStart: start,
        rangeEnd: end,
      };
    });
    return res.json(value);
  } catch (err) {
    next(err);
  }
};

export const getUserDetail = async (req, res, next) => {
  try {
    if (!isValidId(req.params.userId)) return res.status(404).json({ error: 'User not found' });
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const [expenses, bills] = await Promise.all([
      Expense.find({ user: user._id }).sort({ date: -1 }).limit(20),
      Bill.find({ user: user._id }).sort({ issueDate: -1 }).limit(20).select('-file.storageKey'),
    ]);
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.detail.view',
      targetType: 'User',
      targetId: user._id,
      metadata: { expenseCount: expenses.length, billCount: bills.length },
      req,
    });
    return res.json({
      user: user.toJSON(),
      expenses: expenses.map((item) => item.toJSON()),
      bills: bills.map((item) => item.toJSON()),
      aiUsage: [],
    });
  } catch (err) {
    next(err);
  }
};

const countAdmins = () => User.countDocuments({ isAdmin: true });

export const updateUserStatus = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.isSuspended = req.body.suspended;
    await user.save();
    await writeAuditLog({
      actor: req.user._id,
      action: user.isSuspended ? 'user.suspend' : 'user.unsuspend',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
      req,
    });
    return res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

export const unlockUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    user.failedLoginCount = 0;
    user.lockUntil = null;
    await user.save();
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.unlock',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
      req,
    });
    return res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};
export const updateUserRole = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user._id.equals(req.user._id))
      return res.status(400).json({ error: 'You cannot change your own admin role' });
    if (!req.body.isAdmin && user.isAdmin && (await countAdmins()) <= 1) {
      return res.status(400).json({ error: 'The last remaining admin cannot be demoted' });
    }
    user.isAdmin = req.body.isAdmin;
    await user.save();
    await writeAuditLog({
      actor: req.user._id,
      action: user.isAdmin ? 'user.promote' : 'user.demote',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
      req,
    });
    return res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

export const resetUserPassword = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    const rawToken = crypto.randomBytes(32).toString('hex');
    user.passwordResetTokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    user.passwordResetExpiresAt = new Date(Date.now() + 15 * 60 * 1000);
    await user.save();
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.password_reset_requested',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
      req,
    });
    return res.json({
      message:
        'A one-time password reset token was generated and will be delivered through the configured reset channel.',
    });
  } catch (err) {
    next(err);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.userId);
    if (!user) return res.status(404).json({ error: 'User not found' });
    if (user._id.equals(req.user._id))
      return res.status(400).json({ error: 'You cannot delete your own account' });
    if (user.isAdmin && (await countAdmins()) <= 1)
      return res.status(400).json({ error: 'The last remaining admin cannot be deleted' });
    if (req.body.confirmEmail !== user.email)
      return res.status(400).json({ error: 'Type the user email to confirm deletion' });
    const bills = await Bill.find({ user: user._id }).select('file.storageKey');
    await Promise.all(bills.map((bill) => deleteBillFile(bill.file?.storageKey)));
    await Promise.all([
      Expense.deleteMany({ user: user._id }),
      Category.deleteMany({ user: user._id }),
      Bill.deleteMany({ user: user._id }),
      User.deleteOne({ _id: user._id }),
    ]);
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.delete',
      targetType: 'User',
      targetId: user._id,
      metadata: { email: user.email },
      req,
    });
    return res.json({ message: 'User and related data deleted' });
  } catch (err) {
    next(err);
  }
};

export const getAiUsage = async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const limit = parseLimit(req.query.limit);
    const [rows, allUsage] = await Promise.all([
      AiUsage.find({})
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'email fullName')
        .lean(),
      AiUsage.find({}).select('success latencyMs').lean(),
    ]);
    const calls = allUsage.length;
    const successes = allUsage.filter((u) => u.success).length;
    const averageLatencyMs = calls
      ? allUsage.reduce((sum, u) => sum + Number(u.latencyMs || 0), 0) / calls
      : 0;
    return res.json({
      usage: rows,
      summary: { calls, successes, averageLatencyMs },
      pagination: { page, limit },
    });
  } catch (err) {
    next(err);
  }
};

export const adminAiChat = async (req, res, next) => {
  try {
    const question = req.body.question.trim();
    const [users, allExpenses, allBills] = await Promise.all([
      User.find({})
        .select('email fullName isAdmin isSuspended createdAt lastLoginAt monthlyBudget currency')
        .sort({ createdAt: -1 })
        .limit(500)
        .lean(),
      Expense.find({}).select('user amountMinor category').lean(),
      Bill.find({}).select('user totalMinor status').lean(),
    ]);

    const expenseByUser = new Map();
    for (const e of allExpenses) {
      const uid = String(e.user);
      const cur = expenseByUser.get(uid) || { count: 0, totalMinor: 0, categories: new Set() };
      cur.count += 1;
      cur.totalMinor += Number(e.amountMinor || 0);
      if (e.category) cur.categories.add(e.category);
      expenseByUser.set(uid, cur);
    }
    const billByUser = new Map();
    for (const b of allBills) {
      const uid = String(b.user);
      const cur = billByUser.get(uid) || { count: 0, totalMinor: 0, unpaid: 0 };
      cur.count += 1;
      cur.totalMinor += Number(b.totalMinor || 0);
      if (b.status !== 'paid') cur.unpaid += 1;
      billByUser.set(uid, cur);
    }
    const directory = users.map((user) => {
      const expenses = expenseByUser.get(String(user._id)) || {};
      const bills = billByUser.get(String(user._id)) || {};
      const categoriesArr = expenses.categories ? Array.from(expenses.categories) : [];
      return {
        id: String(user._id),
        name: user.fullName || 'Unnamed user',
        email: user.email,
        role: user.isAdmin ? 'admin' : 'user',
        status: user.isSuspended ? 'suspended' : 'active',
        joinedAt: user.createdAt,
        lastLoginAt: user.lastLoginAt,
        budget: user.monthlyBudget,
        currency: user.currency,
        expenseCount: expenses.count || 0,
        totalSpent: (expenses.totalMinor || 0) / 100,
        categories: categoriesArr,
        billCount: bills.count || 0,
        billTotal: (bills.totalMinor || 0) / 100,
        unpaidBills: bills.unpaid || 0,
      };
    });

    const result = await generateAIChatResponse(
      question,
      req.body.history || [],
      `You are Ledger Admin AI. Answer the administrator's question using only the platform directory below.
You may answer questions about users, account status, budgets, expense totals, categories, bills, signups, and activity.
Never invent values, passwords, tokens, prompts, file contents, or information not in the directory.
Be concise and mention when the requested information is not available.
Platform directory: ${JSON.stringify(directory)}`
    );

    return res.json({ answer: result.answers, isFallback: result.isFallback });
  } catch (err) {
    next(err);
  }
};

export const getAuditLogs = async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const limit = parseLimit(req.query.limit);
    const filter = {};
    if (req.query.action) filter.action = new RegExp(`^${escapeRegex(req.query.action)}$`);
    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('actor', 'email fullName')
        .lean(),
      AuditLog.countDocuments(filter),
    ]);
    return res.json({ logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""')}"`;
const sendCsv = (res, filename, headers, rows) => {
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send([headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n'));
};

const parseDateFilters = (query, field) => {
  const filter = {};
  if (query.from || query.to) filter[field] = {};
  if (query.from) filter[field].$gte = new Date(query.from);
  if (query.to) filter[field].$lte = new Date(query.to);
  return filter;
};

export const getPlatformExpenses = async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const limit = parseLimit(req.query.limit);
    const filter = { ...parseDateFilters(req.query, 'date') };
    if (req.query.category)
      filter.category = new RegExp(`^${escapeRegex(req.query.category)}$`, 'i');
    if (isValidId(req.query.user)) filter.user = req.query.user;
    const [expenses, total] = await Promise.all([
      Expense.find(filter)
        .sort({ date: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'email fullName')
        .lean(),
      Expense.countDocuments(filter),
    ]);
    await writeAuditLog({
      actor: req.user._id,
      action: 'expenses.list.view',
      targetType: 'Expense',
      metadata: { page, limit },
      req,
    });
    return res.json({
      expenses,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};

export const getPlatformBills = async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const limit = parseLimit(req.query.limit);
    const filter = { ...parseDateFilters(req.query, 'issueDate') };
    if (req.query.status) filter.status = req.query.status;
    if (req.query.vendor) filter.vendor = new RegExp(escapeRegex(req.query.vendor), 'i');
    if (isValidId(req.query.user)) filter.user = req.query.user;
    const [bills, total] = await Promise.all([
      Bill.find(filter)
        .sort({ issueDate: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-file.storageKey')
        .populate('user', 'email fullName')
        .lean(),
      Bill.countDocuments(filter),
    ]);
    await writeAuditLog({
      actor: req.user._id,
      action: 'bills.list.view',
      targetType: 'Bill',
      metadata: { page, limit },
      req,
    });
    return res.json({ bills, pagination: { page, limit, total, pages: Math.ceil(total / limit) } });
  } catch (err) {
    next(err);
  }
};

export const getAdminBillFile = async (req, res, next) => {
  try {
    if (isValidId(req.params.billId)) {
      const bill = await Bill.findById(req.params.billId).select('file user');
      if (!bill?.file?.storageKey) return res.status(404).json({ error: 'Attachment not found' });
      const file = await openBillFile(bill.file.storageKey, bill.file);
      await writeAuditLog({
        actor: req.user._id,
        action: 'private_file.view',
        targetType: 'Bill',
        targetId: bill._id,
        metadata: { ownerId: String(bill.user) },
        req,
      });
      res.setHeader('Content-Type', file.mimeType);
      res.setHeader(
        'Content-Disposition',
        `inline; filename="${file.filename.replace(/["\r\n]/g, '_')}"`
      );
      return file.stream.pipe(res);
    }
    return res.status(404).json({ error: 'Bill not found' });
  } catch (err) {
    next(err);
  }
};

export const exportData = async (req, res, next) => {
  try {
    const type = req.params.type;
    const limit = 10000;
    if (type === 'users') {
      const users = await User.find({}).sort({ createdAt: -1 }).limit(limit).lean();
      return sendCsv(
        res,
        'ledger-users.csv',
        ['id', 'email', 'fullName', 'role', 'status', 'joinedAt', 'lastLoginAt'],
        users.map((u) => [
          u._id,
          u.email,
          u.fullName,
          u.isAdmin ? 'admin' : 'user',
          u.isSuspended ? 'suspended' : 'active',
          u.createdAt,
          u.lastLoginAt,
        ])
      );
    }
    if (type === 'expenses') {
      const expenses = await Expense.find({})
        .sort({ date: -1 })
        .limit(limit)
        .populate('user', 'email')
        .lean();
      return sendCsv(
        res,
        'ledger-expenses.csv',
        ['id', 'userEmail', 'category', 'amount', 'date', 'note'],
        expenses.map((e) => [e._id, e.user?.email, e.category, e.amountMinor / 100, e.date, e.note])
      );
    }
    if (type === 'bills') {
      const bills = await Bill.find({})
        .sort({ issueDate: -1 })
        .limit(limit)
        .populate('user', 'email')
        .lean();
      return sendCsv(
        res,
        'ledger-bills.csv',
        ['id', 'userEmail', 'vendor', 'total', 'currency', 'status', 'issueDate'],
        bills.map((b) => [
          b._id,
          b.user?.email,
          b.vendor,
          b.totalMinor / 100,
          b.currency,
          b.status,
          b.issueDate,
        ])
      );
    }
    return res.status(400).json({ error: 'Export type must be users, expenses, or bills' });
  } catch (err) {
    next(err);
  }
};

export const getAdminHealth = async (req, res, next) => {
  try {
    const startedAt = Date.now();
    const database = await pingDB();
    const databaseLatencyMs = Date.now() - startedAt;
    const redis = await pingRedis();
    return res.json({
      api: 'ok',
      database,
      databaseLatencyMs,
      redis,
      gemini: process.env.GEMINI_API_KEY ? 'configured' : 'not_configured',
      providers: { configured: configuredProviders(), order: providerOrder() },
      aiToday: await getAiQuotaSnapshot(),
      rateLimiting: { store: isRedisReady() ? 'redis' : 'memory' },
      uptimeSeconds: Math.round(process.uptime()),
      nodeVersion: process.version,
      environment: process.env.NODE_ENV || 'development',
    });
  } catch (err) {
    next(err);
  }
};

export const getAdminSettings = async (req, res, next) => {
  try {
    const settings = await PlatformSettings.findOneAndUpdate(
      { key: 'default' },
      {},
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    return res.json({ settings });
  } catch (err) {
    next(err);
  }
};

export const updateAdminSettings = async (req, res, next) => {
  try {
    const settings = await PlatformSettings.findOneAndUpdate(
      { key: 'default' },
      { $set: req.body },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    await writeAuditLog({
      actor: req.user._id,
      action: 'settings.update',
      targetType: 'PlatformSettings',
      targetId: settings._id,
      metadata: req.body,
      req,
    });
    // Make the maintenance toggle take effect on the next request instead of
    // waiting for the cache window to expire.
    invalidateMaintenanceCache();
    return res.json({ settings });
  } catch (err) {
    next(err);
  }
};

export const updateUserAiLimit = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { $set: { aiDailyLimit: req.body.limit } },
      { new: true, runValidators: true }
    );
    if (!user) return res.status(404).json({ error: 'User not found' });
    await writeAuditLog({
      actor: req.user._id,
      action: 'user.ai_limit.update',
      targetType: 'User',
      targetId: user._id,
      metadata: { limit: req.body.limit },
      req,
    });
    return res.json({ user: user.toJSON() });
  } catch (err) {
    next(err);
  }
};

export const getUserExpenses = async (req, res, next) => {
  try {
    const { userId } = req.params;

    if (!isValidId(userId)) {
      return res.status(404).json({ error: 'User not found' });
    }

    const expenses = await Expense.find({ user: userId }).sort({ date: -1 });

    return res.json({
      expenses: expenses.map((e) => e.toJSON()),
    });
  } catch (err) {
    next(err);
  }
};

/**
 * Platform categories, one row per category per user, with how much that category
 * has actually been spent through. Read-only: categories are the user's own.
 */
export const getPlatformCategories = async (req, res, next) => {
  try {
    const page = parsePage(req.query.page);
    const limit = parseLimit(req.query.limit);
    const match = {};
    if (req.query.search) match.name = new RegExp(escapeRegex(req.query.search), 'i');

    const [catRows, total] = await Promise.all([
      Category.find(match)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .populate('user', 'email')
        .lean(),
      Category.countDocuments(match),
    ]);

    const ownerIds = [
      ...new Set(
        catRows.map((c) =>
          c.user && typeof c.user === 'object' ? String(c.user.id) : String(c.user)
        )
      ),
    ];
    const expenses = ownerIds.length
      ? await Expense.find({ user: { $in: ownerIds } })
          .select('user category amountMinor')
          .lean()
      : [];
    const usageMap = new Map();
    for (const e of expenses) {
      const key = `${e.user}:${e.category}`;
      const cur = usageMap.get(key) || { count: 0, totalMinor: 0 };
      cur.count += 1;
      cur.totalMinor += Number(e.amountMinor || 0);
      usageMap.set(key, cur);
    }

    const categories = catRows.map((c) => {
      const uid = c.user && typeof c.user === 'object' ? String(c.user.id) : String(c.user);
      const ownerEmail = c.user && typeof c.user === 'object' ? c.user.email : null;
      const usage = usageMap.get(`${uid}:${c.name}`) || { count: 0, totalMinor: 0 };
      return {
        id: String(c.id),
        name: c.name,
        createdAt: c.createdAt,
        ownerEmail,
        expenseCount: usage.count,
        totalSpent: usage.totalMinor / 100,
      };
    });

    await writeAuditLog({
      actor: req.user._id,
      action: 'categories.list.view',
      targetType: 'Category',
      metadata: { page, limit },
      req,
    });
    return res.json({
      categories,
      pagination: { page, limit, total, pages: Math.ceil(total / limit) },
    });
  } catch (err) {
    next(err);
  }
};
