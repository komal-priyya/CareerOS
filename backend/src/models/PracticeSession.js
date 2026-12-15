const mongoose = require('mongoose');

const answerSchema = new mongoose.Schema({
  question: { type: String, required: true },
  questionId: { type: String, default: '' },
  answer: { type: String, default: '' },
  reviewPoints: { type: [String], default: [] },
  sourceType: { type: String, enum: ['bank', 'knowledge', 'internet', 'general', 'gemini'], required: true },
  sourceTitle: { type: String, required: true },
  sourceUrl: { type: String, default: '' },
  excerpt: { type: String, default: '' },
  resourceId: { type: mongoose.Schema.Types.ObjectId, ref: 'KnowledgeResource' },
}, { _id: false });

const schema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  topic: { type: String, required: true, trim: true, maxlength: 100 },
  source: { type: String, enum: ['bank', 'documents', 'knowledge', 'internet', 'both', 'general', 'gemini-documents', 'gemini-general', 'gemini-internet', 'gemini-both'], required: true },
  interviewType: { type: String, enum: ['technical', 'behavioral'], default: 'technical' },
  difficulty: { type: String, enum: ['beginner', 'intermediate', 'advanced'], default: 'intermediate' },
  durationMinutes: { type: Number, min: 5, max: 60, default: 20 },
  status: { type: String, enum: ['in_progress', 'paused', 'completed'], default: 'completed' },
  currentIndex: { type: Number, min: 0, default: 0 },
  elapsedSeconds: { type: Number, min: 0, default: 0 },
  resumedAt: { type: Date, default: null },
  answers: { type: [answerSchema], default: [] },
  completedAt: { type: Date, default: null },
}, { timestamps: true });

module.exports = mongoose.model('PracticeSession', schema);
