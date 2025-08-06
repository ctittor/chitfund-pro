const express = require('express');
const { prisma } = require('../utils/prisma');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, adminOnly } = require('../middleware/roleAccess');
const { validate, paginationSchema } = require('../middleware/validation');
const logger = require('../utils/logger');
const bcrypt = require('bcryptjs');
const { z } = require('zod');

const router = express.Router();

// Apply authentication and admin authorization to all routes
router.use(authenticateUser);
router.use(adminOnly);

// Get admin dashboard
router.get('/dashboard', async (req, res, next) => {
  try {
    // Get summary statistics
    const [
      totalCustomers,
      totalChits,
      activeAuctions,
      pendingEmis,
      todayEmis,
      recentActivities
    ] = await Promise.all([
      prisma.customer.count(),
      prisma.chit.count({ where: { status: 'ACTIVE' } }),
      prisma.auction.count({ where: { status: 'RUNNING' } }),
      prisma.emiDetail.count({ where: { status: 'PENDING' } }),
      prisma.emiDetail.count({
        where: {
          dueDate: {
            gte: new Date(new Date().setHours(0, 0, 0, 0)),
            lt: new Date(new Date().setHours(23, 59, 59, 999)),
          },
          status: 'PENDING',
        },
      }),
      prisma.auditLog.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { user: true },
      }),
    ]);

    // Get EMI collection statistics
    const emiStats = await prisma.emiDetail.groupBy({
      by: ['status'],
      _count: { status: true },
      _sum: { amount: true },
    });

    const dashboard = {
      summary: {
        totalCustomers,
        totalChits,
        activeAuctions,
        pendingEmis,
        todayEmis,
      },
      emiStats: emiStats.reduce((acc, stat) => ({
        ...acc,
        [stat.status]: {
          count: stat._count.status,
          amount: stat._sum.amount || 0,
        },
      }), {}),
      recentActivities,
    };

    res.status(200).json({
      success: true,
      message: 'Dashboard data retrieved successfully',
      data: dashboard,
    });
  } catch (error) {
    next(error);
  }
});

// Get admin profile
router.get('/profile', async (req, res, next) => {
  try {
    const admin = await prisma.admin.findUnique({
      where: { userId: req.user.id },
      include: { user: { select: { email: true, lastLogin: true, createdAt: true } } },
    });

    if (!admin) {
      return res.status(404).json({
        success: false,
        message: 'Admin profile not found',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Admin profile retrieved successfully',
      data: admin,
    });
  } catch (error) {
    next(error);
  }
});

// Update admin profile
const updateProfileSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    phone: z.string().min(10).optional(),
    designation: z.string().optional(),
    branch: z.string().optional(),
  }),
});

router.put('/profile', validate(updateProfileSchema), async (req, res, next) => {
  try {
    const { name, phone, designation, branch } = req.body;

    const admin = await prisma.admin.update({
      where: { userId: req.user.id },
      data: {
        ...(name && { name }),
        ...(phone && { phone }),
        ...(designation && { designation }),
        ...(branch && { branch }),
      },
      include: { user: { select: { email: true, lastLogin: true } } },
    });

    res.status(200).json({
      success: true,
      message: 'Profile updated successfully',
      data: admin,
    });
  } catch (error) {
    next(error);
  }
});

// Get reports
router.get('/reports/emis', async (req, res, next) => {
  try {
    const { startDate, endDate, status, chitId } = req.query;

    const where = {
      ...(startDate && endDate && {
        dueDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      }),
      ...(status && { status }),
      ...(chitId && { chitId: parseInt(chitId) }),
    };

    const emis = await prisma.emiDetail.findMany({
      where,
      include: {
        customer: { select: { name: true, phone: true } },
        chit: { select: { name: true } },
      },
      orderBy: { dueDate: 'desc' },
    });

    res.status(200).json({
      success: true,
      message: 'EMI report generated successfully',
      data: emis,
    });
  } catch (error) {
    next(error);
  }
});

router.get('/reports/auctions', async (req, res, next) => {
  try {
    const { startDate, endDate, status, chitId } = req.query;

    const where = {
      ...(startDate && endDate && {
        auctionDate: {
          gte: new Date(startDate),
          lte: new Date(endDate),
        },
      }),
      ...(status && { status }),
      ...(chitId && { chitId: parseInt(chitId) }),
    };

    const auctions = await prisma.auction.findMany({
      where,
      include: {
        chit: { select: { name: true } },
        bids: {
          include: { customer: { select: { name: true } } },
          orderBy: { amount: 'desc' },
          take: 1,
        },
        _count: { select: { bids: true } },
      },
      orderBy: { auctionDate: 'desc' },
    });

    res.status(200).json({
      success: true,
      message: 'Auction report generated successfully',
      data: auctions,
    });
  } catch (error) {
    next(error);
  }
});

module.exports = router;