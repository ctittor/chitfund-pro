const logger = require('../utils/logger');

const roleAccess = (allowedRoles) => {
  return (req, res, next) => {
    try {
      if (!req.user) {
        return res.status(401).json({
          success: false,
          message: 'Authentication required',
        });
      }

      if (!allowedRoles.includes(req.user.role)) {
        logger.warn(`Access denied for user ${req.user.id} with role ${req.user.role}`);
        return res.status(403).json({
          success: false,
          message: 'Insufficient permissions',
        });
      }

      next();
    } catch (error) {
      logger.error('Role access error:', error);
      return res.status(500).json({
        success: false,
        message: 'Internal server error',
      });
    }
  };
};

// Specific role middleware
const superAdminOnly = roleAccess(['SUPER_ADMIN']);
const adminOnly = roleAccess(['SUPER_ADMIN', 'ADMIN']);
const customerOnly = roleAccess(['CUSTOMER']);
const adminOrCustomer = roleAccess(['SUPER_ADMIN', 'ADMIN', 'CUSTOMER']);

module.exports = {
  roleAccess,
  superAdminOnly,
  adminOnly,
  customerOnly,
  adminOrCustomer,
};