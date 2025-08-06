const CustomerService = require('../services/CustomerService');
const { z } = require('zod');
const logger = require('../utils/logger');

// Validation schemas
const createCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(2),
    phone: z.string().min(10),
    address: z.string().optional(),
    aadharNumber: z.string().optional(),
    panNumber: z.string().optional(),
    email: z.string().email().optional(),
    password: z.string().min(6).optional(),
  }),
});

const updateCustomerSchema = z.object({
  body: z.object({
    name: z.string().min(2).optional(),
    phone: z.string().min(10).optional(),
    address: z.string().optional(),
    aadharNumber: z.string().optional(),
    panNumber: z.string().optional(),
  }),
});

class CustomerController {
  static async getAllCustomers(req, res, next) {
    try {
      const options = {
        page: parseInt(req.query.page) || 1,
        limit: parseInt(req.query.limit) || 10,
        search: req.query.search || '',
        sortBy: req.query.sortBy || 'createdAt',
        sortOrder: req.query.sortOrder || 'desc',
      };

      const result = await CustomerService.getAllCustomers(options);
      
      res.status(200).json({
        success: true,
        message: 'Customers retrieved successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerById(req, res, next) {
    try {
      const { id } = req.params;
      const customer = await CustomerService.getCustomerById(id);
      
      res.status(200).json({
        success: true,
        message: 'Customer retrieved successfully',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  static async createCustomer(req, res, next) {
    try {
      const customer = await CustomerService.createCustomer(req.body);
      
      res.status(201).json({
        success: true,
        message: 'Customer created successfully',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateCustomer(req, res, next) {
    try {
      const { id } = req.params;
      const customer = await CustomerService.updateCustomer(id, req.body);
      
      res.status(200).json({
        success: true,
        message: 'Customer updated successfully',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }

  static async deleteCustomer(req, res, next) {
    try {
      const { id } = req.params;
      const result = await CustomerService.deleteCustomer(id);
      
      res.status(200).json({
        success: true,
        message: 'Customer deleted successfully',
        data: result,
      });
    } catch (error) {
      next(error);
    }
  }

  static async getCustomerDashboard(req, res, next) {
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

      const dashboard = await CustomerService.getCustomerDashboard(customerId);
      
      res.status(200).json({
        success: true,
        message: 'Dashboard data retrieved successfully',
        data: dashboard,
      });
    } catch (error) {
      next(error);
    }
  }

  static async updateProfile(req, res, next) {
    try {
      if (req.user.role !== 'CUSTOMER') {
        return res.status(403).json({
          success: false,
          message: 'Access denied',
        });
      }

      const customer = await CustomerService.updateCustomer(
        req.user.customer.id, 
        req.body
      );
      
      res.status(200).json({
        success: true,
        message: 'Profile updated successfully',
        data: customer,
      });
    } catch (error) {
      next(error);
    }
  }
}

module.exports = {
  CustomerController,
  createCustomerSchema,
  updateCustomerSchema,
};