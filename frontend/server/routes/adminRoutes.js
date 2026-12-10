import { Router } from 'express';
import { z } from 'zod';
import {
  getOverviewStats,
  getCharts,
  getUsers,
  getUserDetail,
  getUserExpenses,
  updateUserStatus,
  updateUserRole,
  unlockUser,
  resetUserPassword,
  deleteUser,
  getAiUsage,
  getAuditLogs,
  adminAiChat,
  getPlatformExpenses,
  getPlatformBills,
  getPlatformCategories,
  getAdminBillFile,
  exportData,
  getAdminHealth,
  getAdminSettings,
  updateAdminSettings,
  updateUserAiLimit,
} from '../controllers/adminController.js';
import { authenticate } from '../middleware/auth.js';
import { requireAdmin } from '../middleware/admin.js';
import { validate } from '../middleware/validate.js';
import { adminLimiter } from '../middleware/rateLimiters.js';

const router = Router();

const objectId = z.string().uuid('Invalid id');
const rangeQuery = {
  query: z
    .object({
      range: z.enum(['7d', '30d', '90d', '12m']).optional(),
    })
    .passthrough(),
};
const usersQuery = {
  query: z
    .object({
      search: z.string().max(120).optional(),
      role: z.enum(['all', 'admin', 'user']).optional(),
      status: z.enum(['all', 'active', 'suspended']).optional(),
      sort: z.string().max(30).optional(),
      page: z.coerce.number().int().min(1).max(100000).optional(),
      limit: z.coerce.number().int().min(1).max(100).optional(),
    })
    .passthrough(),
};

// The limiter runs after authentication so it can key on the admin user, not the IP.
router.use(authenticate, requireAdmin, adminLimiter);

router.get('/stats', validate(rangeQuery), getOverviewStats);
router.get('/charts', validate(rangeQuery), getCharts);
router.get('/users', validate(usersQuery), getUsers);
router.get('/users/:userId', validate({ params: z.object({ userId: objectId }) }), getUserDetail);
router.get(
  '/users/:userId/expenses',
  validate({ params: z.object({ userId: objectId }) }),
  getUserExpenses
);
router.patch(
  '/users/:userId/status',
  validate({
    params: z.object({ userId: objectId }),
    body: z.object({ suspended: z.boolean() }),
  }),
  updateUserStatus
);
router.post(
  '/users/:userId/unlock',
  validate({ params: z.object({ userId: objectId }), body: z.object({}).passthrough() }),
  unlockUser
);
router.patch(
  '/users/:userId/role',
  validate({
    params: z.object({ userId: objectId }),
    body: z.object({ isAdmin: z.boolean() }),
  }),
  updateUserRole
);
router.post(
  '/users/:userId/reset-password',
  validate({ params: z.object({ userId: objectId }), body: z.object({}).passthrough() }),
  resetUserPassword
);
router.delete(
  '/users/:userId',
  validate({
    params: z.object({ userId: objectId }),
    body: z.object({ confirmEmail: z.string().email() }),
  }),
  deleteUser
);
router.get('/ai-usage', getAiUsage);
router.post(
  '/ai-usage/chat',
  validate({
    body: z.object({
      question: z.string().trim().min(1).max(1000),
      history: z
        .array(
          z.object({
            role: z.enum(['user', 'model']),
            text: z.string().max(3000),
          })
        )
        .max(10)
        .optional(),
    }),
  }),
  adminAiChat
);
router.put(
  '/users/:userId/ai-limit',
  validate({
    params: z.object({ userId: objectId }),
    body: z.object({ limit: z.number().int().min(0).max(10000) }),
  }),
  updateUserAiLimit
);
router.get('/audit-logs', getAuditLogs);
router.get('/expenses', getPlatformExpenses);
router.get('/categories', getPlatformCategories);
router.get('/bills', getPlatformBills);
router.get(
  '/bills/:billId/file',
  validate({ params: z.object({ billId: objectId }) }),
  getAdminBillFile
);
router.get(
  '/export/:type',
  validate({ params: z.object({ type: z.enum(['users', 'expenses', 'bills']) }) }),
  exportData
);
router.get('/health', getAdminHealth);
router.get('/settings', getAdminSettings);
router.put(
  '/settings',
  validate({
    body: z
      .object({
        allowNewSignups: z.boolean().optional(),
        maintenanceMode: z.boolean().optional(),
        defaultAiDailyLimit: z.number().int().min(0).max(10000).optional(),
        maxUploadSizeBytes: z
          .number()
          .int()
          .min(1)
          .max(50 * 1024 * 1024)
          .optional(),
      })
      .strict(),
  }),
  updateAdminSettings
);

export default router;
