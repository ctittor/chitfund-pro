const AuctionService = require('../services/AuctionService');
const { z } = require('zod');
const logger = require('../utils/logger');

// Validation schemas
const createAuctionSchema = z.object({
  body: z.object({
    chitId: z.number().int().positive(),
    auctionDate: z.string().datetime(),
    startTime: z.string().datetime(),
    minBid: z.number().positive().optional(),
    maxBid: z.number().positive().optional(),
    description: z.string().optional(),
  }),
});

const updateAuctionSchema = z.object({
  body: z.object({
    auctionDate: z.string().datetime().optional(),
    startTime: z.string().datetime().optional(),
    minBid: z.number().positive().optional(),
    maxBid: z.number().positive().optional(),
    description: z.string().optional(),
  }),
});

class AuctionController {
  static async getAllAuctions(req, res, next) {
    try {
      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status || '',
        chitId: req.query.chitId || '',
        sortBy: req.query.sortBy || 'auctionDate',
        sortOrder: req.query.sortOrder || 'desc',
      };

      const result = await AuctionService.getAllAuctions(options);
      
      res.status(200).json({
        success: true,
        message: 'Auctions retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAuctionById(req, res, next) {
    try {
      const { id } = req.params;
      const auction = await AuctionService.getAuctionById(id);
      
      res.status(200).json({
        success: true,
        message: 'Auction retrieved successfully',
        data: auction,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createAuction(req, res, next) {
    try {
      const auction = await AuctionService.createAuction(req.body);
      
      res.status(201).json({
        success: true,
        message: 'Auction created successfully',
        data: auction,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateAuction(req, res, next) {
    try {
      const { id } = req.params;
      const auction = await AuctionService.updateAuction(id, req.body);
      
      res.status(200).json({
        success: true,
        message: 'Auction updated successfully',
        data: auction,
      });
    } catch (error) {
      next(error);
    }
  }

  static async startAuction(req, res, next) {
    try {
      const { id } = req.params;
      const result = await AuctionService.startAuction(id);
      
      res.status(200).json({
        success: true,
        message: 'Auction started successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async endAuction(req, res, next) {
    try {
      const { id } = req.params;
      const result = await AuctionService.endAuction(id);
      
      res.status(200).json({
        success: true,
        message: 'Auction ended successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async cancelAuction(req, res, next) {
    try {
      const { id } = req.params;
      const result = await AuctionService.cancelAuction(id);
      
      res.status(200).json({
        success: true,
        message: 'Auction cancelled successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getAuctionResults(req, res, next) {
    try {
      const { id } = req.params;
      const results = await AuctionService.getAuctionResults(id);
      
      res.status(200).json({
        success: true,
        message: 'Auction results retrieved successfully',
        data: results,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerAuctions(req, res, next) {
    try {
      const customerId = req.user.role === 'CUSTOMER' ? 
        req.user.customer.id : 
        req.params.customerId;

      if (!customerId) {
        return res.status(400).json({
          success: false,
          message: 'Customer ID is required',
        });
      }

      // Get auctions for chits where customer has active subscriptions
      const auctions = await prisma.auction.findMany({
        where: {
          chit: {
            subscriptions: {
              some: {
                customerId: parseInt(customerId),
                status: 'ACTIVE',
              },
            },
          },
        },
        include: {
          chit: true,
          bids: {
            where: { customerId: parseInt(customerId) },
            orderBy: { amount: 'desc' },
          },
          _count: { select: { bids: true } },
        },
        orderBy: { auctionDate: 'desc' },
      });
      
      res.status(200).json({
        success: true,
        message: 'Customer auctions retrieved successfully',
        data: auctions,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = {
  AuctionController,
  createAuctionSchema,
  updateAuctionSchema,
};