const { prisma } = require('../utils/prisma');
const logger = require('../utils/logger');
const { getAuctionHandler } = require('../sockets/auctionSocket');

class AuctionService {
  static async getAllAuctions(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        status = '',
        chitId = '',
        sortBy = 'auctionDate', 
        sortOrder = 'desc' 
      } = options;

      const skip = (page - 1) * limit;

      const where = {
        ...(status && { status }),
        ...(chitId && { chitId: parseInt(chitId) }),
      };

      const [auctions, total] = await Promise.all([
        prisma.auction.findMany({
          where,
          include: {
            chit: true,
            bids: {
              include: { customer: true },
              orderBy: { amount: 'desc' },
              take: 1,
            },
            _count: { select: { bids: true } },
          },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        prisma.auction.count({ where }),
      ]);

      return {
        auctions,
        pagination: {
          total,
          pages: Math.ceil(total / limit),
          page,
          limit,
        },
      };
    } catch (error) {
      logger.error('Get all auctions error:', error);
      throw error;
    }
  }

  static async getAuctionById(id) {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
        include: {
          chit: {
            include: {
              subscriptions: { include: { customer: true } },
            },
          },
          bids: {
            include: { customer: true },
            orderBy: { amount: 'desc' },
          },
        },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      // Get winner details if auction is completed
      let winner = null;
      if (auction.status === 'COMPLETED' && auction.winnerId) {
        winner = await prisma.customer.findUnique({
          where: { id: auction.winnerId },
        });
      }

      return {
        ...auction,
        winner,
      };
    } catch (error) {
      logger.error('Get auction by ID error:', error);
      throw error;
    }
  }

  static async createAuction(auctionData) {
    try {
      const { 
        chitId, 
        auctionDate, 
        startTime, 
        minBid, 
        maxBid, 
        description 
      } = auctionData;

      // Verify chit exists
      const chit = await prisma.chit.findUnique({
        where: { id: parseInt(chitId) },
      });

      if (!chit) {
        throw new Error('Chit not found');
      }

      const auction = await prisma.auction.create({
        data: {
          chitId: parseInt(chitId),
          auctionDate: new Date(auctionDate),
          startTime: new Date(startTime),
          status: 'SCHEDULED',
          minBid: minBid ? parseFloat(minBid) : null,
          maxBid: maxBid ? parseFloat(maxBid) : null,
          description,
        },
        include: {
          chit: true,
        },
      });

      logger.info(`Auction created: ${auction.id} for chit ${chitId}`);
      return auction;
    } catch (error) {
      logger.error('Create auction error:', error);
      throw error;
    }
  }

  static async updateAuction(id, auctionData) {
    try {
      const existingAuction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
      });

      if (!existingAuction) {
        throw new Error('Auction not found');
      }

      // Don't allow updates to running or completed auctions
      if (existingAuction.status !== 'SCHEDULED') {
        throw new Error('Cannot update auction that is not scheduled');
      }

      const { 
        auctionDate, 
        startTime, 
        minBid, 
        maxBid, 
        description 
      } = auctionData;

      const auction = await prisma.auction.update({
        where: { id: parseInt(id) },
        data: {
          ...(auctionDate && { auctionDate: new Date(auctionDate) }),
          ...(startTime && { startTime: new Date(startTime) }),
          ...(minBid !== undefined && { minBid: minBid ? parseFloat(minBid) : null }),
          ...(maxBid !== undefined && { maxBid: maxBid ? parseFloat(maxBid) : null }),
          ...(description !== undefined && { description }),
        },
        include: {
          chit: true,
        },
      });

      logger.info(`Auction updated: ${auction.id}`);
      return auction;
    } catch (error) {
      logger.error('Update auction error:', error);
      throw error;
    }
  }

  static async startAuction(id) {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
        include: { chit: true },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      if (auction.status !== 'SCHEDULED') {
        throw new Error('Auction is not scheduled');
      }

      // Start the auction
      const auctionHandler = getAuctionHandler();
      if (auctionHandler) {
        await auctionHandler.startAuction(parseInt(id));
      } else {
        // Fallback if socket handler not available
        await prisma.auction.update({
          where: { id: parseInt(id) },
          data: { 
            status: 'RUNNING',
            startTime: new Date(),
          },
        });
      }

      logger.info(`Auction started: ${id}`);
      return { message: 'Auction started successfully' };
    } catch (error) {
      logger.error('Start auction error:', error);
      throw error;
    }
  }

  static async endAuction(id) {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
        include: {
          bids: {
            orderBy: { amount: 'desc' },
            take: 1,
            include: { customer: true },
          },
        },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      if (auction.status !== 'RUNNING') {
        throw new Error('Auction is not running');
      }

      // End the auction
      const auctionHandler = getAuctionHandler();
      if (auctionHandler) {
        await auctionHandler.endAuction(parseInt(id));
      } else {
        // Fallback if socket handler not available
        const winningBid = auction.bids[0];
        await prisma.auction.update({
          where: { id: parseInt(id) },
          data: { 
            status: 'COMPLETED',
            endTime: new Date(),
            winningBid: winningBid?.amount,
            winnerId: winningBid?.customerId,
          },
        });
      }

      logger.info(`Auction ended: ${id}`);
      return { message: 'Auction ended successfully' };
    } catch (error) {
      logger.error('End auction error:', error);
      throw error;
    }
  }

  static async cancelAuction(id) {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      if (auction.status === 'COMPLETED') {
        throw new Error('Cannot cancel completed auction');
      }

      await prisma.auction.update({
        where: { id: parseInt(id) },
        data: { status: 'CANCELLED' },
      });

      logger.info(`Auction cancelled: ${id}`);
      return { message: 'Auction cancelled successfully' };
    } catch (error) {
      logger.error('Cancel auction error:', error);
      throw error;
    }
  }

  static async getAuctionResults(id) {
    try {
      const auction = await prisma.auction.findUnique({
        where: { id: parseInt(id) },
        include: {
          chit: true,
          bids: {
            include: { customer: true },
            orderBy: { amount: 'desc' },
          },
        },
      });

      if (!auction) {
        throw new Error('Auction not found');
      }

      const winner = auction.bids.find(bid => bid.isWinning);
      const totalBids = auction.bids.length;
      const uniqueBidders = new Set(auction.bids.map(bid => bid.customerId)).size;
      const averageBid = totalBids > 0 ? 
        auction.bids.reduce((sum, bid) => sum + bid.amount, 0) / totalBids : 0;

      return {
        auction,
        winner,
        statistics: {
          totalBids,
          uniqueBidders,
          averageBid,
          highestBid: auction.bids[0]?.amount || 0,
          lowestBid: auction.bids[auction.bids.length - 1]?.amount || 0,
        },
      };
    } catch (error) {
      logger.error('Get auction results error:', error);
      throw error;
    }
  }
}

module.exports = AuctionService;