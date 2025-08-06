const express = require('express');
const { prisma } = require('../utils/prisma');
const { authenticateUser } = require('../middleware/authenticateUser');
const { customerOnly, adminOnly } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');
const logger = require('../utils/logger');
const { z } = require('zod');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Get all bids (Admin only)
router.get('/', adminOnly, validate(paginationSchema), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, auctionId = '', customerId = '' } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      ...(auctionId && { auctionId: parseInt(auctionId) }),
      ...(customerId && { customerId: parseInt(customerId) }),
    };

    const [bids, total] = await Promise.all([
      prisma.bid.findMany({
        where,
        include: {
          customer: { select: { name: true, phone: true } },
          auction: { 
            select: { 
              id: true, 
              auctionDate: true, 
              status: true,
              chit: { select: { name: true } }
            } 
          },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { timestamp: 'desc' },
      }),
      prisma.bid.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Bids retrieved successfully',
      data: {
        bids,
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

// Get customer's bids
router.get('/customer/me', customerOnly, validate(paginationSchema), async (req, res, next) => {
  try {
    const { page = 1, limit = 10, auctionId = '' } = req.query;
    const skip = (page - 1) * limit;

    const where = {
      customerId: req.user.customer.id,
      ...(auctionId && { auctionId: parseInt(auctionId) }),
    };

    const [bids, total] = await Promise.all([
      prisma.bid.findMany({
        where,
        include: {
          auction: { 
            include: { 
              chit: { select: { name: true } } 
            } 
          },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { timestamp: 'desc' },
      }),
      prisma.bid.count({ where }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Your bids retrieved successfully',
      data: {
        bids,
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

// Get bids for specific auction
router.get('/auction/:auctionId', validate(idParamSchema), async (req, res, next) => {
  try {
    const { auctionId } = req.params;
    const { page = 1, limit = 20 } = req.query;
    const skip = (page - 1) * limit;

    // Check if user has access to this auction
    const auction = await prisma.auction.findUnique({
      where: { id: parseInt(auctionId) },
      include: { chit: true },
    });

    if (!auction) {
      return res.status(404).json({
        success: false,
        message: 'Auction not found',
      });
    }

    // For customers, check if they're subscribed to the chit
    if (req.user.role === 'CUSTOMER') {
      const subscription = await prisma.subscription.findFirst({
        where: {
          customerId: req.user.customer.id,
          chitId: auction.chitId,
          status: 'ACTIVE',
        },
      });

      if (!subscription) {
        return res.status(403).json({
          success: false,
          message: 'Access denied to this auction',
        });
      }
    }

    const [bids, total] = await Promise.all([
      prisma.bid.findMany({
        where: { auctionId: parseInt(auctionId) },
        include: {
          customer: { select: { name: true } },
        },
        skip: parseInt(skip),
        take: parseInt(limit),
        orderBy: { amount: 'desc' },
      }),
      prisma.bid.count({ where: { auctionId: parseInt(auctionId) } }),
    ]);

    res.status(200).json({
      success: true,
      message: 'Auction bids retrieved successfully',
      data: {
        auction,
        bids,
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

module.exports = router;