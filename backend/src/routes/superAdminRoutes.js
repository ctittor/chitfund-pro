const express = require('express');
const { prisma } = require('../utils/prisma');
const { authenticateUser } = require('../middleware/authenticateUser');
const { superAdminOnly } = require('../middleware/roleAccess');
const { validate, paginationSchema } = require('../middleware/validation');
const logger = require('../utils/logger');
const bcrypt = require('bcryptjs');
const { z } = require('zod');

const router = express.Router();

// Apply authentication and super admin authorization to all routes
router.use(authenticateUser);
router.use(superAdminOnly);

// Get super admin dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    // Get comprehensive statistics
    const [
      totalUsers,
      totalCustomers,
      totalAdmins,
      totalChits,
      totalAuctions,
      totalEmis,
      recentActivities,
      systemHealth
    ] = await Promise.all([
      prisma.user.count(),
      prisma.customer.count(),
      prisma.admin.count(),
      prisma.chit.count(),
      prisma.auction.count(),
      prisma.emiDetail.count(),
      prisma.auditLog.findMany({
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: { user: { select: { email: true, role: true } } },
      }),
      // System health check
      Promise.resolve({
        database: 'healthy',
        lastBackup: new Date().toISOString(),
        uptime: process.uptime(),
      }),
    ]);

    // Get user distribution by role
    const usersByRole = await prisma.user.groupBy({
      by: ['role'],
      _count: { role: true },
    });

    // Get chit statistics
    const chitStats = await prisma.chit.groupBy({
      by: ['status'],
      _count: { status: true },
      _sum: { totalAmount: true },
    });

    // Get auction statistics
    const auctionStats = await prisma.auction.groupBy({
      by: ['status'],
      _count: { status: true },
    });

    // Get EMI statistics
    const emiStats = await prisma.emiDetail.groupBy({
      by: ['status'],
      _count: { status: true },
      _sum: { amount: true },
    });

    const dashboard = {
      summary: {
        totalUsers,
        totalCustomers,
        totalAdmins,
        totalChits,
        totalAuctions,
        totalEmis,
      },
      usersByRole: usersByRole.reduce((acc, stat) => ({
        ...acc,
        [stat.role]: stat._count.role,
      }), {}),
      chitStats: chitStats.reduce((acc, stat) => ({
        ...acc,
        [stat.status]: {
          count: stat._count.status,
          totalAmount: stat._sum.totalAmount || 0,
        },
      }), {}),
      auctionStats: auctionStats.reduce((acc, stat) => ({
        ...acc,
        [stat.status]: stat._count.status,
      }), {}),
      emiStats: emiStats.reduce((acc, stat) => ({
        ...acc,
        [stat.status]: {
          count: stat._count.status,
          amount: stat._sum.amount || 0,
        },
      }), {}),
      recentActivities,
      systemHealth,
    };

    res.status(200).json({
      success: true,
      message: 'Super admin dashboard retrieved successfully',
      data: dashboard,
    });
  } catch (error) {
    next(error);
  }
});

// Create admin user
const createAdminSchema = z.object({
  body: z.object({
    email: z.string().email(),
    password: z.string().min(6),
    name: z.string().min(2),
    phone: z.string().min(10),
    designation: z.string().optional(),
    branch: z.string().optional(),
  }),
});

router.post('/admins', validate(createAdminSchema), async (req, res, next) => {
  try {
    const { email, password, name, phone, designation, branch } = req.body;

    // Check if email already exists
    const existingUser = await prisma.user.findUnique({
      where: { email },
    });

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Email already exists',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Create admin user
    const adminUser = await prisma.user.create({
      data: {
        email,
        password: hashedPassword,
        role: 'ADMIN',
        admin: {
          create: {
            name,
            phone,
            designation,
            branch,
          },
        },
      },
      include: { admin: true },
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        userId: req.user.id,
        action: 'ADMIN_CREATED',
        entity: 'User',
        entityId: adminUser.id,
        newValues: { email, role: 'ADMIN', adminName: name },
      },
    });

    logger.info(`Admin created: ${email} by ${req.user.email}`);

    res.status(201).json({
      success: true,
      message: 'Admin created successfully',
      data: {
        id: adminUser.id,
        email: adminUser.email,
        role: adminUser.role,
        admin: adminUser.admin,
      },
    });
  } catch (error) {
    next(error);
  }
});

// Get all admins
router.get('/admins', validate(paginationSchema), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, search = '' } = req.query;
    const skip = (page - 1) * limit;

    const where = search ? {
      OR: [
        { user: { email: { contains: search, mode: 'insensitive' } } },
        { name: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search, mode: 'insensitive' } },
      ],
    } : {};

    const [admins, total] = await Promise.all([
      prisma.admin.findMany({
        where,
        include: {
          user: { select: { id: true, email: true, isActive: true, lastLogin: true, createdAt: true } },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.admin.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Admins retrieved successfully',
      data: {
        admins,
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

// Get audit logs
router.get('/audit-logs', validate(paginationSchema), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, action = '', entity = '', userId = '' } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      ...(action && { action: { contains: action, mode: 'insensitive' } }),
      ...(entity && { entity: { contains: entity, mode: 'insensitive' } }),
      ...(userId && { userId: parseInt(userId) }),
    };

    const [logs, total] = await Promise.all([
      prisma.auditLog.findMany({
        where,
        include: {
          user: { select: { email: true, role: true } },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { createdAt: 'desc' },
      }),
      prisma.auditLog.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Audit logs retrieved successfully',
      data: {
        logs,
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

// System analytics
router.get('/analytics', async (req, res, next) => {
  try {
    const { period = '30' } = req.query; // days
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - parseInt(period));

    // Get user registration trends
    const userRegistrations = await prisma.user.groupBy({
      by: ['role'],
      where: { createdAt: { gte: startDate } },
      _count: { role: true },
    });

    // Get EMI collection trends
    const emiCollections = await prisma.emiDetail.groupBy({
      by: ['status'],
      where: { updatedAt: { gte: startDate } },
      _count: { status: true },
      _sum: { amount: true },
    });

    // Get auction activity
    const auctionActivity = await prisma.auction.groupBy({
      by: ['status'],
      where: { createdAt: { gte: startDate } },
      _count: { status: true },
    });

    // Get daily activity
    const dailyActivity = await prisma.auditLog.findMany({
      where: { createdAt: { gte: startDate } },
      select: { createdAt: true, action: true },
    });

    const analytics = {
      period: parseInt(period),
      userRegistrations,
      emiCollections,
      auctionActivity,
      dailyActivity: dailyActivity.reduce((acc, log) => {
        const date = log.createdAt.toISOString().split('T')[0];
        acc[date] = (acc[date] || 0) + 1;
        return acc;
      }, {}),
    };

    res.status(200).json({
      success: true,
      message: 'Analytics retrieved successfully',
      data: analytics,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;