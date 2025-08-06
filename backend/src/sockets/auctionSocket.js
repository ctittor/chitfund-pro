const { prisma } = require('../utils/prisma');
const JWTUtils = require('../utils/jwt');
const logger = require('../utils/logger');

class AuctionSocketHandler {
  constructor(io) {
    this.io = io;
    this.activeAuctions = new Map(); // Store active auction data
    this.userSockets = new Map(); // Store user socket mappings
  }

  // Initialize socket connection
  async handleConnection(socket) {
    try {
      // Authenticate socket connection
      const token = socket.handshake.auth.token;
      if (!token) {
        socket.emit('error', { message: 'Authentication required' });
        socket.disconnect();
        return;
      }

      const decoded = await JWTUtils.verifyAccessToken(token);
      const user = await prisma.user.findUnique({
        where: { id: decoded.id },
        include: { customer: true, admin: true },
      });

      if (!user) {
        socket.emit('error', { message: 'User not found' });
        socket.disconnect();
        return;
      }

      socket.user = user;
      this.userSockets.set(user.id, socket);

      logger.info(`User ${user.id} connected to auction socket`);

      // Handle socket events
      this.handleJoinAuction(socket);
      this.handlePlaceBid(socket);
      this.handleLeaveAuction(socket);
      this.handleDisconnection(socket);

      socket.emit('connected', { 
        message: 'Connected to auction system',
        user: { id: user.id, role: user.role }
      });

    } catch (error) {
      logger.error('Socket authentication error:', error);
      socket.emit('error', { message: 'Authentication failed' });
      socket.disconnect();
    }
  }

  // Handle joining an auction room
  handleJoinAuction(socket) {
    socket.on('join-auction', async (data) => {
      try {
        const { auctionId } = data;

        // Validate auction exists and is active
        const auction = await prisma.auction.findUnique({
          where: { id: parseInt(auctionId) },
          include: {
            chit: true,
            bids: {
              include: { customer: true },
              orderBy: { timestamp: 'desc' },
              take: 10,
            },
          },
        });

        if (!auction) {
          socket.emit('error', { message: 'Auction not found' });
          return;
        }

        if (auction.status !== 'RUNNING') {
          socket.emit('error', { message: 'Auction is not active' });
          return;
        }

        // Check if user is authorized to participate
        if (socket.user.role === 'CUSTOMER') {
          const subscription = await prisma.subscription.findFirst({
            where: {
              customerId: socket.user.customer.id,
              chitId: auction.chitId,
              status: 'ACTIVE',
            },
          });

          if (!subscription) {
            socket.emit('error', { message: 'Not authorized to participate in this auction' });
            return;
          }
        }

        // Join the auction room
        socket.join(`auction-${auctionId}`);
        
        // Store auction participation
        if (!this.activeAuctions.has(auctionId)) {
          this.activeAuctions.set(auctionId, {
            participants: new Set(),
            currentBid: auction.bids[0] || null,
            startTime: auction.startTime,
            endTime: auction.endTime,
          });
        }

        this.activeAuctions.get(auctionId).participants.add(socket.user.id);

        // Send current auction state
        socket.emit('auction-joined', {
          auction: {
            id: auction.id,
            chitName: auction.chit.name,
            status: auction.status,
            startTime: auction.startTime,
            endTime: auction.endTime,
            minBid: auction.minBid,
            maxBid: auction.maxBid,
          },
          recentBids: auction.bids,
          participantCount: this.activeAuctions.get(auctionId).participants.size,
        });

        // Notify others about new participant
        socket.to(`auction-${auctionId}`).emit('participant-joined', {
          participantCount: this.activeAuctions.get(auctionId).participants.size,
        });

        logger.info(`User ${socket.user.id} joined auction ${auctionId}`);

      } catch (error) {
        logger.error('Join auction error:', error);
        socket.emit('error', { message: 'Failed to join auction' });
      }
    });
  }

  // Handle placing a bid
  handlePlaceBid(socket) {
    socket.on('place-bid', async (data) => {
      try {
        const { auctionId, amount } = data;

        // Validate input
        if (!auctionId || !amount || amount <= 0) {
          socket.emit('bid-error', { message: 'Invalid bid data' });
          return;
        }

        // Only customers can place bids
        if (socket.user.role !== 'CUSTOMER') {
          socket.emit('bid-error', { message: 'Only customers can place bids' });
          return;
        }

        // Get auction details
        const auction = await prisma.auction.findUnique({
          where: { id: parseInt(auctionId) },
          include: {
            bids: {
              orderBy: { timestamp: 'desc' },
              take: 1,
            },
          },
        });

        if (!auction || auction.status !== 'RUNNING') {
          socket.emit('bid-error', { message: 'Auction is not active' });
          return;
        }

        // Validate bid amount
        if (auction.minBid && amount < auction.minBid) {
          socket.emit('bid-error', { 
            message: `Bid must be at least ${auction.minBid}` 
          });
          return;
        }

        if (auction.maxBid && amount > auction.maxBid) {
          socket.emit('bid-error', { 
            message: `Bid cannot exceed ${auction.maxBid}` 
          });
          return;
        }

        // Check if bid is higher than current highest bid
        const currentHighestBid = auction.bids[0];
        if (currentHighestBid && amount <= currentHighestBid.amount) {
          socket.emit('bid-error', { 
            message: `Bid must be higher than current bid of ${currentHighestBid.amount}` 
          });
          return;
        }

        // Create the bid using transaction
        const result = await prisma.$transaction(async (tx) => {
          // Update previous winning bids
          await tx.bid.updateMany({
            where: { auctionId: parseInt(auctionId) },
            data: { isWinning: false },
          });

          // Create new bid
          const newBid = await tx.bid.create({
            data: {
              auctionId: parseInt(auctionId),
              customerId: socket.user.customer.id,
              amount: parseFloat(amount),
              isWinning: true,
            },
            include: {
              customer: true,
            },
          });

          return newBid;
        });

        // Update active auction data
        const auctionData = this.activeAuctions.get(auctionId);
        if (auctionData) {
          auctionData.currentBid = result;
        }

        // Broadcast new bid to all participants
        this.io.to(`auction-${auctionId}`).emit('new-bid', {
          bid: {
            id: result.id,
            amount: result.amount,
            timestamp: result.timestamp,
            customerName: result.customer.name,
            isWinning: result.isWinning,
          },
          auctionId: parseInt(auctionId),
        });

        // Send success confirmation to bidder
        socket.emit('bid-placed', {
          message: 'Bid placed successfully',
          bid: result,
        });

        logger.info(`Bid placed: User ${socket.user.id}, Amount ${amount}, Auction ${auctionId}`);

      } catch (error) {
        logger.error('Place bid error:', error);
        socket.emit('bid-error', { message: 'Failed to place bid' });
      }
    });
  }

  // Handle leaving an auction
  handleLeaveAuction(socket) {
    socket.on('leave-auction', (data) => {
      try {
        const { auctionId } = data;
        
        socket.leave(`auction-${auctionId}`);
        
        // Remove from active participants
        const auctionData = this.activeAuctions.get(auctionId);
        if (auctionData) {
          auctionData.participants.delete(socket.user.id);
          
          // Notify others about participant leaving
          socket.to(`auction-${auctionId}`).emit('participant-left', {
            participantCount: auctionData.participants.size,
          });
        }

        logger.info(`User ${socket.user.id} left auction ${auctionId}`);

      } catch (error) {
        logger.error('Leave auction error:', error);
      }
    });
  }

  // Handle socket disconnection
  handleDisconnection(socket) {
    socket.on('disconnect', () => {
      try {
        // Remove user from all active auctions
        this.activeAuctions.forEach((auctionData, auctionId) => {
          if (auctionData.participants.has(socket.user.id)) {
            auctionData.participants.delete(socket.user.id);
            
            // Notify others about participant leaving
            socket.to(`auction-${auctionId}`).emit('participant-left', {
              participantCount: auctionData.participants.size,
            });
          }
        });

        // Remove user socket mapping
        this.userSockets.delete(socket.user.id);

        logger.info(`User ${socket.user.id} disconnected from auction socket`);

      } catch (error) {
        logger.error('Socket disconnect error:', error);
      }
    });
  }

  // Admin functions for managing auctions
  async startAuction(auctionId) {
    try {
      const auction = await prisma.auction.update({
        where: { id: auctionId },
        data: { 
          status: 'RUNNING',
          startTime: new Date(),
        },
        include: { chit: true },
      });

      // Notify all connected users about auction start
      this.io.emit('auction-started', {
        auction: {
          id: auction.id,
          chitName: auction.chit.name,
          startTime: auction.startTime,
        },
      });

      logger.info(`Auction ${auctionId} started`);
      return auction;

    } catch (error) {
      logger.error('Start auction error:', error);
      throw error;
    }
  }

  async endAuction(auctionId) {
    try {
      // Get winning bid
      const winningBid = await prisma.bid.findFirst({
        where: { auctionId, isWinning: true },
        include: { customer: true },
      });

      const auction = await prisma.auction.update({
        where: { id: auctionId },
        data: { 
          status: 'COMPLETED',
          endTime: new Date(),
          winningBid: winningBid?.amount,
          winnerId: winningBid?.customerId,
        },
      });

      // Notify all participants about auction end
      this.io.to(`auction-${auctionId}`).emit('auction-ended', {
        auction: {
          id: auction.id,
          status: auction.status,
          endTime: auction.endTime,
          winningBid: winningBid,
        },
      });

      // Clean up active auction data
      this.activeAuctions.delete(auctionId);

      logger.info(`Auction ${auctionId} ended`);
      return auction;

    } catch (error) {
      logger.error('End auction error:', error);
      throw error;
    }
  }
}

// Initialize socket handling
let auctionHandler;

const initializeSocket = (io) => {
  auctionHandler = new AuctionSocketHandler(io);

  io.on('connection', (socket) => {
    auctionHandler.handleConnection(socket);
  });

  return auctionHandler;
};

module.exports = {
  initializeSocket,
  getAuctionHandler: () => auctionHandler,
};