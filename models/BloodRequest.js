const mongoose = require('mongoose');

const bloodRequestSchema = new mongoose.Schema({
  // Request Information
  requestNumber: {
    type: String,
    unique: true,
    required: true
  },
  
  // Requester Information
  requestedBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'requesterType',
    required: true
  },
  requesterType: {
    type: String,
    enum: ['Hospital', 'BloodBank'],
    required: true
  },
  
  // Blood Requirements
  bloodGroup: {
    type: String,
    enum: ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'],
    required: true
  },
  unitsRequired: {
    type: Number,
    required: true,
    min: 1
  },
  unitsFulfilled: {
    type: Number,
    default: 0
  },
  
  // Urgency
  urgency: {
    type: String,
    enum: ['Critical', 'Urgent', 'Normal'],
    default: 'Normal',
    required: true
  },
  requiredBy: {
    type: Date,
    required: true
  },
  
  // Patient Details (if hospital request)
  patientDetails: {
    name: String,
    age: Number,
    gender: {
      type: String,
      enum: ['Male', 'Female', 'Other', ''],
      default: ''
    },
    condition: String,
    wardNumber: String,
    doctorName: String,
    doctorContact: String
  },
  
  // Purpose
  purpose: {
    type: String,
    enum: ['Surgery', 'Emergency', 'Trauma', 'Cancer Treatment', 'Thalassemia', 'Accident', 'Blood Loss', 'Other'],
    required: true
  },
  additionalNotes: String,
  
  // Status
  status: {
    type: String,
    enum: ['Open', 'In Progress', 'Partially Fulfilled', 'Fulfilled', 'Cancelled', 'Expired'],
    default: 'Open'
  },
  
  // Responses from Blood Banks/Donors
  responses: [{
    respondent: {
      type: mongoose.Schema.Types.ObjectId,
      refPath: 'responses.respondentType'
    },
    respondentType: {
      type: String,
      enum: ['Donor', 'BloodBank']
    },
    unitsOffered: Number,
    message: String,
    status: {
      type: String,
      enum: ['Offered', 'Accepted', 'Rejected', 'Completed'],
      default: 'Offered'
    },
    respondedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Fulfillment Details
  fulfillmentDetails: [{
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor'
    },
    bloodBank: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'BloodBank'
    },
    unitsProvided: Number,
    donationDate: Date,
    remarks: String
  }],
  
  // Matched Donors
  matchedDonors: [{
    donor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donor'
    },
    matchScore: Number,
    distance: Number,
    notified: {
      type: Boolean,
      default: false
    },
    notifiedAt: Date,
    responded: {
      type: Boolean,
      default: false
    }
  }],
  
  // Location for matching
  location: {
    city: String,
    state: String,
    pincode: String,
    coordinates: {
      latitude: Number,
      longitude: Number
    }
  },
  
  // Priority Score (calculated based on urgency, time, etc.)
  priorityScore: {
    type: Number,
    default: 0
  },
  
  // Timestamps
  requestedAt: {
    type: Date,
    default: Date.now
  },
  fulfilledAt: Date,
  cancelledAt: Date,
  expiresAt: Date,
  
  // Cancellation
  cancellationReason: String,
  cancelledBy: {
    type: mongoose.Schema.Types.ObjectId,
    refPath: 'cancelledByType'
  },
  cancelledByType: {
    type: String,
    enum: ['Hospital', 'BloodBank', 'Admin']
  },
  
  createdAt: {
    type: Date,
    default: Date.now
  },
  updatedAt: {
    type: Date,
    default: Date.now
  }
});

// Generate unique request number (before validation)
bloodRequestSchema.pre('validate', async function(next) {
  if (!this.requestNumber) {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    this.requestNumber = `BR${year}${month}${day}${random}`;
  }
  next();
});

// Update timestamp on save
bloodRequestSchema.pre('save', function(next) {
  this.updatedAt = Date.now();
  next();
});

// Calculate priority score
bloodRequestSchema.methods.calculatePriorityScore = function() {
  let score = 0;
  
  // Urgency weight
  if (this.urgency === 'Critical') score += 100;
  else if (this.urgency === 'Urgent') score += 50;
  else score += 10;
  
  // Time-based weight
  const hoursUntilRequired = (this.requiredBy - Date.now()) / (1000 * 60 * 60);
  if (hoursUntilRequired < 6) score += 50;
  else if (hoursUntilRequired < 24) score += 30;
  else if (hoursUntilRequired < 48) score += 10;
  
  this.priorityScore = score;
  return score;
};

module.exports = mongoose.model('BloodRequest', bloodRequestSchema);
