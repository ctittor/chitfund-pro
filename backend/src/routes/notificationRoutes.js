const express = require('express');
const { prisma } = require('../utils/prisma');
const { authenticateUser } = require('../middleware/authenticateUser');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');
const logger = require('../utils/logger');
const { z } = require('zod');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Get user notifications
router.get('/', validate(paginationSchema), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, isRead } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      userId: req.user.id,
      ...(isRead !== undefined && { isRead: isRead === 'true' }),
    };

    const [notifications, total, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where,
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.notification.count({ where }),
      prisma.notification.count({
        where: { userId: req.user.id, isRead: false },
      }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Notifications retrieved successfully',
      data: {
        notifications,
        unreadCount,
        pagination: {
          total,
          pages: Math.ceil(total / limit),
          page: parseInt(page),
          limit: parseInt(limit),
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

// Mark notification as read
router.patch('/:id/read', validate(idParamSchema), async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await prisma.notification.findFirst({
      where: { id: parseInt(id), userId: req.user.id },
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    const updatedNotification = await prisma.notification.update({
      where: { id: parseInt(id) },
      data: { isRead: true },
    });

    res.status(200).json({
      success: true,
      message: 'Notification marked as read',
      data: updatedNotification,
    });
  } catch (error) {
    next(error);
  }
});

// Mark all notifications as read
router.patch('/read-all', async (req, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user.id, isRead: false },
      data: { isRead: true },
    });

    res.status(200).json({
      success: true,
      message: 'All notifications marked as read',
    });
  } catch (error) {
    next(error);
  }
});

// Delete notification
router.delete('/:id', validate(idParamSchema), async (req, res, next) => {
  try {
    const { id } = req.params;

    const notification = await prisma.notification.findFirst({
      where: { id: parseInt(id), userId: req.user.id },
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: 'Notification not found',
      });
    }

    await prisma.notification.delete({
      where: { id: parseInt(id) },
    });

    res.status(200).json({
      success: true,
      message: 'Notification deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Create notification (Admin only)
const createNotificationSchema = z.object({
  body: z.object({
    userId: z.number().int().positive().optional(),
    title: z.string().min(1),
    message: z.string().min(1),
    type: z.enum(['INFO', 'WARNING', 'ERROR', 'SUCCESS']).default('INFO'),
    metadata: z.object({}).optional(),
  }),
});

router.post('/', validate(createNotificationSchema), async (req, res, next) => {
  try {
    // Only admins can create notifications
    if (!['ADMIN', 'SUPER_ADMIN'].includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    const { userId, title, message, type, metadata } = req.body;

    const notification = await prisma.notification.create({
      data: {
        userId,
        title,
        message,
        type,
        metadata,
      },
    });

    // TODO: Send push notification if userId is provided and user has push tokens

    logger.info(`Notification created: ${notification.id}`);

    res.status(201).json({
      success: true,
      message: 'Notification created successfully',
      data: notification,
    });
  } catch (error) {
    next(error);
  }
});

// Register push token for mobile notifications
const registerPushTokenSchema = z.object({
  body: z.object({
    token: z.string(),
    platform: z.enum(['ios', 'android', 'web']),
  }),
});

router.post('/push-token', validate(registerPushTokenSchema), async (req, res, next) => {
  try {
    const { token, platform } = req.body;

    // Only customers can register push tokens
    if (req.user.role !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Only customers can register push tokens',
      });
    }

    // Upsert push token
    await prisma.pushToken.upsert({
      where: { token },
      update: { platform },
      create: {
        token,
        platform,
        customerId: req.user.customer.id,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Push token registered successfully',
    });
  } catch (error) {
    next(error);
  }
});

// Remove push token
router.delete('/push-token/:token', async (req, res, next) => {
  try {
    const { token } = req.params;

    if (req.user.role !== 'CUSTOMER') {
      return res.status(403).json({
        success: false,
        message: 'Access denied',
      });
    }

    await prisma.pushToken.deleteMany({
      where: {
        token,
        customerId: req.user.customer.id,
      },
    });

    res.status(200).json({
      success: true,
      message: 'Push token removed successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;