const mongoose = require('mongoose');

const assignmentSchema = new mongoose.Schema({
  workerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  clientId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  assignedAt: {
    type: Date,
    default: Date.now
  },
  isActive: {
    type: Boolean,
    default: true
  },
  notes: {
    type: String,
    default: null
  }
}, {
  timestamps: true
});

// Ensure unique worker-client pairs
assignmentSchema.index({ workerId: 1, clientId: 1 }, { unique: true });

// Virtual for assignment status
assignmentSchema.virtual('status').get(function() {
  return this.isActive ? 'active' : 'inactive';
});

// Ensure virtuals are serialized
assignmentSchema.set('toJSON', { virtuals: true });

module.exports = mongoose.model('Assignment', assignmentSchema); 