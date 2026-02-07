const express = require('express');
const router = express.Router();
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const BloodBank = require('../models/BloodBank');
const Admin = require('../models/Admin');
const BloodRequest = require('../models/BloodRequest');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/admin/dashboard
// @desc    Get admin dashboard statistics
// @access  Private (Admin)
router.get('/dashboard', auth, authorize('admin'), async (req, res) => {
  try {
    const totalDonors = await Donor.countDocuments();
    const availableDonors = await Donor.countDocuments({ isAvailable: true });
    const totalHospitals = await Hospital.countDocuments();
    const totalBloodBanks = await BloodBank.countDocuments();
    const totalRequests = await BloodRequest.countDocuments();
    const openRequests = await BloodRequest.countDocuments({ status: 'Open' });
    const criticalRequests = await BloodRequest.countDocuments({ 
      status: 'Open', 
      urgency: 'Critical' 
    });
    
    // Recent activity
    const recentDonors = await Donor.find()
      .select('fullName email bloodGroup createdAt isVerified')
      .sort({ createdAt: -1 })
      .limit(10);
    
    const recentRequests = await BloodRequest.find()
      .populate('requestedBy', 'hospitalName bloodBankName')
      .sort({ requestedAt: -1 })
      .limit(10);
    
    // Blood group distribution
    const bloodGroupStats = await Donor.aggregate([
      { $group: { _id: '$bloodGroup', count: { $sum: 1 } } },
      { $sort: { _id: 1 } }
    ]);
    
    const stats = {
      overview: {
        totalDonors,
        availableDonors,
        totalHospitals,
        totalBloodBanks,
        totalRequests,
        openRequests,
        criticalRequests
      },
      recentActivity: {
        recentDonors,
        recentRequests
      },
      bloodGroupDistribution: bloodGroupStats
    };
    
    res.json({ success: true, statistics: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/donors
// @desc    Get all donors with filters
// @access  Private (Admin)
router.get('/donors', auth, authorize('admin'), async (req, res) => {
  try {
    const { bloodGroup, city, isVerified, isAvailable, page = 1, limit = 20 } = req.query;
    
    let filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';
    
    const donors = await Donor.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Donor.countDocuments(filter);
    
    res.json({ 
      success: true, 
      count: donors.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      donors 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/hospitals
// @desc    Get all hospitals
// @access  Private (Admin)
router.get('/hospitals', auth, authorize('admin'), async (req, res) => {
  try {
    const { city, isVerified, page = 1, limit = 20 } = req.query;
    
    let filter = {};
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
    
    const hospitals = await Hospital.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await Hospital.countDocuments(filter);
    
    res.json({ 
      success: true, 
      count: hospitals.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      hospitals 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/blood-banks
// @desc    Get all blood banks (alias route)
// @access  Private (Admin)
router.get('/blood-banks', auth, authorize('admin'), async (req, res) => {
  try {
    const { city, isVerified, page = 1, limit = 100 } = req.query;
    
    let filter = {};
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
    
    const bloodBanks = await BloodBank.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await BloodBank.countDocuments(filter);
    
    res.json({ 
      success: true, 
      count: bloodBanks.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      bloodBanks 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/blood-banks/:id
// @desc    Get single blood bank details
// @access  Private (Admin)
router.get('/blood-banks/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.params.id).select('-password');
    
    if (!bloodBank) {
      return res.status(404).json({ success: false, message: 'Blood bank not found' });
    }
    
    res.json({ success: true, bloodBank });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/hospitals/:id
// @desc    Get single hospital details
// @access  Private (Admin)
router.get('/hospitals/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.params.id).select('-password');
    
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }
    
    res.json({ success: true, hospital });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/bloodbanks
// @desc    Get all blood banks
// @access  Private (Admin)
router.get('/bloodbanks', auth, authorize('admin'), async (req, res) => {
  try {
    const { city, isVerified, page = 1, limit = 20 } = req.query;
    
    let filter = {};
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (isVerified !== undefined) filter.isVerified = isVerified === 'true';
    
    const bloodBanks = await BloodBank.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await BloodBank.countDocuments(filter);
    
    res.json({ 
      success: true, 
      count: bloodBanks.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      bloodBanks 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/admin/verify/:userType/:id
// @desc    Verify a user account
// @access  Private (Admin)
router.put('/verify/:userType/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const { userType, id } = req.params;
    const { isVerified } = req.body;
    
    let user;
    let Model;
    
    switch (userType) {
      case 'donor':
        Model = Donor;
        break;
      case 'hospital':
        Model = Hospital;
        break;
      case 'bloodbank':
        Model = BloodBank;
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid user type' });
    }
    
    user = await Model.findByIdAndUpdate(
      id,
      { isVerified },
      { new: true }
    ).select('-password');
    
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Log admin activity
    const admin = await Admin.findById(req.userId);
    admin.activityLog.push({
      action: 'Account Verification',
      description: `${isVerified ? 'Verified' : 'Unverified'} ${userType} account`,
      targetUser: id,
      targetUserType: userType,
      timestamp: Date.now()
    });
    await admin.save();
    
    // Emit real-time update
    req.app.get('io').emit('account-verified', {
      userType,
      userId: id,
      isVerified
    });
    
    res.json({ 
      success: true, 
      message: `Account ${isVerified ? 'verified' : 'unverified'} successfully`,
      user 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   DELETE /api/admin/user/:userType/:id
// @desc    Delete a user account
// @access  Private (Admin - Super Admin only)
router.delete('/user/:userType/:id', auth, authorize('admin'), async (req, res) => {
  try {
    const admin = await Admin.findById(req.userId);
    if (admin.role !== 'Super Admin') {
      return res.status(403).json({ 
        success: false, 
        message: 'Only Super Admin can delete accounts' 
      });
    }
    
    const { userType, id } = req.params;
    
    let Model;
    switch (userType) {
      case 'donor':
        Model = Donor;
        break;
      case 'hospital':
        Model = Hospital;
        break;
      case 'bloodbank':
        Model = BloodBank;
        break;
      case 'admin':
        Model = Admin;
        break;
      default:
        return res.status(400).json({ success: false, message: 'Invalid user type' });
    }
    
    const user = await Model.findByIdAndDelete(id);
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }
    
    // Log activity
    admin.activityLog.push({
      action: 'Account Deletion',
      description: `Deleted ${userType} account`,
      targetUser: id,
      targetUserType: userType,
      timestamp: Date.now()
    });
    await admin.save();
    
    res.json({ success: true, message: 'Account deleted successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/requests
// @desc    Get all blood requests
// @access  Private (Admin)
router.get('/requests', auth, authorize('admin'), async (req, res) => {
  try {
    const { status, urgency, page = 1, limit = 20 } = req.query;
    
    let filter = {};
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;
    
    const requests = await BloodRequest.find(filter)
      .populate('requestedBy', 'hospitalName bloodBankName address phone')
      .sort({ priorityScore: -1, requestedAt: -1 })
      .limit(parseInt(limit))
      .skip((parseInt(page) - 1) * parseInt(limit));
    
    const total = await BloodRequest.countDocuments(filter);
    
    res.json({ 
      success: true, 
      count: requests.length,
      total,
      page: parseInt(page),
      pages: Math.ceil(total / parseInt(limit)),
      requests 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/admin/broadcast
// @desc    Send broadcast notification
// @access  Private (Admin)
router.post('/broadcast', auth, authorize('admin'), async (req, res) => {
  try {
    const { title, message, targetAudience, urgency } = req.body;
    
    // Emit broadcast notification
    req.app.get('io').to(targetAudience).emit('broadcast-notification', {
      title,
      message,
      urgency,
      timestamp: Date.now()
    });
    
    // Log activity
    const admin = await Admin.findById(req.userId);
    admin.activityLog.push({
      action: 'Broadcast Notification',
      description: `Sent broadcast to ${targetAudience}: ${title}`,
      timestamp: Date.now()
    });
    await admin.save();
    
    res.json({ 
      success: true, 
      message: 'Broadcast notification sent successfully' 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/admin/reports
// @desc    Generate reports
// @access  Private (Admin)
router.get('/reports', auth, authorize('admin'), async (req, res) => {
  try {
    const { reportType, startDate, endDate } = req.query;
    
    let report = {};
    
    if (reportType === 'donations') {
      // Donation report
      const donations = await Donor.aggregate([
        {
          $unwind: '$donationHistory'
        },
        {
          $match: {
            'donationHistory.donationDate': {
              $gte: new Date(startDate),
              $lte: new Date(endDate)
            }
          }
        },
        {
          $group: {
            _id: '$bloodGroup',
            totalDonations: { $sum: 1 },
            totalUnits: { $sum: '$donationHistory.unitsCollected' }
          }
        }
      ]);
      
      report = { type: 'donations', data: donations };
    } else if (reportType === 'requests') {
      // Requests report
      const requests = await BloodRequest.aggregate([
        {
          $match: {
            requestedAt: {
              $gte: new Date(startDate),
              $lte: new Date(endDate)
            }
          }
        },
        {
          $group: {
            _id: {
              bloodGroup: '$bloodGroup',
              status: '$status'
            },
            count: { $sum: 1 },
            totalUnits: { $sum: '$unitsRequired' }
          }
        }
      ]);
      
      report = { type: 'requests', data: requests };
    }
    
    res.json({ success: true, report });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
