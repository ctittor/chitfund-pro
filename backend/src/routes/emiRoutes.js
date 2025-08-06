const express = require('express');
const { EmiController, updateEmiSchema, recordPaymentSchema } = require('../controllers/EmiController');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, adminOnly, customerOnly, adminOrCustomer } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Admin routes
router.get('/', 
  adminOnly, 
  validate(paginationSchema), 
  EmiController.getAllEmis
);

router.get('/overdue', 
  adminOnly, 
  EmiController.getOverdueEmis
);

router.get('/statistics', 
  adminOnly, 
  EmiController.getEmiStatistics
);

router.get('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  EmiController.getEmiById
);

router.put('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  validate(updateEmiSchema), 
  EmiController.updateEmi
);

router.post('/:id/payment', 
  adminOnly, 
  validate(idParamSchema), 
  validate(recordPaymentSchema), 
  EmiController.recordPayment
);

// Customer routes
router.get('/customer/me', 
  customerOnly, 
  validate(paginationSchema), 
  EmiController.getCustomerEmis
);

module.exports = router;