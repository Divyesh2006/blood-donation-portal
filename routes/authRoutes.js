const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const BloodBank = require('../models/BloodBank');
const Admin = require('../models/Admin');

// Generate JWT Token
const generateToken = (id, userType) => {
  return jwt.sign({ id, userType }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRE
  });
};

// @route   POST /api/auth/register
// @desc    Register a new user
// @access  Public
router.post('/register', async (req, res) => {
  try {
    const { userType, email, password, ...otherData } = req.body;

    // Check if user exists
    let existingUser;
    switch (userType) {
      case 'donor':
        existingUser = await Donor.findOne({ email });
        break;
      case 'hospital':
        existingUser = await Hospital.findOne({ email });
        // Check for duplicate registration number
        if (!existingUser && otherData.registrationNumber) {
          existingUser = await Hospital.findOne({ registrationNumber: otherData.registrationNumber });
          if (existingUser) {
            return res.status(400).json({ 
              success: false, 
              message: 'A hospital with this registration number already exists' 
            });
          }
        }
        break;
      case 'bloodbank':
        existingUser = await BloodBank.findOne({ email });
        // Check for duplicate license number
        if (!existingUser && otherData.licenseNumber) {
          existingUser = await BloodBank.findOne({ licenseNumber: otherData.licenseNumber });
          if (existingUser) {
            return res.status(400).json({ 
              success: false, 
              message: 'A blood bank with this license number already exists' 
            });
          }
        }
        break;
      case 'admin':
        existingUser = await Admin.findOne({ email });
        break;
      default:
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid user type' 
        });
    }

    if (existingUser) {
      return res.status(400).json({ 
        success: false, 
        message: 'User already exists with this email' 
      });
    }

    // Create new user
    let newUser;
    const userData = { email, password, userType, ...otherData };

    switch (userType) {
      case 'donor':
        newUser = new Donor(userData);
        break;
      case 'hospital':
        newUser = new Hospital(userData);
        break;
      case 'bloodbank':
        newUser = new BloodBank(userData);
        break;
      case 'admin':
        newUser = new Admin(userData);
        break;
    }

    await newUser.save();

    // Generate token
    const token = generateToken(newUser._id, userType);

    // Remove password from response
    const userResponse = newUser.toObject();
    delete userResponse.password;

    // Emit Socket.IO event for new user registration
    const io = req.app.get('io');
    if (io) {
      if (userType === 'donor') {
        io.emit('donor-updated', { donorId: newUser._id, donor: userResponse });
      } else if (userType === 'hospital') {
        io.emit('hospital-updated', { hospitalId: newUser._id, hospital: userResponse });
      } else if (userType === 'bloodbank') {
        io.emit('bloodbank-updated', { bloodBankId: newUser._id, bloodBank: userResponse });
      }
    }

    res.status(201).json({
      success: true,
      message: 'Registration successful',
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Registration error:', error);
    
    // Handle duplicate key errors more gracefully
    if (error.code === 11000) {
      const field = Object.keys(error.keyPattern)[0];
      return res.status(400).json({ 
        success: false, 
        message: `A user with this ${field} already exists. Please use a different ${field}.` 
      });
    }
    
    res.status(500).json({ 
      success: false, 
      message: 'Server error during registration',
      error: error.message 
    });
  }
});

// @route   POST /api/auth/login
// @desc    Login user
// @access  Public
router.post('/login', async (req, res) => {
  try {
    const { email, password, userType } = req.body;

    // Validate input
    if (!email || !password || !userType) {
      return res.status(400).json({ 
        success: false, 
        message: 'Please provide email, password, and user type' 
      });
    }

    // Find user
    let user;
    switch (userType) {
      case 'donor':
        user = await Donor.findOne({ email });
        break;
      case 'hospital':
        user = await Hospital.findOne({ email });
        break;
      case 'bloodbank':
        user = await BloodBank.findOne({ email });
        break;
      case 'admin':
        user = await Admin.findOne({ email });
        break;
      default:
        return res.status(400).json({ 
          success: false, 
          message: 'Invalid user type' 
        });
    }

    if (!user) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Check password
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ 
        success: false, 
        message: 'Invalid credentials' 
      });
    }

    // Update last login/active
    user.lastActive = Date.now();
    if (userType === 'admin') {
      user.lastLogin = Date.now();
    }
    await user.save();

    // Generate token
    const token = generateToken(user._id, userType);

    // Remove password from response
    const userResponse = user.toObject();
    delete userResponse.password;

    res.json({
      success: true,
      message: 'Login successful',
      token,
      user: userResponse
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ 
      success: false, 
      message: 'Server error during login',
      error: error.message 
    });
  }
});

module.exports = router;
