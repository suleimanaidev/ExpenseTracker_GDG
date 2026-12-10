import { User } from '../models/User.js';
import { Expense } from '../models/Expense.js';

/**
 * Aggregates platform-wide statistical metrics.
 */
export const getPlatformStats = async () => {
  const [totalUsers, expenses] = await Promise.all([
    User.countDocuments(),
    Expense.find({}).select('amountMinor').lean(),
  ]);

  const totalTransactions = expenses.length;
  const totalAmountMinor = expenses.reduce((sum, e) => sum + Number(e.amountMinor || 0), 0);
  const totalAmountTracked = totalAmountMinor / 100;

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
  const recentUsersCount = await User.countDocuments({ createdAt: { $gte: sevenDaysAgo } });

  return {
    totalUsers,
    totalTransactions,
    totalAmountTracked,
    recentUsersCount,
  };
};

/**
 * Retrieves all registered users with their individual transaction count and spend total.
 */
export const getUsersWithMetrics = async () => {
  const [users, expenses] = await Promise.all([
    User.find({}).sort({ createdAt: -1 }).lean(),
    Expense.find({}).select('user amountMinor').lean(),
  ]);

  const byUser = new Map();
  for (const exp of expenses) {
    const uid = String(exp.user);
    const prev = byUser.get(uid) || { txCount: 0, totalMinor: 0 };
    prev.txCount += 1;
    prev.totalMinor += Number(exp.amountMinor || 0);
    byUser.set(uid, prev);
  }

  return users.map((u) => {
    const stats = byUser.get(String(u.id)) || { txCount: 0, totalMinor: 0 };
    return {
      id: String(u.id),
      email: u.email,
      full_name: u.fullName || '',
      joined_at: u.createdAt,
      txCount: stats.txCount,
      totalSpent: stats.totalMinor / 100,
    };
  });
};
