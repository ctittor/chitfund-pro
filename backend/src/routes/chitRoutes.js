const express = require('express');
const { ChitController, createChitSchema, updateChitSchema, addCustomerSchema } = require('../controllers/ChitController');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, adminOnly, customerOnly, adminOrCustomer } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Public routes (with authentication)
router.get('/', 
  validate(paginationSchema), 
  ChitController.getAllChits
);

router.get('/:id', 
  validate(idParamSchema), 
  ChitController.getChitById
);

// Admin-only routes
router.post('/', 
  adminOnly, 
  validate(createChitSchema), 
  ChitController.createChit
);

router.put('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  validate(updateChitSchema), 
  ChitController.updateChit
);

router.delete('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  ChitController.deleteChit
);

router.post('/:id/customers', 
  adminOnly, 
  validate(idParamSchema), 
  validate(addCustomerSchema), 
  ChitController.addCustomerToChit
);

router.get('/:id/analytics', 
  adminOnly, 
  validate(idParamSchema), 
  ChitController.getChitAnalytics
);

// Customer routes
router.get('/customer/me', 
  customerOnly, 
  ChitController.getCustomerChits
);

module.exports = router;