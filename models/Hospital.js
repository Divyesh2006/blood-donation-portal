const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const hospitalSchema = new mongoose.Schema({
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
    default: 'hospital'
  },
  
  // Hospital Information
  hospitalName: {
    type: String,
    required: true,
    trim: true
  },
  registrationNumber: {
    type: String,
    required: true,
    unique: true
  },
  hospitalType: {
    type: String,
    enum: ['Government', 'Private', 'Trust', 'Corporate'],
    required: true
  },
  
  // Contact Information
  phone: {
    type: String,
    required: true
  },
  emergencyPhone: String,
  faxNumber: String,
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
    landmark: String,
    latitude: Number,
    longitude: Number
  },
  
  // Hospital Details
  totalBeds: Number,
  icuBeds: Number,
  emergencyBeds: Number,
  hasBloodBank: {
    type: Boolean,
    default: false
  },
  bloodBankId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank'
  },
  
  // Department Information
  departments: [{
    name: String,
    headOfDepartment: String,
    contact: String
  }],
  
  // Blood Requirements
  currentRequirements: [{
    bloodGroup: {
      type: String,
      enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-']
    },
    unitsNeeded: Number,
    urgency: {
      type: String,
      enum: ['Critical', 'Urgent', 'Normal'],
      default: 'Normal'
    },
    requiredBy: Date,
    purpose: String,
    patientDetails: {
      name: String,
      age: Number,
      gender: String,
      condition: String
    },
    status: {
      type: String,
      enum: ['Open', 'Partially Fulfilled', 'Fulfilled', 'Cancelled'],
      default: 'Open'
    },
    requestedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Blood Request History
  requestHistory: [{
    bloodGroup: String,
    unitsRequested: Number,
    unitsFulfilled: Number,
    requestDate: Date,
    fulfilledDate: Date,
    bloodBank: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    status: String,
    remarks: String
  }],
  
  // Blood Bank Partnerships
  partnerBloodBanks: [{
    bloodBank: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    partnershipDate: Date,
    isActive: {
      type: Boolean,
      default: true
    }
  }],
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    documentType: String,
    documentNumber: String,
    documentUrl: String,
    verifiedAt: Date,
    verifiedBy: String
  }],
  
  // Hospital Admin/Contact Person
  contactPerson: {
    name: String,
    designation: String,
    phone: String,
    email: String
  },
  
  // Statistics
  totalRequestsMade: {
    type: Number,
    default: 0
  },
  totalUnitsReceived: {
    type: Number,
    default: 0
  },
  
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
hospitalSchema.pre('save', async function(next) {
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
hospitalSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
hospitalSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Hospital', hospitalSchema);
