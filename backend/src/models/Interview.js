const mongoose = require('mongoose');

const interviewSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  company: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  stage: { type: String, enum: ['screening', 'technical', 'behavioral', 'final', 'other'], default: 'screening' },
  scheduledAt: { type: Date, required: true },
  mode: { type: String, enum: ['video', 'phone', 'in-person'], default: 'video' },
  location: { type: String, trim: true, default: '' },
  status: { type: String, enum: ['upcoming', 'completed', 'cancelled'], default: 'upcoming' },
  preparation: { type: String, default: '' },
  notes: { type: String, default: '' },
  outcome: { type: String, enum: ['pending', 'passed', 'rejected'], default: 'pending' },
}, { timestamps: true });

module.exports = mongoose.model('Interview', interviewSchema);
