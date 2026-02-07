const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const bloodBankSchema = new mongoose.Schema({
  // Authentication
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  userType: {
    type: String,
    default: 'bloodbank'
  },
  
  // Blood Bank Information
  bloodBankName: {
    type: String,
    required: true,
    trim: true
  },
  registrationNumber: {
    type: String,
    required: true,
    unique: true
  },
  licenseNumber: {
    type: String,
    required: true,
    unique: true
  },
  bloodBankType: {
    type: String,
    enum: ['Government', 'Private', 'Red Cross', 'Hospital-based', 'Mobile'],
    required: true
  },
  
  // Contact Information
  phone: {
    type: String,
    required: true
  },
  emergencyPhone: String,
  website: String,
  
  // Address
  address: {
    street: {
      type: String,
      required: true
    },
    city: {
      type: String,
      required: true
    },
    state: {
      type: String,
      required: true
    },
    pincode: {
      type: String,
      required: true
    },
    country: {
      type: String,
      default: 'India'
    },
    landmark: String
  },
  
  // Operating Hours
  operatingHours: {
    monday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    tuesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    wednesday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    thursday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    friday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    saturday: { open: String, close: String, isOpen: { type: Boolean, default: true } },
    sunday: { open: String, close: String, isOpen: { type: Boolean, default: false } }
  },
  is24x7: {
    type: Boolean,
    default: false
  },
  
  // Blood Inventory
  bloodInventory: [{
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
      required: true
    },
    unitsAvailable: {
      type: Number,
      default: 0,
      min: 0
    },
    minimumThreshold: {
      type: Number,
      default: 10
    },
    lastUpdated: {
      type: Date,
      default: Date.now
    },
    expiringUnits: [{
      units: Number,
      expiryDate: Date,
      batchNumber: String
    }]
  }],
  
  // Facilities
  facilities: {
    bloodCollection: { type: Boolean, default: true },
    bloodTesting: { type: Boolean, default: true },
    componentSeparation: { type: Boolean, default: false },
    apheresis: { type: Boolean, default: false },
    storageCapacity: Number,
    refrigerators: Number,
    freezers: Number
  },
  
  // Donor Management
  registeredDonors: [{
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor'
    },
    registrationDate: Date,
    lastDonation: Date,
    totalDonations: Number
  }],
  
  // Request Management
  pendingRequests: [{
    requestId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodRequest'
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital'
    },
    bloodGroup: String,
    unitsRequested: Number,
    urgency: String,
    requestDate: Date,
    status: {
      type: String,
      enum: ['Pending', 'Processing', 'Approved', 'Rejected', 'Fulfilled'],
      default: 'Pending'
    }
  }],
  
  // Donation Camps
  donationCamps: [{
    campName: String,
    location: String,
    organizer: String,
    startDate: Date,
    endDate: Date,
    organizerContact: String,
    expectedDonors: Number,
    actualDonors: Number,
    unitsCollected: Number,
    maleCount: { type: Number, default: 0 },
    femaleCount: { type: Number, default: 0 },
    status: {
      type: String,
      enum: ['Planned', 'Ongoing', 'Completed', 'Cancelled'],
      default: 'Planned'
    },
    donors: [{
      donor: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Donor'
      },
      donationTime: Date,
      bloodGroup: String,
      unitsCollected: { type: Number, default: 1 },
      certificateIssued: { type: Boolean, default: false },
      certificateNumber: String,
      certificateIssuedAt: Date
    }]
  }],
  
  // Hospital Partnerships
  partnerHospitals: [{
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital'
    },
    partnershipDate: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Statistics
  totalCollections: {
    type: Number,
    default: 0
  },
  totalDistributions: {
    type: Number,
    default: 0
  },
  totalDiscarded: {
    type: Number,
    default: 0
  },
  
  // Staff Information
  staff: [{
    name: String,
    role: String,
    qualification: String,
    phone: String,
    email: String
  }],
  
  // Contact Person
  contactPerson: {
    name: String,
    designation: String,
    phone: String,
    email: String
  },
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    documentType: String,
    documentNumber: String,
    documentUrl: String,
    verifiedAt: Date
  }],
  
  // Activity
  isActive: {
    type: Boolean,
    default: true
  },
  lastActive: Date,
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Hash password before saving
bloodBankSchema.pre('save', async function(next) {
  if (!this.isModified('password')) return next();
  
  try {
    const salt = await bcrypt.genSalt(10);
    this.password = await bcrypt.hash(this.password, salt);
    next();
  } catch (error) {
    next(error);
  }
});

// Compare password method
bloodBankSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
bloodBankSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('BloodBank', bloodBankSchema);
