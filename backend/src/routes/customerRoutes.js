const express = require('express');
const { CustomerController, createCustomerSchema, updateCustomerSchema } = require('../controllers/CustomerController');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, adminOnly, customerOnly } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Admin routes for customer management
router.get('/', 
  adminOnly, 
  validate(paginationSchema), 
  CustomerController.getAllCustomers
);

router.post('/', 
  adminOnly, 
  validate(createCustomerSchema), 
  CustomerController.createCustomer
);

router.get('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  CustomerController.getCustomerById
);

router.put('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  validate(updateCustomerSchema), 
  CustomerController.updateCustomer
);

router.delete('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  CustomerController.deleteCustomer
);

// Customer-specific routes
router.get('/dashboard/me', 
  customerOnly, 
  CustomerController.getCustomerDashboard
);

router.put('/profile/me', 
  customerOnly, 
  validate(updateCustomerSchema), 
  CustomerController.updateProfile
);

// Admin route to get specific customer dashboard
router.get('/:customerId/dashboard', 
  adminOnly, 
  CustomerController.getCustomerDashboard
);

module.exports = router;