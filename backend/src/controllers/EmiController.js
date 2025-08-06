const { prisma } = require('../utils/prisma');
const { z } = require('zod');
const logger = require('../utils/logger');

// Validation schemas
const updateEmiSchema = z.object({
  body: z.object({
    status: z.enum(['PAID', 'PENDING', 'OVERDUE', 'MISSED']).optional(),
    paidDate: z.string().datetime().optional(),
    penalty: z.number().nonnegative().optional(),
    transactionId: z.string().optional(),
    notes: z.string().optional(),
  }),
});

const recordPaymentSchema = z.object({
  body: z.object({
    amount: z.number().positive(),
    transactionId: z.string(),
    paymentMethod: z.string().optional(),
    notes: z.string().optional(),
  }),
});

class EmiController {
  static async getAllEmis(req, res, next) {
    try {
      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status || '',
        customerId: req.query.customerId || '',
        chitId: req.query.chitId || '',
        sortBy: req.query.sortBy || 'dueDate',
        sortOrder: req.query.sortOrder || 'asc',
      };

      const skip = (options.page - 1) * options.limit;

      const where = {
        ...(options.status && { status: options.status }),
        ...(options.customerId && { customerId: parseInt(options.customerId) }),
        ...(options.chitId && { chitId: parseInt(options.chitId) }),
      };

      const [emis, total] = await Promise.all([
        prisma.emiDetail.findMany({
          where,
          include: {
            customer: true,
            chit: true,
          },
          skip,
          take: options.limit,
          orderBy: { [options.sortBy]: options.sortOrder },
        }),
        prisma.emiDetail.count({ where }),
      ]);

      res.status(200).json({
        success: true,
        message: 'EMIs retrieved successfully',
        data: {
          emis,
          pagination: {
            total,
            pages: Math.ceil(total / options.limit),
            page: options.page,
            limit: options.limit,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getEmiById(req, res, next) {
    try {
      const { id } = req.params;
      
      const emi = await prisma.emiDetail.findUnique({
        where: { id: parseInt(id) },
        include: {
          customer: true,
          chit: true,
        },
      });

      if (!emi) {
        return res.status(404).json({
          success: false,
          message: 'EMI not found',
        });
      }

      res.status(200).json({
        success: true,
        message: 'EMI retrieved successfully',
        data: emi,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateEmi(req, res, next) {
    try {
      const { id } = req.params;
      const updateData = req.body;

      const emi = await prisma.emiDetail.findUnique({
        where: { id: parseInt(id) },
      });

      if (!emi) {
        return res.status(404).json({
          success: false,
          message: 'EMI not found',
        });
      }

      const updatedEmi = await prisma.emiDetail.update({
        where: { id: parseInt(id) },
        data: {
          ...(updateData.status && { status: updateData.status }),
          ...(updateData.paidDate && { paidDate: new Date(updateData.paidDate) }),
          ...(updateData.penalty !== undefined && { penalty: parseFloat(updateData.penalty) }),
          ...(updateData.transactionId && { transactionId: updateData.transactionId }),
          ...(updateData.notes !== undefined && { notes: updateData.notes }),
        },
        include: {
          customer: true,
          chit: true,
        },
      });

      logger.info(`EMI updated: ${id}`);

      res.status(200).json({
        success: true,
        message: 'EMI updated successfully',
        data: updatedEmi,
      });
    } catch (error) {
      next(error);
    }
  }

  static async recordPayment(req, res, next) {
    try {
      const { id } = req.params;
      const { amount, transactionId, paymentMethod, notes } = req.body;

      const emi = await prisma.emiDetail.findUnique({
        where: { id: parseInt(id) },
        include: { customer: true, chit: true },
      });

      if (!emi) {
        return res.status(404).json({
          success: false,
          message: 'EMI not found',
        });
      }

      if (emi.status === 'PAID') {
        return res.status(400).json({
          success: false,
          message: 'EMI is already paid',
        });
      }

      // Calculate penalty if payment is late
      let penalty = emi.penalty || 0;
      const today = new Date();
      if (today > emi.dueDate && emi.status === 'PENDING') {
        const daysLate = Math.ceil((today - emi.dueDate) / (1000 * 60 * 60 * 24));
        penalty = daysLate * 10; // ₹10 per day penalty (configurable)
      }

      const updatedEmi = await prisma.emiDetail.update({
        where: { id: parseInt(id) },
        data: {
          status: 'PAID',
          paidDate: new Date(),
          penalty,
          transactionId,
          notes: notes || `Payment recorded via ${paymentMethod || 'system'}`,
        },
        include: {
          customer: true,
          chit: true,
        },
      });

      // Create audit log
      await prisma.auditLog.create({
        data: {
          userId: req.user.id,
          action: 'EMI_PAYMENT_RECORDED',
          entity: 'EmiDetail',
          entityId: parseInt(id),
          newValues: {
            amount,
            transactionId,
            penalty,
            paidDate: new Date(),
          },
        },
      });

      logger.info(`EMI payment recorded: ${id}, Amount: ${amount}, Transaction: ${transactionId}`);

      res.status(200).json({
        success: true,
        message: 'Payment recorded successfully',
        data: updatedEmi,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerEmis(req, res, next) {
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

      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        status: req.query.status || '',
        chitId: req.query.chitId || '',
      };

      const skip = (options.page - 1) * options.limit;

      const where = {
        customerId: parseInt(customerId),
        ...(options.status && { status: options.status }),
        ...(options.chitId && { chitId: parseInt(options.chitId) }),
      };

      const [emis, total] = await Promise.all([
        prisma.emiDetail.findMany({
          where,
          include: { chit: true },
          skip,
          take: options.limit,
          orderBy: { dueDate: 'asc' },
        }),
        prisma.emiDetail.count({ where }),
      ]);

      res.status(200).json({
        success: true,
        message: 'Customer EMIs retrieved successfully',
        data: {
          emis,
          pagination: {
            total,
            pages: Math.ceil(total / options.limit),
            page: options.page,
            limit: options.limit,
          },
        },
      });
    } catch (error) {
      next(error);
    }
  }

  static async getOverdueEmis(req, res, next) {
    try {
      const today = new Date();
      today.setHours(23, 59, 59, 999); // End of today

      const overdueEmis = await prisma.emiDetail.findMany({
        where: {
          dueDate: { lt: today },
          status: { in: ['PENDING', 'OVERDUE'] },
        },
        include: {
          customer: true,
          chit: true,
        },
        orderBy: { dueDate: 'asc' },
      });

      // Update status to OVERDUE if not already
      const updatePromises = overdueEmis
        .filter(emi => emi.status === 'PENDING')
        .map(emi => 
          prisma.emiDetail.update({
            where: { id: emi.id },
            data: { status: 'OVERDUE' },
          })
        );

      await Promise.all(updatePromises);

      res.status(200).json({
        success: true,
        message: 'Overdue EMIs retrieved successfully',
        data: overdueEmis,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getEmiStatistics(req, res, next) {
    try {
      const { chitId } = req.query;

      const where = chitId ? { chitId: parseInt(chitId) } : {};

      const [
        totalEmis,
        paidEmis,
        pendingEmis,
        overdueEmis,
        totalAmount,
        paidAmount,
      ] = await Promise.all([
        prisma.emiDetail.count({ where }),
        prisma.emiDetail.count({ where: { ...where, status: 'PAID' } }),
        prisma.emiDetail.count({ where: { ...where, status: 'PENDING' } }),
        prisma.emiDetail.count({ where: { ...where, status: 'OVERDUE' } }),
        prisma.emiDetail.aggregate({
          where,
          _sum: { amount: true },
        }),
        prisma.emiDetail.aggregate({
          where: { ...where, status: 'PAID' },
          _sum: { amount: true },
        }),
      ]);

      const statistics = {
        total: totalEmis,
        paid: paidEmis,
        pending: pendingEmis,
        overdue: overdueEmis,
        collectionRate: totalEmis > 0 ? (paidEmis / totalEmis) * 100 : 0,
        totalAmount: totalAmount._sum.amount || 0,
        paidAmount: paidAmount._sum.amount || 0,
        pendingAmount: (totalAmount._sum.amount || 0) - (paidAmount._sum.amount || 0),
      };

      res.status(200).json({
        success: true,
        message: 'EMI statistics retrieved successfully',
        data: statistics,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = {
  EmiController,
  updateEmiSchema,
  recordPaymentSchema,
};