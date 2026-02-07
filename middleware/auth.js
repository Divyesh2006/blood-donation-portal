const jwt = require('jsonwebtoken');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const BloodBank = require('../models/BloodBank');
const Admin = require('../models/Admin');

const auth = async (req, res, next) => {
  try {
    // Get token from header
    const token = req.header('Authorization')?.replace('Bearer ', '');
    
    if (!token) {
      return res.status(401).json({ 
        success: false, 
        message: 'No authentication token, access denied' 
      });
    }

    // Verify token
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    // Find user based on userType
    let user;
    switch (decoded.userType) {
      case 'donor':
        user = await Donor.findById(decoded.id).select('-password');
        break;
      case 'hospital':
        user = await Hospital.findById(decoded.id).select('-password');
        break;
      case 'bloodbank':
        user = await BloodBank.findById(decoded.id).select('-password');
        break;
      case 'admin':
        user = await Admin.findById(decoded.id).select('-password');
        break;
      default:
        return res.status(401).json({ 
          success: false, 
          message: 'Invalid user type' 
        });
    }

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'User not found' 
      });
    }

    // Attach user to request
    req.user = user;
    req.userId = decoded.id;
    req.userType = decoded.userType;
    
    next();
  } catch (error) {
    console.error('Auth middleware error:', error);
    res.status(401).json({ 
      success: false, 
      message: 'Token is not valid' 
    });
  }
};

// Middleware to check specific user types
const authorize = (...userTypes) => {
  return (req, res, next) => {
    console.log(`🔐 Authorization check: UserType=${req.userType}, Required=${userTypes.join(',')}`);
    if (!userTypes.includes(req.userType)) {
      console.log(`❌ Authorization failed: ${req.userType} not in [${userTypes.join(',')}]`);
      return res.status(403).json({ 
        success: false, 
        message: 'Access denied. Insufficient permissions.' 
      });
    }
    console.log(`✅ Authorization passed`);
    next();
  };
};

module.exports = { auth, authorize };
