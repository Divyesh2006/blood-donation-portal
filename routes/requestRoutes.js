const express = require('express');
const router = express.Router();
const BloodRequest = require('../models/BloodRequest');
const { auth } = require('../middleware/auth');

// @route   GET /api/requests
// @desc    Get all blood requests (default route)
// @access  Private
router.get('/', auth, async (req, res) => {
  try {
    const { status, urgency, bloodGroup, limit = 100 } = req.query;
    
    let filter = {};
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    
    const requests = await BloodRequest.find(filter)
      .populate('requestedBy', 'hospitalName bloodBankName address phone')
      .populate('matchedDonors.donor', 'fullName phone bloodGroup address')
      .sort({ priorityScore: -1, requestedAt: -1 })
      .limit(parseInt(limit));
    
    res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/requests/all
// @desc    Get all blood requests (filtered by user type)
// @access  Private
router.get('/all', auth, async (req, res) => {
  try {
    const { status, urgency, bloodGroup } = req.query;
    
    let filter = {};
    if (status) filter.status = status;
    if (urgency) filter.urgency = urgency;
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    
    const requests = await BloodRequest.find(filter)
      .populate('requestedBy', 'hospitalName bloodBankName address phone')
      .populate('matchedDonors.donor', 'fullName phone bloodGroup address')
      .sort({ priorityScore: -1, requestedAt: -1 });
    
    res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/requests/:id
// @desc    Get single blood request
// @access  Private
router.get('/:id', auth, async (req, res) => {
  try {
    const request = await BloodRequest.findById(req.params.id)
      .populate('requestedBy', 'hospitalName bloodBankName address phone emergencyPhone')
      .populate('responses.respondent', 'fullName bloodBankName phone')
      .populate('matchedDonors.donor', 'fullName phone bloodGroup address isAvailable');
    
    if (!request) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    res.json({ success: true, request });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
