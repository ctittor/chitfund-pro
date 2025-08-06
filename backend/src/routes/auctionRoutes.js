const express = require('express');
const { AuctionController, createAuctionSchema, updateAuctionSchema } = require('../controllers/AuctionController');
const { authenticateUser } = require('../middleware/authenticateUser');
const { roleAccess, adminOnly, customerOnly, adminOrCustomer } = require('../middleware/roleAccess');
const { validate, paginationSchema, idParamSchema } = require('../middleware/validation');

const router = express.Router();

// Apply authentication to all routes
router.use(authenticateUser);

// Public routes (with authentication)
router.get('/', 
  validate(paginationSchema), 
  AuctionController.getAllAuctions
);

router.get('/:id', 
  validate(idParamSchema), 
  AuctionController.getAuctionById
);

router.get('/:id/results', 
  validate(idParamSchema), 
  AuctionController.getAuctionResults
);

// Admin-only routes
router.post('/', 
  adminOnly, 
  validate(createAuctionSchema), 
  AuctionController.createAuction
);

router.put('/:id', 
  adminOnly, 
  validate(idParamSchema), 
  validate(updateAuctionSchema), 
  AuctionController.updateAuction
);

router.post('/:id/start', 
  adminOnly, 
  validate(idParamSchema), 
  AuctionController.startAuction
);

router.post('/:id/end', 
  adminOnly, 
  validate(idParamSchema), 
  AuctionController.endAuction
);

router.post('/:id/cancel', 
  adminOnly, 
  validate(idParamSchema), 
  AuctionController.cancelAuction
);

// Customer routes
router.get('/customer/me', 
  customerOnly, 
  AuctionController.getCustomerAuctions
);

module.exports = router;