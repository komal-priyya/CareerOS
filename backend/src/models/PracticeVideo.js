const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  url: { type: String, required: true },
  topic: { type: String, default: '', trim: true, maxlength: 100 },
  notes: { type: String, default: '', maxlength: 2000 },
}, { timestamps: true });

module.exports = mongoose.model('PracticeVideo', schema);
