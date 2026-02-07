const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const adminSchema = new mongoose.Schema({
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
    default: 'admin'
  },
  
  // Admin Information
  fullName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['Super Admin', 'Admin', 'Moderator'],
    default: 'Admin'
  },
  
  // Contact Information
  phone: {
    type: String,
    required: true
  },
  
  // Permissions
  permissions: {
    manageDonors: { type: Boolean, default: true },
    manageHospitals: { type: Boolean, default: true },
    manageBloodBanks: { type: Boolean, default: true },
    manageRequests: { type: Boolean, default: true },
    viewReports: { type: Boolean, default: true },
    verifyAccounts: { type: Boolean, default: true },
    sendNotifications: { type: Boolean, default: true },
    manageAdmins: { type: Boolean, default: false }
  },
  
  // Activity Log
  activityLog: [{
    action: String,
    description: String,
    targetUser: String,
    targetUserType: String,
    timestamp: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Account Status
  isActive: {
    type: Boolean,
    default: true
  },
  lastLogin: Date,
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
adminSchema.pre('save', async function(next) {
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
adminSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

// Update timestamp on save
adminSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

module.exports = mongoose.model('Admin', adminSchema);
