const mongoose = require('mongoose');

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  title: { type: String, required: true, trim: true, maxlength: 160 },
  topic: { type: String, required: true, trim: true, maxlength: 100 },
  type: { type: String, enum: ['note', 'link', 'file'], required: true },
  content: { type: String, default: '', maxlength: 20000 },
  pages: { type: [{ page: Number, text: String }], default: [] },
  url: { type: String, default: '' },
  fileName: { type: String, default: '' },
  fileMime: { type: String, default: '' },
  fileSize: { type: Number, default: 0 },
  fileData: { type: Buffer, select: false },
}, { timestamps: true });

module.exports = mongoose.model('KnowledgeResource', schema);
