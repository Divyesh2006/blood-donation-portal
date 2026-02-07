const express = require('express');
const router = express.Router();
const BloodBank = require('../models/BloodBank');
const BloodRequest = require('../models/BloodRequest');
const Donor = require('../models/Donor');
const Hospital = require('../models/Hospital');
const { auth, authorize } = require('../middleware/auth');

// @route   GET /api/bloodbanks/profile
// @desc    Get blood bank profile
// @access  Private (BloodBank)
router.get('/profile', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.userId)
      .select('-password')
      .populate('registeredDonors.donor', 'fullName bloodGroup phone')
      .populate('partnerHospitals.hospital', 'hospitalName address phone');
    
    if (!bloodBank) {
      return res.status(404).json({ success: false, message: 'Blood bank not found' });
    }
    
    res.json({ success: true, bloodBank });
  } catch (error) {
    console.error('Blood Bank Profile Error:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/bloodbanks/profile
// @desc    Update blood bank profile
// @access  Private (BloodBank)
router.put('/profile', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const updates = req.body;
    delete updates.password;
    delete updates.email;
    
    const bloodBank = await BloodBank.findByIdAndUpdate(
      req.userId,
      { ...updates, updatedAt: Date.now() },
      { new: true, runValidators: true }
    ).select('-password');
    
    // Emit real-time update
    req.app.get('io').emit('bloodbank-updated', { bloodBankId: bloodBank._id, bloodBank });
    
    res.json({ success: true, message: 'Profile updated successfully', bloodBank });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/inventory
// @desc    Get blood inventory
// @access  Private (BloodBank)
router.get('/inventory', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.userId).select('bloodInventory');
    
    res.json({ success: true, inventory: bloodBank.bloodInventory });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   PUT /api/bloodbanks/inventory
// @desc    Update blood inventory
// @access  Private (BloodBank)
router.put('/inventory', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const { bloodGroup, unitsAvailable, minimumThreshold, expiringUnits } = req.body;
    
    const bloodBank = await BloodBank.findById(req.userId);
    
    // Find existing inventory for blood group
    const inventoryIndex = bloodBank.bloodInventory.findIndex(
      inv => inv.bloodGroup === bloodGroup
    );
    
    if (inventoryIndex > -1) {
      // Update existing
      bloodBank.bloodInventory[inventoryIndex].unitsAvailable = unitsAvailable;
      if (minimumThreshold !== undefined) {
        bloodBank.bloodInventory[inventoryIndex].minimumThreshold = minimumThreshold;
      }
      if (expiringUnits) {
        bloodBank.bloodInventory[inventoryIndex].expiringUnits = expiringUnits;
      }
      bloodBank.bloodInventory[inventoryIndex].lastUpdated = Date.now();
    } else {
      // Add new
      bloodBank.bloodInventory.push({
        bloodGroup,
        unitsAvailable,
        minimumThreshold: minimumThreshold || 10,
        expiringUnits: expiringUnits || [],
        lastUpdated: Date.now()
      });
    }
    
    await bloodBank.save();
    
    // Check for low inventory and emit alert
    const updatedInventory = bloodBank.bloodInventory.find(inv => inv.bloodGroup === bloodGroup);
    if (updatedInventory.unitsAvailable < updatedInventory.minimumThreshold) {
      req.app.get('io').emit('low-inventory-alert', {
        bloodBankId: bloodBank._id,
        bloodBankName: bloodBank.bloodBankName,
        bloodGroup,
        unitsAvailable,
        minimumThreshold: updatedInventory.minimumThreshold
      });
    }
    
    // Emit real-time inventory update
    req.app.get('io').emit('inventory-updated', {
      bloodBankId: bloodBank._id,
      bloodGroup,
      unitsAvailable
    });
    
    res.json({ 
      success: true, 
      message: 'Inventory updated successfully', 
      inventory: bloodBank.bloodInventory 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/requests
// @desc    Get blood requests
// @access  Private (BloodBank)
router.get('/requests', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const { status } = req.query;
    const bloodBank = await BloodBank.findById(req.userId);
    
    // Find requests in same city
    let filter = {
      'location.city': bloodBank.address.city,
      status: { $in: ['Open', 'In Progress'] }
    };
    
    if (status) filter.status = status;
    
    const requests = await BloodRequest.find(filter)
      .populate('requestedBy', 'hospitalName address phone emergencyPhone')
      .sort({ priorityScore: -1, requestedAt: -1 });
    
    res.json({ success: true, count: requests.length, requests });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bloodbanks/respond-request
// @desc    Respond to a blood request
// @access  Private (BloodBank)
router.post('/respond-request', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const { requestId, unitsOffered, message, status } = req.body;
    
    const bloodRequest = await BloodRequest.findById(requestId);
    if (!bloodRequest) {
      return res.status(404).json({ success: false, message: 'Request not found' });
    }
    
    // Add response
    bloodRequest.responses.push({
      respondent: req.userId,
      respondentType: 'BloodBank',
      unitsOffered,
      message,
      status: status || 'Offered',
      respondedAt: Date.now()
    });
    
    if (status === 'Accepted') {
      bloodRequest.status = 'In Progress';
    }
    
    await bloodRequest.save();
    
    // Emit real-time notification
    req.app.get('io').emit('request-response-received', {
      requestId: bloodRequest._id,
      respondent: req.userId,
      unitsOffered
    });
    
    res.json({ 
      success: true, 
      message: 'Response sent successfully',
      request: bloodRequest 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/donors
// @desc    Get registered donors
// @access  Private (BloodBank)
router.get('/donors', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.userId)
      .populate({
        path: 'registeredDonors.donor',
        select: 'fullName bloodGroup phone address isAvailable lastDonationDate totalDonations'
      });
    
    res.json({ 
      success: true, 
      count: bloodBank.registeredDonors.length,
      donors: bloodBank.registeredDonors 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bloodbanks/register-donor
// @desc    Register a donor with blood bank
// @access  Private (BloodBank)
router.post('/register-donor', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const { donorId } = req.body;
    
    const donor = await Donor.findById(donorId);
    if (!donor) {
      return res.status(404).json({ success: false, message: 'Donor not found' });
    }
    
    const bloodBank = await BloodBank.findById(req.userId);
    
    // Check if already registered
    const alreadyRegistered = bloodBank.registeredDonors.some(
      rd => rd.donor.toString() === donorId
    );
    
    if (alreadyRegistered) {
      return res.status(400).json({ success: false, message: 'Donor already registered' });
    }
    
    bloodBank.registeredDonors.push({
      donor: donorId,
      registrationDate: Date.now(),
      lastDonation: donor.lastDonationDate,
      totalDonations: 0
    });
    
    await bloodBank.save();
    
    res.json({ 
      success: true, 
      message: 'Donor registered successfully',
      donor 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bloodbanks/donation-camp
// @desc    Create/Update donation camp
// @access  Private (BloodBank)
router.post('/donation-camp', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const campData = req.body;
    
    const bloodBank = await BloodBank.findById(req.userId);
    bloodBank.donationCamps.push(campData);
    await bloodBank.save();
    
    // Emit notification about new camp
    req.app.get('io').emit('new-donation-camp', {
      bloodBankId: bloodBank._id,
      bloodBankName: bloodBank.bloodBankName,
      camp: campData
    });
    
    res.json({ 
      success: true, 
      message: 'Donation camp created successfully',
      camp: campData 
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/donation-camps
// @desc    Get donation camps
// @access  Private (BloodBank, Admin)
router.get('/donation-camps', auth, authorize('bloodbank', 'admin'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.userId).select('donationCamps bloodBankName');
    
    res.json({ 
      success: true, 
      count: bloodBank.donationCamps.length,
      camps: bloodBank.donationCamps,
      bloodBankName: bloodBank.bloodBankName
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/statistics
// @desc    Get blood bank statistics
// @access  Private (BloodBank)
router.get('/statistics', auth, authorize('bloodbank'), async (req, res) => {
  try {
    const bloodBank = await BloodBank.findById(req.userId);
    
    // Calculate total units in inventory
    const totalUnits = bloodBank.bloodInventory.reduce(
      (sum, inv) => sum + inv.unitsAvailable, 0
    );
    
    // Count low inventory items
    const lowInventoryCount = bloodBank.bloodInventory.filter(
      inv => inv.unitsAvailable < inv.minimumThreshold
    ).length;
    
    const stats = {
      totalCollections: bloodBank.totalCollections,
      totalDistributions: bloodBank.totalDistributions,
      currentInventory: totalUnits,
      lowInventoryAlerts: lowInventoryCount,
      registeredDonors: bloodBank.registeredDonors.length,
      partnerHospitals: bloodBank.partnerHospitals.filter(p => p.isActive).length,
      upcomingCamps: bloodBank.donationCamps.filter(c => c.status === 'Planned').length,
      pendingRequests: bloodBank.pendingRequests.filter(r => r.status === 'Pending').length
    };
    
    res.json({ success: true, statistics: stats });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/all
// @desc    Get all blood banks
// @access  Private
router.get('/all', auth, async (req, res) => {
  try {
    const { city, state } = req.query;
    
    let filter = { isActive: true };
    if (city) filter['address.city'] = new RegExp(city, 'i');
    if (state) filter['address.state'] = new RegExp(state, 'i');
    
    const bloodBanks = await BloodBank.find(filter)
      .select('bloodBankName address phone emergencyPhone bloodInventory is24x7 operatingHours bloodBankType')
      .sort({ bloodBankName: 1 });
    
    res.json({ success: true, count: bloodBanks.length, bloodBanks });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   GET /api/bloodbanks/camp/:campId
// @desc    Get detailed camp information
// @access  Private (BloodBank, Admin)
router.get('/camp/:campId', auth, authorize('bloodbank', 'admin'), async (req, res) => {
  try {
    const Donor = require('../models/Donor');
    
    const bloodBank = await BloodBank.findById(req.userId)
      .select('bloodBankName donationCamps');
    
    const camp = bloodBank.donationCamps.id(req.params.campId);
    
    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }
    
    // Manually populate donors
    if (camp.donors && camp.donors.length > 0) {
      const donorIds = camp.donors.map(d => d.donor);
      const donorsData = await Donor.find({ _id: { $in: donorIds } })
        .select('fullName bloodGroup gender phone email');
      
      // Create a map for quick lookup
      const donorMap = {};
      donorsData.forEach(d => {
        donorMap[d._id.toString()] = d;
      });
      
      // Attach donor data to each camp donor entry
      camp.donors = camp.donors.map(cd => {
        const donorData = donorMap[cd.donor.toString()];
        return {
          _id: cd._id,
          donor: donorData || null,
          donationTime: cd.donationTime,
          bloodGroup: cd.bloodGroup,
          unitsCollected: cd.unitsCollected,
          certificateIssued: cd.certificateIssued,
          certificateNumber: cd.certificateNumber,
          certificateIssuedAt: cd.certificateIssuedAt
        };
      });
      
      console.log('Camp found:', camp.campName);
      console.log('Donors in camp:', camp.donors.length);
      console.log('First donor sample:', camp.donors[0]);
    }
    
    res.json({ success: true, camp: camp.toObject(), bloodBankName: bloodBank.bloodBankName });
  } catch (error) {
    console.error('Error getting camp details:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bloodbanks/camp/:campId/certificate
// @desc    Issue certificate to donor for camp donation
// @access  Private (BloodBank, Admin)
router.post('/camp/:campId/certificate', auth, authorize('bloodbank', 'admin'), async (req, res) => {
  try {
    console.log(`\n=== SINGLE CERTIFICATE REQUEST ===`);
    console.log(`User: ${req.userId}`);
    console.log(`UserType: ${req.userType}`);
    console.log(`Camp ID: ${req.params.campId}`);
    console.log(`Donor ID: ${req.body.donorId}`);
    
    const { donorId } = req.body;
    const Donor = require('../models/Donor');
    
    const bloodBank = await BloodBank.findById(req.userId);
    const camp = bloodBank.donationCamps.id(req.params.campId);
    
    if (!camp) {
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }
    
    // Find donor in camp
    const campDonor = camp.donors.find(d => d.donor.toString() === donorId);
    if (!campDonor) {
      return res.status(404).json({ success: false, message: 'Donor not found in this camp' });
    }
    
    // Generate certificate number
    const certNumber = `CERT-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
    
    // Update camp donor record
    campDonor.certificateIssued = true;
    campDonor.certificateNumber = certNumber;
    campDonor.certificateIssuedAt = new Date();
    
    // Add certificate to donor's record
    const donor = await Donor.findById(donorId);
    donor.certificates.push({
      certificateNumber: certNumber,
      certificateType: 'Donation',
      issuedBy: bloodBank._id,
      issuedAt: new Date(),
      campName: camp.campName,
      campLocation: camp.location,
      campDate: camp.startDate,
      bloodGroup: campDonor.bloodGroup,
      unitsCollected: campDonor.unitsCollected,
      message: `Thank you for your generous contribution at ${camp.campName}. Your donation can save up to 3 lives!`
    });
    
    // Add to donation history
    donor.donationHistory.push({
      donationDate: campDonor.donationTime || new Date(),
      location: camp.location,
      bloodBank: bloodBank._id,
      unitsCollected: campDonor.unitsCollected || 1,
      remarks: `Donated at ${camp.campName}`
    });
    
    // Update last donation date and total donations
    donor.lastDonationDate = campDonor.donationTime || new Date();
    donor.totalDonations = (donor.totalDonations || 0) + 1;
    
    await Promise.all([bloodBank.save(), donor.save()]);
    
    // Emit real-time notification to donor
    req.app.get('io').emit('certificate-issued', {
      donorId,
      certificateNumber: certNumber,
      campName: camp.campName
    });
    
    res.json({ 
      success: true, 
      message: 'Certificate issued and sent to donor',
      certificateNumber: certNumber
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
});

// @route   POST /api/bloodbanks/camp/:campId/certificates/bulk
// @desc    Issue certificates to all donors in a camp
// @access  Private (BloodBank, Admin)
router.post('/camp/:campId/certificates/bulk', auth, authorize('bloodbank', 'admin'), async (req, res) => {
  try {
    console.log(`\n=== BULK CERTIFICATE REQUEST RECEIVED ===`);
    console.log(`User: ${req.userId}`);
    console.log(`UserType: ${req.userType}`);
    console.log(`Camp ID: ${req.params.campId}`);
    
    const Donor = require('../models/Donor');
    
    const bloodBank = await BloodBank.findById(req.userId);
    
    if (!bloodBank) {
      console.error('Blood bank not found for user:', req.userId);
      return res.status(404).json({ success: false, message: 'Blood bank not found' });
    }
    
    const camp = bloodBank.donationCamps.id(req.params.campId);
    
    if (!camp) {
      console.error('Camp not found:', req.params.campId);
      return res.status(404).json({ success: false, message: 'Camp not found' });
    }
    
    console.log(`\n=== BULK CERTIFICATE ISSUANCE ===`);
    console.log(`Camp: ${camp.campName}`);
    console.log(`Total donors in camp: ${camp.donors.length}`);
    
    let issued = 0;
    let alreadyIssued = 0;
    let errors = 0;
    const io = req.app.get('io');
    
    for (const campDonor of camp.donors) {
      try {
        if (!campDonor.certificateIssued) {
          console.log(`Issuing certificate to donor: ${campDonor.donor}`);
          
          // Generate certificate number
          const certNumber = `CERT-${Date.now()}-${Math.floor(Math.random() * 10000)}`;
          
          // Update camp donor record
          campDonor.certificateIssued = true;
          campDonor.certificateNumber = certNumber;
          campDonor.certificateIssuedAt = new Date();
          
          // Add certificate to donor's record
          const donor = await Donor.findById(campDonor.donor);
          if (donor) {
            donor.certificates.push({
              certificateNumber: certNumber,
              certificateType: 'Donation',
              issuedBy: bloodBank._id,
              issuedAt: new Date(),
              campName: camp.campName,
              campLocation: camp.location,
              campDate: camp.startDate,
              bloodGroup: campDonor.bloodGroup,
              unitsCollected: campDonor.unitsCollected,
              message: `Thank you for your generous contribution at ${camp.campName}. Your donation can save up to 3 lives!`
            });
            
            // Add to donation history
            donor.donationHistory.push({
              donationDate: campDonor.donationTime || new Date(),
              location: camp.location,
              bloodBank: bloodBank._id,
              unitsCollected: campDonor.unitsCollected || 1,
              remarks: `Donated at ${camp.campName}`
            });
            
            // Update last donation date and total donations
            donor.lastDonationDate = campDonor.donationTime || new Date();
            donor.totalDonations = (donor.totalDonations || 0) + 1;
            
            await donor.save();
            console.log(`✅ Issued certificate ${certNumber} to ${donor.fullName}`);
            
            // Emit notification
            io.emit('certificate-issued', {
              donorId: donor._id,
              certificateNumber: certNumber,
              campName: camp.campName
            });
            
            issued++;
          } else {
            console.log(`⚠️  Donor not found: ${campDonor.donor}`);
            errors++;
          }
        } else {
          console.log(`Already issued: ${campDonor.certificateNumber}`);
          alreadyIssued++;
        }
      } catch (donorError) {
        console.error(`Error processing donor ${campDonor.donor}:`, donorError);
        errors++;
      }
    }
    
    await bloodBank.save();
    
    console.log(`\n=== SUMMARY ===`);
    console.log(`Issued: ${issued}`);
    console.log(`Already issued: ${alreadyIssued}`);
    console.log(`Errors: ${errors}`);
    console.log(`================\n`);
    
    res.json({ 
      success: true, 
      message: `Issued ${issued} certificates successfully${alreadyIssued > 0 ? ` (${alreadyIssued} already had certificates)` : ''}`,
      issued,
      alreadyIssued,
      errors
    });
  } catch (error) {
    console.error('Error in bulk certificate issuance:', error);
    res.status(500).json({ success: false, message: error.message });
  }
});

module.exports = router;
