const ChitService = require('../services/ChitService');
const { z } = require('zod');
const logger = require('../utils/logger');

// Validation schemas
const createChitSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    totalAmount: z.number().positive(),
    duration: z.number().int().positive(),
    installment: z.number().positive(),
    description: z.string().optional(),
    startDate: z.string().datetime(),
    maxMembers: z.number().int().positive().optional(),
  }),
});

const updateChitSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    totalAmount: z.number().positive().optional(),
    duration: z.number().int().positive().optional(),
    installment: z.number().positive().optional(),
    description: z.string().optional(),
    startDate: z.string().datetime().optional(),
    maxMembers: z.number().int().positive().optional(),
    status: z.enum(['ACTIVE', 'COMPLETED', 'CANCELLED']).optional(),
  }),
});

const addCustomerSchema = z.object({
  body: z.object({
    customerId: z.number().int().positive(),
  }),
});

class ChitController {
  static async getAllChits(req, res, next) {
    try {
      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        search: req.query.search || '',
        status: req.query.status || '',
        sortBy: req.query.sortBy || 'createdAt',
        sortOrder: req.query.sortOrder || 'desc',
      };

      const result = await ChitService.getAllChits(options);
      
      res.status(200).json({
        success: true,
        message: 'Chits retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getChitById(req, res, next) {
    try {
      const { id } = req.params;
      const chit = await ChitService.getChitById(id);
      
      res.status(200).json({
        success: true,
        message: 'Chit retrieved successfully',
        data: chit,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createChit(req, res, next) {
    try {
      const chit = await ChitService.createChit(req.body);
      
      res.status(201).json({
        success: true,
        message: 'Chit created successfully',
        data: chit,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateChit(req, res, next) {
    try {
      const { id } = req.params;
      const chit = await ChitService.updateChit(id, req.body);
      
      res.status(200).json({
        success: true,
        message: 'Chit updated successfully',
        data: chit,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteChit(req, res, next) {
    try {
      const { id } = req.params;
      const result = await ChitService.deleteChit(id);
      
      res.status(200).json({
        success: true,
        message: 'Chit deleted successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async addCustomerToChit(req, res, next) {
    try {
      const { id } = req.params;
      const { customerId } = req.body;
      
      const subscription = await ChitService.addCustomerToChit(id, customerId);
      
      res.status(201).json({
        success: true,
        message: 'Customer added to chit successfully',
        data: subscription,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getChitAnalytics(req, res, next) {
    try {
      const { id } = req.params;
      const analytics = await ChitService.getChitAnalytics(id);
      
      res.status(200).json({
        success: true,
        message: 'Chit analytics retrieved successfully',
        data: analytics,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerChits(req, res, next) {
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

      // Get chits where customer has active subscriptions
      const chits = await prisma.chit.findMany({
        where: {
          subscriptions: {
            some: {
              customerId: parseInt(customerId),
              status: 'ACTIVE',
            },
          },
        },
        include: {
          subscriptions: {
            where: { customerId: parseInt(customerId) },
          },
          _count: {
            select: { subscriptions: true },
          },
        },
      });
      
      res.status(200).json({
        success: true,
        message: 'Customer chits retrieved successfully',
        data: chits,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = {
  ChitController,
  createChitSchema,
  updateChitSchema,
  addCustomerSchema,
};