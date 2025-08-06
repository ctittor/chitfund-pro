const express = require('express');
const { prisma } = require('../utils/prisma');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, superAdminOnly } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');
const logger = require('../utils/logger');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Get all users (Super Admin only)
router.get('/', superAdminOnly, async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '', role = '' } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      ...(search && {
        OR: [
          { email: { contains: search, mode: 'insensitive' } },
          { admin: { name: { contains: search, mode: 'insensitive' } } },
          { customer: { name: { contains: search, mode: 'insensitive' } } },
        ],
      }),
      ...(role && { role }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        include: {
          admin: true,
          customer: true,
          _count: { select: { notifications: true, auditLogs: true } },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.user.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Users retrieved successfully',
      data: {
        users,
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

// Get user by ID (Super Admin only)
router.get('/:id', superAdminOnly, validate(idParamSchema), async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      include: {
        admin: true,
        customer: true,
        notifications: { take: 10, orderBy: { createdAt: 'desc' } },
        auditLogs: { take: 10, orderBy: { createdAt: 'desc' } },
        refreshTokens: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'User retrieved successfully',
      data: user,
    });
  } catch (error) {
    next(error);
  }
});

// Toggle user active status (Super Admin only)
router.patch('/:id/toggle-status', superAdminOnly, validate(idParamSchema), async (req, res, next) => {
  try {
    const { id } = req.params;

    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    const updatedUser = await prisma.user.update({
      where: { id: parseInt(id) },
      data: { isActive: !user.isActive },
      include: {
        admin: true,
        customer: true,
      },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: user.isActive ? 'USER_DEACTIVATED' : 'USER_ACTIVATED',
        entity: 'User',
        entityId: parseInt(id),
        oldValues: { isActive: user.isActive },
        newValues: { isActive: !user.isActive },
      },
    });

    logger.info(`User ${id} ${user.isActive ? 'deactivated' : 'activated'} by ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: `User ${user.isActive ? 'deactivated' : 'activated'} successfully`,
      data: updatedUser,
    });
  } catch (error) {
    next(error);
  }
});

// Delete user (Super Admin only)
router.delete('/:id', superAdminOnly, validate(idParamSchema), async (req, res, next) => {
  try {
    const { id } = req.params;

    if (parseInt(id) === req.user.id) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete your own account',
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: parseInt(id) },
      include: {
        customer: { include: { subscriptions: true, emiDetails: true } },
        admin: true,
      },
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: 'User not found',
      });
    }

    // Check if customer has active subscriptions
    if (user.customer?.subscriptions?.some(sub => sub.status === 'ACTIVE')) {
      return res.status(400).json({
        success: false,
        message: 'Cannot delete customer with active subscriptions',
      });
    }

    await prisma.user.delete({
      where: { id: parseInt(id) },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'USER_DELETED',
        entity: 'User',
        entityId: parseInt(id),
        oldValues: { email: user.email, role: user.role },
      },
    });

    logger.info(`User ${id} deleted by ${req.user.id}`);

    res.status(200).json({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;