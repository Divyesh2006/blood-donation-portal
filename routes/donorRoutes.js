const express = require('express');
const router = express.Router();
const Donor = require('../models/Donor');
const BloodRequest = require('../models/BloodRequest');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/donors/profile
// @desc    Get donor profile
// @access  Private (Donor)
router.get('/profile', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await Donor.findById(req.userId)
      .select('-password')
      .populate('donationHistory.bloodBank', 'bloodBankName')
      .populate('donationHistory.hospital', 'hospitalName');
    
    res.json({ success: true, donor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/donors/profile
// @desc    Update donor profile
// @access  Private (Donor)
router.put('/profile', auth, authorize('donor'), async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password; // Prevent password update through this route
    delete updates.email; // Prevent email update
    
    const donor = await Donor.findByIdAndUpdate(
      req.userId,
      { ...updates, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).select('-password');
    
    // Emit real-time update
    req.app.get('io').emit('donor-updated', { donorId: donor._id, donor });
    
    res.json({ success: true, message: 'Profile updated successfully', donor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/donors/availability
// @desc    Toggle donor availability
// @access  Private (Donor)
router.put('/availability', auth, authorize('donor'), async (req, res) => {
  try {
    const { isAvailable, availableForEmergency } = req.body;
    
    const donor = await Donor.findByIdAndUpdate(
      req.userId,
      { 
        isAvailable, 
        availableForEmergency,
        updatedAt: Date.now() 
      },
      { new: true }
    ).select('-password');
    
    // Emit real-time update to all dashboards
    const io = req.app.get('io');
    io.emit('donor-availability-changed', {
      donorId: donor._id,
      isAvailable: donor.isAvailable,
      availableForEmergency: donor.availableForEmergency,
      bloodGroup: donor.bloodGroup,
      location: donor.address
    });
    
    res.json({ 
      success: true, 
      message: `Availability status updated to ${isAvailable ? 'Available' : 'Not Available'}`,
      donor 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/donors/all
// @desc    Get all donors (with filters)
// @access  Private (Hospital, BloodBank, Admin)
router.get('/all', auth, authorize('hospital', 'bloodbank', 'admin'), async (req, res) => {
  try {
    const { bloodGroup, city, state, isAvailable, availableForEmergency } = req.query;
    
    let filter = {};
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (state) filter['address.state'] = new RegExp(state, 'i');
    if (isAvailable !== undefined) filter.isAvailable = isAvailable === 'true';
    if (availableForEmergency !== undefined) filter.availableForEmergency = availableForEmergency === 'true';
    
    const donors = await Donor.find(filter)
      .select('-password -medicalConditions -allergies -medications')
      .sort({ updatedAt: -1 });
    
    res.json({ success: true, count: donors.length, donors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/donors/available
// @desc    Get available donors by blood group and location
// @access  Private
router.get('/available', auth, async (req, res) => {
  try {
    const { bloodGroup, city, state } = req.query;
    
    let filter = { isAvailable: true };
    if (bloodGroup) filter.bloodGroup = bloodGroup;
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (state) filter['address.state'] = new RegExp(state, 'i');
    
    const donors = await Donor.find(filter)
      .select('fullName bloodGroup phone address.city address.state isAvailable availableForEmergency lastDonationDate totalDonations')
      .sort({ updatedAt: -1 });
    
    res.json({ success: true, count: donors.length, donors });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/donors/donation
// @desc    Record a new donation
// @access  Private (Donor, BloodBank, Admin)
router.post('/donation', auth, authorize('donor', 'bloodbank', 'admin'), async (req, res) => {
  try {
    const { donorId, bloodBankId, hospitalId, unitsCollected, remarks } = req.body;
    
    const targetDonorId = req.userType === 'donor' ? req.userId : donorId;
    
    const donor = await Donor.findById(targetDonorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor not found' });
    }
    
    // Add to donation history
    donor.donationHistory.push({
      donationDate: Date.now(),
      bloodBank: bloodBankId,
      hospital: hospitalId,
      unitsCollected,
      remarks
    });
    
    donor.lastDonationDate = Date.now();
    donor.totalDonations += 1;
    await donor.save();
    
    // Emit real-time update
    req.app.get('io').emit('donation-recorded', { donorId: donor._id, donation: donor.donationHistory[donor.donationHistory.length - 1] });
    
    res.json({ success: true, message: 'Donation recorded successfully', donor });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/donors/requests
// @desc    Get blood requests matching donor's profile
// @access  Private (Donor)
router.get('/requests', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await Donor.findById(req.userId);
    
    const requests = await BloodRequest.find({
      bloodGroup: donor.bloodGroup,
      status: { $in: ['Open', 'In Progress'] },
      'location.city': donor.address.city
    })
    .populate('requestedBy', 'hospitalName bloodBankName address phone')
    .sort({ priorityScore: -1, requestedAt: -1 });
    
    res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/donors/geocode
// @desc    Geocode donor address (add lat/lng coordinates)
// @access  Private (Admin or self)
router.post('/geocode/:donorId?', auth, async (req, res) => {
  try {
    const targetDonorId = req.params.donorId || req.userId;
    
    // Only admin can geocode other donors
    if (req.params.donorId && req.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    const donor = await Donor.findById(targetDonorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor not found' });
    }
    
    const address = `${donor.address.city}, ${donor.address.state}, India`;
    
    // Call Nominatim API
    const fetch = require('node-fetch');
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`, {
      headers: { 'User-Agent': 'BloodPortal/1.0' }
    });
    
    const data = await response.json();
    
    if (data && data.length > 0) {
      donor.address.latitude = parseFloat(data[0].lat);
      donor.address.longitude = parseFloat(data[0].lon);
      await donor.save();
      
      res.json({ 
        success: true, 
        message: 'Coordinates added successfully',
        coordinates: { lat: donor.address.latitude, lng: donor.address.longitude }
      });
    } else {
      res.status(404).json({ success: false, message: 'Could not geocode address' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/donors/statistics
// @desc    Get donor statistics
// @access  Private (Donor)
router.get('/statistics', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await Donor.findById(req.userId);
    
    const stats = {
      totalDonations: donor.totalDonations,
      lastDonation: donor.lastDonationDate,
      bloodGroup: donor.bloodGroup,
      isAvailable: donor.isAvailable,
      memberSince: donor.createdAt,
      livesImpacted: donor.totalDonations * 3 // Approximate
    };
    
    res.json({ success: true, statistics: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/donors/donation-camps
// @desc    Get donation camps in donor's city
// @access  Private (Donor)
router.get('/donation-camps', auth, authorize('donor'), async (req, res) => {
  try {
    const donor = await Donor.findById(req.userId);
    const BloodBank = require('../models/BloodBank');
    
    // Get all blood banks in donor's city
    const bloodBanks = await BloodBank.find({
      'address.city': donor.address.city
    }).select('bloodBankName address donationCamps');
    
    // Extract all camps from all blood banks
    const allCamps = [];
    bloodBanks.forEach(bb => {
      bb.donationCamps.forEach(camp => {
        allCamps.push({
          ...camp.toObject(),
          bloodBankName: bb.bloodBankName,
          bloodBankId: bb._id,
          bloodBankAddress: bb.address
        });
      });
    });
    
    // Filter upcoming and ongoing camps
    const upcomingCamps = allCamps.filter(camp => 
      (camp.status === 'Planned' || camp.status === 'Ongoing') && 
      new Date(camp.startDate) > new Date(Date.now() - 24 * 60 * 60 * 1000) // Include today's camps
    ).sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
    
    res.json({ success: true, count: upcomingCamps.length, camps: upcomingCamps });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/donors/register-camp
// @desc    Register donor for a donation camp
// @access  Private (Donor)
router.post('/register-camp', auth, authorize('donor'), async (req, res) => {
  try {
    const { bloodBankId, campId } = req.body;
    const BloodBank = require('../models/BloodBank');
    
    if (!bloodBankId || !campId) {
      return res.status(400).json({ success: false, message: 'Blood bank ID and camp ID are required' });
    }
    
    const donor = await Donor.findById(req.userId);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor not found' });
    }
    
    const bloodBank = await BloodBank.findById(bloodBankId);
    if (!bloodBank) {
      return res.status(404).json({ success: false, message: 'Blood bank not found' });
    }
    
    const camp = bloodBank.donationCamps.id(campId);
    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }
    
    // Check if camp is full
    if (camp.actualDonors >= camp.expectedDonors) {
      return res.status(400).json({ success: false, message: 'Camp is full. No more registrations accepted.' });
    }
    
    // Check if donor already registered
    const alreadyRegistered = camp.donors.some(d => d.donor.toString() === req.userId);
    if (alreadyRegistered) {
      return res.status(400).json({ success: false, message: 'You are already registered for this camp' });
    }
    
    // Check if camp date has passed
    if (new Date(camp.endDate) < new Date()) {
      return res.status(400).json({ success: false, message: 'This camp has already ended' });
    }
    
    // Add donor to camp
    camp.donors.push({
      donor: donor._id,
      bloodGroup: donor.bloodGroup,
      unitsCollected: 0, // Will be updated when they actually donate
      donationTime: null
    });
    
    // Update actual donors count (registered count)
    camp.actualDonors = camp.donors.length;
    
    // Update gender count
    if (donor.gender === 'Male') {
      camp.maleCount = (camp.maleCount || 0) + 1;
    } else if (donor.gender === 'Female') {
      camp.femaleCount = (camp.femaleCount || 0) + 1;
    }
    
    await bloodBank.save();
    
    // Emit real-time update
    const io = req.app.get('io');
    io.emit('camp-registration', {
      campId: camp._id,
      campName: camp.campName,
      donorName: donor.fullName,
      bloodBankId: bloodBank._id
    });
    
    res.json({ 
      success: true, 
      message: `Successfully registered for ${camp.campName}. See you on ${new Date(camp.startDate).toLocaleDateString()}!`,
      camp: camp.toObject()
    });
  } catch (error) {
    console.error('Camp registration error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
