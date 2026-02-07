const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const donorSchema = new mongoose.Schema({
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
    default: 'donor'
  },
  
  // Personal Information
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  dateOfBirth: {
    type: Date,
    required: true
  },
  gender: {
    type: String,
    enum: ['Male', 'Female', 'Other'],
    required: true
  },
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    required: true
  },
  
  // Contact Information
  phone: {
    type: String,
    required: true
  },
  alternatePhone: String,
  address: {
    street: String,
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
    latitude: Number,
    longitude: Number
  },
  
  // Medical Information
  weight: {
    type: Number,
    required: true,
    min: 45 // Minimum weight requirement for donation
  },
  lastDonationDate: Date,
  medicalConditions: [String],
  allergies: [String],
  medications: [String],
  
  // Availability Status
  isAvailable: {
    type: Boolean,
    default: false
  },
  availableForEmergency: {
    type: Boolean,
    default: false
  },
  
  // Donation History
  totalDonations: {
    type: Number,
    default: 0
  },
  donationHistory: [{
    donationDate: Date,
    location: String,
    bloodBank: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    hospital: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Hospital'
    },
    unitsCollected: Number,
    remarks: String
  }],
  
  // Verification
  isVerified: {
    type: Boolean,
    default: false
  },
  verificationDocuments: [{
    documentType: String,
    documentNumber: String,
    documentUrl: String
  }],
  
  // Preferences
  preferredDonationCenters: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'BloodBank'
  }],
  notificationPreferences: {
    email: { type: Boolean, default: true },
    sms: { type: Boolean, default: true },
    push: { type: Boolean, default: true }
  },
  
  // Certificates
  certificates: [{
    certificateNumber: String,
    certificateType: { type: String, default: 'Donation' },
    issuedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    issuedAt: Date,
    campName: String,
    campLocation: String,
    campDate: Date,
    bloodGroup: String,
    unitsCollected: Number,
    message: String
  }],
  
  // Activity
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
donorSchema.pre('save', async function(next) {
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
donorSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
donorSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Donor', donorSchema);
