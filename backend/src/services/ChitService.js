const { prisma } = require('../utils/prisma');
const logger = require('../utils/logger');

class ChitService {
  static async getAllChits(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search = '', 
        status = '',
        sortBy = 'createdAt', 
        sortOrder = 'desc' 
      } = options;

      const skip = (page - 1) * limit;

      const where = {
        ...(search && {
          OR: [
            { name: { contains: search, mode: 'insensitive' } },
            { description: { contains: search, mode: 'insensitive' } },
          ],
        }),
        ...(status && { status }),
      };

      const [chits, total] = await Promise.all([
        prisma.chit.findMany({
          where,
          include: {
            _count: { 
              select: { 
                subscriptions: true, 
                auctions: true, 
                emiDetails: true 
              } 
            },
          },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        prisma.chit.count({ where }),
      ]);

      return {
        chits,
        pagination: {
          total,
          pages: Math.ceil(total / limit),
          page,
          limit,
        },
      };
    } catch (error) {
      logger.error('Get all chits error:', error);
      throw error;
    }
  }

  static async getChitById(id) {
    try {
      const chit = await prisma.chit.findUnique({
        where: { id: parseInt(id) },
        include: {
          subscriptions: {
            include: { customer: true },
          },
          auctions: {
            include: {
              bids: { include: { customer: true } },
            },
            orderBy: { auctionDate: 'desc' },
          },
          emiDetails: {
            include: { customer: true },
            orderBy: { dueDate: 'asc' },
          },
          _count: { 
            select: { 
              subscriptions: true, 
              auctions: true, 
              emiDetails: true 
            } 
          },
        },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      return chit;
    } catch (error) {
      logger.error('Get chit by ID error:', error);
      throw error;
    }
  }

  static async createChit(chitData) {
    try {
      const { 
        name, 
        totalAmount, 
        duration, 
        installment, 
        description, 
        startDate, 
        maxMembers 
      } = chitData;

      // Calculate end date
      const endDate = new Date(startDate);
      endDate.setMonth(endDate.getMonth() + duration);

      const chit = await prisma.chit.create({
        data: {
          name,
          totalAmount: parseFloat(totalAmount),
          duration: parseInt(duration),
          installment: parseFloat(installment),
          description,
          startDate: new Date(startDate),
          endDate,
          maxMembers: parseInt(maxMembers) || 20,
          status: 'ACTIVE',
        },
      });

      logger.info(`Chit created: ${chit.name}`);
      return chit;
    } catch (error) {
      logger.error('Create chit error:', error);
      throw error;
    }
  }

  static async updateChit(id, chitData) {
    try {
      const existingChit = await prisma.chit.findUnique({
        where: { id: parseInt(id) },
      });

      if (!existingChit) {
        throw new Error('Chit not found');
      }

      const { 
        name, 
        totalAmount, 
        duration, 
        installment, 
        description, 
        startDate, 
        maxMembers,
        status 
      } = chitData;

      // Recalculate end date if duration or start date changed
      let endDate = existingChit.endDate;
      if (duration || startDate) {
        const newStartDate = startDate ? new Date(startDate) : existingChit.startDate;
        const newDuration = duration ? parseInt(duration) : existingChit.duration;
        endDate = new Date(newStartDate);
        endDate.setMonth(endDate.getMonth() + newDuration);
      }

      const chit = await prisma.chit.update({
        where: { id: parseInt(id) },
        data: {
          ...(name && { name }),
          ...(totalAmount && { totalAmount: parseFloat(totalAmount) }),
          ...(duration && { duration: parseInt(duration) }),
          ...(installment && { installment: parseFloat(installment) }),
          ...(description !== undefined && { description }),
          ...(startDate && { startDate: new Date(startDate) }),
          ...(maxMembers && { maxMembers: parseInt(maxMembers) }),
          ...(status && { status }),
          endDate,
        },
      });

      logger.info(`Chit updated: ${chit.id}`);
      return chit;
    } catch (error) {
      logger.error('Update chit error:', error);
      throw error;
    }
  }

  static async deleteChit(id) {
    try {
      const chit = await prisma.chit.findUnique({
        where: { id: parseInt(id) },
        include: { 
          subscriptions: true, 
          auctions: true, 
          emiDetails: true 
        },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      // Check if chit has active subscriptions
      const activeSubscriptions = chit.subscriptions.filter(sub => sub.status === 'ACTIVE');
      if (activeSubscriptions.length > 0) {
        throw new Error('Cannot delete chit with active subscriptions');
      }

      // Check if chit has running auctions
      const runningAuctions = chit.auctions.filter(auction => auction.status === 'RUNNING');
      if (runningAuctions.length > 0) {
        throw new Error('Cannot delete chit with running auctions');
      }

      await prisma.chit.delete({
        where: { id: parseInt(id) },
      });

      logger.info(`Chit deleted: ${id}`);
      return { message: 'Chit deleted successfully' };
    } catch (error) {
      logger.error('Delete chit error:', error);
      throw error;
    }
  }

  static async addCustomerToChit(chitId, customerId) {
    try {
      const chit = await prisma.chit.findUnique({
        where: { id: parseInt(chitId) },
        include: { subscriptions: true },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      if (chit.subscriptions.length >= chit.maxMembers) {
        throw new Error('Chit is full');
      }

      // Check if customer already subscribed
      const existingSubscription = await prisma.subscription.findFirst({
        where: {
          chitId: parseInt(chitId),
          customerId: parseInt(customerId),
        },
      });

      if (existingSubscription) {
        throw new Error('Customer already subscribed to this chit');
      }

      const subscription = await prisma.subscription.create({
        data: {
          chitId: parseInt(chitId),
          customerId: parseInt(customerId),
          startDate: new Date(),
          status: 'ACTIVE',
        },
        include: {
          customer: true,
          chit: true,
        },
      });

      // Create EMI records for the customer
      await this.generateEMIsForCustomer(parseInt(chitId), parseInt(customerId));

      logger.info(`Customer ${customerId} added to chit ${chitId}`);
      return subscription;
    } catch (error) {
      logger.error('Add customer to chit error:', error);
      throw error;
    }
  }

  static async generateEMIsForCustomer(chitId, customerId) {
    try {
      const chit = await prisma.chit.findUnique({
        where: { id: chitId },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      const emisToCreate = [];
      for (let i = 0; i < chit.duration; i++) {
        const dueDate = new Date(chit.startDate);
        dueDate.setMonth(dueDate.getMonth() + i);

        emisToCreate.push({
          customerId,
          chitId,
          amount: chit.installment,
          dueDate,
          status: 'PENDING',
        });
      }

      await prisma.emiDetail.createMany({
        data: emisToCreate,
      });

      logger.info(`Generated ${emisToCreate.length} EMIs for customer ${customerId} in chit ${chitId}`);
    } catch (error) {
      logger.error('Generate EMIs error:', error);
      throw error;
    }
  }

  static async getChitAnalytics(id) {
    try {
      const chit = await prisma.chit.findUnique({
        where: { id: parseInt(id) },
        include: {
          subscriptions: true,
          auctions: {
            include: { bids: true },
          },
          emiDetails: true,
        },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      // Calculate analytics
      const totalMembers = chit.subscriptions.length;
      const totalAuctions = chit.auctions.length;
      const completedAuctions = chit.auctions.filter(a => a.status === 'COMPLETED').length;
      const totalBids = chit.auctions.reduce((sum, auction) => sum + auction.bids.length, 0);
      
      const paidEmis = chit.emiDetails.filter(emi => emi.status === 'PAID');
      const pendingEmis = chit.emiDetails.filter(emi => emi.status === 'PENDING');
      const overdueEmis = chit.emiDetails.filter(emi => emi.status === 'OVERDUE');
      
      const totalCollected = paidEmis.reduce((sum, emi) => sum + emi.amount, 0);
      const totalPending = pendingEmis.reduce((sum, emi) => sum + emi.amount, 0);

      return {
        chit,
        analytics: {
          totalMembers,
          maxMembers: chit.maxMembers,
          membershipPercentage: (totalMembers / chit.maxMembers) * 100,
          totalAuctions,
          completedAuctions,
          auctionCompletionRate: totalAuctions > 0 ? (completedAuctions / totalAuctions) * 100 : 0,
          totalBids,
          averageBidsPerAuction: totalAuctions > 0 ? totalBids / totalAuctions : 0,
          emiStats: {
            paid: paidEmis.length,
            pending: pendingEmis.length,
            overdue: overdueEmis.length,
            totalCollected,
            totalPending,
            collectionRate: (paidEmis.length / chit.emiDetails.length) * 100,
          },
        },
      };
    } catch (error) {
      logger.error('Get chit analytics error:', error);
      throw error;
    }
  }
}

module.exports = ChitService;