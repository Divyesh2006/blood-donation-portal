const express = require('express');
const router = express.Router();
const Hospital = require('../models/Hospital');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const BloodBank = require('../models/BloodBank');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/hospitals/profile
// @desc    Get hospital profile
// @access  Private (Hospital)
router.get('/profile', auth, authorize('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.userId)
      .select('-password')
      .populate('bloodBankId', 'bloodBankName address phone')
      .populate('partnerBloodBanks.bloodBank', 'bloodBankName address phone');
    
    res.json({ success: true, hospital });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/hospitals/profile
// @desc    Update hospital profile
// @access  Private (Hospital)
router.put('/profile', auth, authorize('hospital'), async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password;
    delete updates.email;
    
    const hospital = await Hospital.findByIdAndUpdate(
      req.userId,
      { ...updates, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).select('-password');
    
    // Emit real-time update
    req.app.get('io').emit('hospital-updated', { hospitalId: hospital._id, hospital });
    
    res.json({ success: true, message: 'Profile updated successfully', hospital });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/hospitals/blood-request
// @desc    Create a new blood request
// @access  Private (Hospital)
router.post('/blood-request', auth, authorize('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.userId);
    
    // Clean up patient details - remove empty gender
    const patientDetails = req.body.patientDetails || {};
    if (patientDetails.gender === '') {
      delete patientDetails.gender;
    }
    
    const requestData = {
      ...req.body,
      patientDetails,
      requestedBy: req.userId,
      requesterType: 'Hospital',
      location: {
        city: hospital.address.city,
        state: hospital.address.state,
        pincode: hospital.address.pincode
      }
    };
    
    const bloodRequest = new BloodRequest(requestData);
    bloodRequest.calculatePriorityScore();
    await bloodRequest.save();
    
    // Find matching donors
    const matchingDonors = await Donor.find({
      bloodGroup: bloodRequest.bloodGroup,
      isAvailable: true,
      'address.city': hospital.address.city
    }).select('_id fullName phone bloodGroup');
    
    bloodRequest.matchedDonors = matchingDonors.map(donor => ({
      donor: donor._id,
      matchScore: 100,
      notified: false
    }));
    await bloodRequest.save();
    
    // Update hospital's current requirements
    hospital.currentRequirements.push({
      bloodGroup: bloodRequest.bloodGroup,
      unitsNeeded: bloodRequest.unitsRequired,
      urgency: bloodRequest.urgency,
      requiredBy: bloodRequest.requiredBy,
      purpose: bloodRequest.purpose,
      patientDetails: bloodRequest.patientDetails,
      status: 'Open'
    });
    hospital.totalRequestsMade += 1;
    await hospital.save();
    
    // Emit real-time notifications
    const io = req.app.get('io');
    io.emit('new-blood-request', {
      request: bloodRequest,
      hospital: {
        name: hospital.hospitalName,
        address: hospital.address,
        phone: hospital.phone
      }
    });
    
    // Notify matched donors
    io.to('donor').emit('matching-request-found', {
      requestId: bloodRequest._id,
      bloodGroup: bloodRequest.bloodGroup,
      urgency: bloodRequest.urgency,
      hospital: hospital.hospitalName,
      matchedDonorsCount: matchingDonors.length
    });
    
    res.status(201).json({ 
      success: true, 
      message: 'Blood request created successfully',
      request: bloodRequest,
      matchedDonors: matchingDonors.length
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/hospitals/blood-requests
// @desc    Get all blood requests for the hospital
// @access  Private (Hospital)
router.get('/blood-requests', auth, authorize('hospital'), async (req, res) => {
  try {
    const { status } = req.query;
    
    let filter = { requestedBy: req.userId, requesterType: 'Hospital' };
    if (status) filter.status = status;
    
    const requests = await BloodRequest.find(filter)
      .populate('responses.respondent', 'fullName bloodBankName phone')
      .populate('fulfillmentDetails.donor', 'fullName phone bloodGroup')
      .populate('fulfillmentDetails.bloodBank', 'bloodBankName phone')
      .sort({ requestedAt: -1 });
    
    res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/hospitals/blood-request/:id
// @desc    Update blood request status
// @access  Private (Hospital)
router.put('/blood-request/:id', auth, authorize('hospital'), async (req, res) => {
  try {
    const { status, cancellationReason } = req.body;
    
    const bloodRequest = await BloodRequest.findOne({
      _id: req.params.id,
      requestedBy: req.userId
    });
    
    if (!bloodRequest) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    bloodRequest.status = status;
    if (status === 'Cancelled') {
      bloodRequest.cancellationReason = cancellationReason;
      bloodRequest.cancelledAt = Date.now();
      bloodRequest.cancelledBy = req.userId;
      bloodRequest.cancelledByType = 'Hospital';
    }
    
    if (status === 'Fulfilled') {
      bloodRequest.fulfilledAt = Date.now();
    }
    
    await bloodRequest.save();
    
    // Emit real-time update
    req.app.get('io').emit('blood-request-updated', {
      requestId: bloodRequest._id,
      status: bloodRequest.status
    });
    
    res.json({ success: true, message: 'Request updated successfully', request: bloodRequest });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/hospitals/available-donors
// @desc    Get available donors
// @access  Private (Hospital)
router.get('/available-donors', auth, authorize('hospital'), async (req, res) => {
  try {
    const { bloodGroup } = req.query;
    const hospital = await Hospital.findById(req.userId);
    
    // Basic filter - only require availability
    let filter = { 
      isAvailable: true
    };
    
    // Add blood group filter if specified
    if (bloodGroup && bloodGroup !== '') {
      filter.bloodGroup = bloodGroup;
    }
    
    // Prioritize same city, but show all available donors
    const sameCityDonors = await Donor.find({
      ...filter,
      'address.city': hospital.address.city
    })
      .select('fullName bloodGroup phone contactInfo address donationHistory lastDonationDate isAvailable totalDonations')
      .sort({ totalDonations: -1 });
    
    const otherDonors = await Donor.find({
      ...filter,
      'address.city': { $ne: hospital.address.city }
    })
      .select('fullName bloodGroup phone contactInfo address donationHistory lastDonationDate isAvailable totalDonations')
      .sort({ totalDonations: -1 })
      .limit(50); // Limit other city donors to prevent overload
    
    // Combine with same city donors first
    const donors = [...sameCityDonors, ...otherDonors];
    
    res.json({ success: true, count: donors.length, donors });
  } catch (error) {
    console.error('Error fetching available donors:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/hospitals/blood-banks
// @desc    Get nearby blood banks
// @access  Private (Hospital)
router.get('/blood-banks', auth, authorize('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.userId);
    
    const bloodBanks = await BloodBank.find({
      'address.city': hospital.address.city,
      isActive: true
    })
    .select('bloodBankName address phone emergencyPhone bloodInventory is24x7 operatingHours')
    .sort({ bloodBankName: 1 });
    
    res.json({ success: true, count: bloodBanks.length, bloodBanks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/hospitals/statistics
// @desc    Get hospital statistics
// @access  Private (Hospital)
router.get('/statistics', auth, authorize('hospital'), async (req, res) => {
  try {
    const hospital = await Hospital.findById(req.userId);
    
    const openRequests = await BloodRequest.countDocuments({
      requestedBy: req.userId,
      status: 'Open'
    });
    
    const fulfilledRequests = await BloodRequest.countDocuments({
      requestedBy: req.userId,
      status: 'Fulfilled'
    });
    
    const stats = {
      totalRequests: hospital.totalRequestsMade,
      openRequests,
      fulfilledRequests,
      totalUnitsReceived: hospital.totalUnitsReceived,
      currentRequirements: hospital.currentRequirements.filter(r => r.status === 'Open').length,
      partnerBloodBanks: hospital.partnerBloodBanks.filter(p => p.isActive).length
    };
    
    res.json({ success: true, statistics: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/hospitals/geocode
// @desc    Geocode hospital address (add lat/lng coordinates)
// @access  Private (Admin or self)
router.post('/geocode/:hospitalId?', auth, async (req, res) => {
  try {
    const targetHospitalId = req.params.hospitalId || req.userId;
    
    // Only admin can geocode other hospitals
    if (req.params.hospitalId && req.userType !== 'admin') {
      return res.status(403).json({ success: false, message: 'Not authorized' });
    }
    
    const hospital = await Hospital.findById(targetHospitalId);
    if (!hospital) {
      return res.status(404).json({ success: false, message: 'Hospital not found' });
    }
    
    const address = `${hospital.address.city}, ${hospital.address.state}, India`;
    
    // Call Nominatim API
    const fetch = require('node-fetch');
    const response = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(address)}&limit=1`, {
      headers: { 'User-Agent': 'BloodPortal/1.0' }
    });
    
    const data = await response.json();
    
    if (data && data.length > 0) {
      hospital.address.latitude = parseFloat(data[0].lat);
      hospital.address.longitude = parseFloat(data[0].lon);
      await hospital.save();
      
      res.json({ 
        success: true, 
        message: 'Coordinates added successfully',
        coordinates: { lat: hospital.address.latitude, lng: hospital.address.longitude }
      });
    } else {
      res.status(404).json({ success: false, message: 'Could not geocode address' });
    }
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/hospitals/all
// @desc    Get all hospitals
// @access  Private (Admin, BloodBank)
router.get('/all', auth, authorize('admin', 'bloodbank'), async (req, res) => {
  try {
    const hospitals = await Hospital.find({ isActive: true })
      .select('-password')
      .sort({ hospitalName: 1 });
    
    res.json({ success: true, count: hospitals.length, hospitals });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
