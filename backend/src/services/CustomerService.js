const { prisma } = require('../utils/prisma');
const logger = require('../utils/logger');

class CustomerService {
  static async getAllCustomers(options = {}) {
    try {
      const { 
        page = 1, 
        limit = 10, 
        search = '', 
        sortBy = 'createdAt', 
        sortOrder = 'desc' 
      } = options;

      const skip = (page - 1) * limit;

      const where = search ? {
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { phone: { contains: search, mode: 'insensitive' } },
          { user: { email: { contains: search, mode: 'insensitive' } } },
        ],
      } : {};

      const [customers, total] = await Promise.all([
        prisma.customer.findMany({
          where,
          include: {
            user: { select: { email: true, isActive: true, lastLogin: true } },
            subscriptions: { include: { chit: true } },
            _count: { select: { emiDetails: true, bids: true } },
          },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
        }),
        prisma.customer.count({ where }),
      ]);

      return {
        customers,
        pagination: {
          total,
          pages: Math.ceil(total / limit),
          page,
          limit,
        },
      };
    } catch (error) {
      logger.error('Get all customers error:', error);
      throw error;
    }
  }

  static async getCustomerById(id) {
    try {
      const customer = await prisma.customer.findUnique({
        where: { id: parseInt(id) },
        include: {
          user: { select: { email: true, isActive: true, lastLogin: true, createdAt: true } },
          subscriptions: {
            include: {
              chit: true,
            },
          },
          emiDetails: {
            include: { chit: true },
            orderBy: { dueDate: 'asc' },
          },
          bids: {
            include: { auction: { include: { chit: true } } },
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!customer) {
        throw new Error('Customer not found');
      }

      return customer;
    } catch (error) {
      logger.error('Get customer by ID error:', error);
      throw error;
    }
  }

  static async createCustomer(customerData) {
    try {
      const { name, phone, address, aadharNumber, panNumber, email, password } = customerData;

      // Check if phone already exists
      const existingCustomer = await prisma.customer.findUnique({
        where: { phone },
      });

      if (existingCustomer) {
        throw new Error('Customer with this phone number already exists');
      }

      // Create customer with or without user account
      const customer = await prisma.customer.create({
        data: {
          name,
          phone,
          address,
          aadharNumber,
          panNumber,
          ...(email && password && {
            user: {
              create: {
                email,
                password: await bcrypt.hash(password, 12),
                role: 'CUSTOMER',
              },
            },
          }),
        },
        include: {
          user: { select: { email: true, isActive: true } },
        },
      });

      logger.info(`Customer created: ${customer.name}`);
      return customer;
    } catch (error) {
      logger.error('Create customer error:', error);
      throw error;
    }
  }

  static async updateCustomer(id, customerData) {
    try {
      const { name, phone, address, aadharNumber, panNumber } = customerData;

      // Check if customer exists
      const existingCustomer = await prisma.customer.findUnique({
        where: { id: parseInt(id) },
      });

      if (!existingCustomer) {
        throw new Error('Customer not found');
      }

      // Check if phone is being updated and is unique
      if (phone && phone !== existingCustomer.phone) {
        const phoneExists = await prisma.customer.findUnique({
          where: { phone },
        });

        if (phoneExists) {
          throw new Error('Phone number already exists');
        }
      }

      const customer = await prisma.customer.update({
        where: { id: parseInt(id) },
        data: {
          ...(name && { name }),
          ...(phone && { phone }),
          ...(address && { address }),
          ...(aadharNumber && { aadharNumber }),
          ...(panNumber && { panNumber }),
        },
        include: {
          user: { select: { email: true, isActive: true } },
        },
      });

      logger.info(`Customer updated: ${customer.id}`);
      return customer;
    } catch (error) {
      logger.error('Update customer error:', error);
      throw error;
    }
  }

  static async deleteCustomer(id) {
    try {
      const customer = await prisma.customer.findUnique({
        where: { id: parseInt(id) },
        include: { subscriptions: true, emiDetails: true },
      });

      if (!customer) {
        throw new Error('Customer not found');
      }

      // Check if customer has active subscriptions
      const activeSubscriptions = customer.subscriptions.filter(sub => sub.status === 'ACTIVE');
      if (activeSubscriptions.length > 0) {
        throw new Error('Cannot delete customer with active subscriptions');
      }

      // Check if customer has pending EMIs
      const pendingEmis = customer.emiDetails.filter(emi => emi.status === 'PENDING');
      if (pendingEmis.length > 0) {
        throw new Error('Cannot delete customer with pending EMIs');
      }

      await prisma.customer.delete({
        where: { id: parseInt(id) },
      });

      logger.info(`Customer deleted: ${id}`);
      return { message: 'Customer deleted successfully' };
    } catch (error) {
      logger.error('Delete customer error:', error);
      throw error;
    }
  }

  static async getCustomerDashboard(customerId) {
    try {
      const customer = await prisma.customer.findUnique({
        where: { id: parseInt(customerId) },
        include: {
          subscriptions: {
            include: { chit: true },
            where: { status: 'ACTIVE' },
          },
          emiDetails: {
            include: { chit: true },
            where: { status: { in: ['PENDING', 'OVERDUE'] } },
            orderBy: { dueDate: 'asc' },
          },
          bids: {
            include: { 
              auction: { 
                include: { chit: true },
                where: { status: 'RUNNING' }
              } 
            },
            where: { auction: { status: 'RUNNING' } },
            orderBy: { createdAt: 'desc' },
          },
        },
      });

      if (!customer) {
        throw new Error('Customer not found');
      }

      // Get upcoming auctions for customer's chits
      const upcomingAuctions = await prisma.auction.findMany({
        where: {
          status: 'SCHEDULED',
          chit: {
            subscriptions: {
              some: { customerId: parseInt(customerId), status: 'ACTIVE' },
            },
          },
        },
        include: { chit: true },
        orderBy: { auctionDate: 'asc' },
        take: 5,
      });

      return {
        customer,
        activeSubscriptions: customer.subscriptions,
        pendingEmis: customer.emiDetails,
        activeBids: customer.bids,
        upcomingAuctions,
      };
    } catch (error) {
      logger.error('Get customer dashboard error:', error);
      throw error;
    }
  }
}

module.exports = CustomerService;