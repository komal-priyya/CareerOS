const express = require('express');
const mongoose = require('mongoose');
const auth = require('../middlewares/authMiddleware');
const Video = require('../models/PracticeVideo');
const Session = require('../models/PracticeSession');
const { buildQuestions } = require('../services/interviewQuestions');

const router = express.Router();
router.use(auth);
const validUrl = (value, hosts) => {
  try { const url = new URL(value); return url.protocol === 'https:' && hosts.some((host) => url.hostname === host || url.hostname.endsWith(`.${host}`)); }
  catch { return false; }
};

router.get('/videos', async (req, res) => {
  try { res.json({ videos: await Video.find({ user: req.user._id }).sort({ createdAt: -1 }) }); }
  catch { res.status(500).json({ message: 'Unable to load videos' }); }
});
router.post('/videos', async (req, res) => {
  const { title, url, topic = '', notes = '' } = req.body;
  if (!title?.trim() || !validUrl(url, ['youtube.com', 'youtu.be', 'instagram.com'])) return res.status(400).json({ message: 'Enter a title and a valid YouTube or Instagram link' });
  try { res.status(201).json({ video: await Video.create({ user: req.user._id, title, url, topic, notes }) }); }
  catch (error) { res.status(400).json({ message: error.message }); }
});
router.delete('/videos/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid video ID' });
  try {
    const video = await Video.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!video) return res.status(404).json({ message: 'Video not found' });
    res.json({ message: 'Video removed' });
  } catch { res.status(500).json({ message: 'Unable to remove video' }); }
});

router.post('/sessions/start', async (req, res) => {
  const topic = String(req.body.topic || '').trim();
  const source = String(req.body.source || 'both');
  const interviewType = String(req.body.interviewType || 'technical');
  const difficulty = String(req.body.difficulty || 'intermediate');
  const durationMinutes = Number(req.body.durationMinutes || 20);
  const count = Number(req.body.count || 5);
  const { resourceId } = req.body;
  if (['documents', 'gemini-documents'].includes(source) && (typeof resourceId !== 'string' || !mongoose.isValidObjectId(resourceId) || interviewType !== 'technical')) {
    return res.status(400).json({ message: 'Choose an uploaded document for technical practice' });
  }
  if (topic.length < 2 || topic.length > 100 || !['bank', 'documents', 'knowledge', 'internet', 'both', 'general', 'gemini-documents', 'gemini-general', 'gemini-internet', 'gemini-both'].includes(source) || !['technical', 'behavioral'].includes(interviewType) || !['beginner', 'intermediate', 'advanced'].includes(difficulty) || (['bank', 'gemini-general'].includes(source) && interviewType !== 'technical') || !Number.isInteger(durationMinutes) || durationMinutes < 5 || durationMinutes > 60 || !Number.isInteger(count) || count < 1 || count > 100) return res.status(400).json({ message: 'Choose between 1 and 100 questions per session' });
  try {
    const existing = await Session.findOne({ user: req.user._id, status: { $in: ['in_progress', 'paused'] } });
    if (existing) return res.status(409).json({ message: 'Finish or resume your current session first', session: existing });
    const { questions, internetUnavailable, fewerThanRequested } = await buildQuestions({ userId: req.user._id, topic, source, type: interviewType, difficulty, count, resourceId });
    if (['documents', 'gemini-documents'].includes(source) && !questions.length) {
      return res.status(404).json({ message: 'No usable definitions found in that file. Choose an available document with clear definitions written as complete sentences.' });
    }
    if (!questions.length) return res.status(404).json({ message: source === 'gemini-general' ? 'No trusted reference material exists for that topic yet. Try React, JavaScript, or HTTP.' : source === 'bank' ? 'No bank questions for this topic yet. Try React, JavaScript, or HTTP.' : internetUnavailable ? 'Internet search is unavailable. Add relevant Knowledge Hub material or choose General practice.' : 'No matching source passages found. Add relevant Knowledge Hub material, try another topic, or choose General practice.' });
    const session = await Session.create({ user: req.user._id, topic, source, interviewType, difficulty, durationMinutes, status: 'in_progress', resumedAt: new Date(), currentIndex: 0, answers: questions });
    res.status(201).json({ session, internetUnavailable, fewerThanRequested });
  } catch { res.status(500).json({ message: 'Unable to start practice session' }); }
});

router.get('/sessions', async (req, res) => {
  try {
    const [sessions, total] = await Promise.all([
      Session.find({ user: req.user._id }).sort({ createdAt: -1 }).limit(20),
      Session.countDocuments({ user: req.user._id, status: 'completed' }),
    ]);
    res.json({ sessions, total });
  }
  catch { res.status(500).json({ message: 'Unable to load practice history' }); }
});
router.get('/sessions/current', async (req, res) => {
  try { res.json({ session: await Session.findOne({ user: req.user._id, status: { $in: ['in_progress', 'paused'] } }).sort({ createdAt: -1 }) }); }
  catch { res.status(500).json({ message: 'Unable to load current session' }); }
});
router.patch('/sessions/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid session ID' });
  const index = Number(req.body.index);
  const currentIndex = Number(req.body.currentIndex);
  const answer = String(req.body.answer || '');
  if (!Number.isInteger(index) || index < 0 || !Number.isInteger(currentIndex) || currentIndex < 0 || answer.length > 10000) return res.status(400).json({ message: 'Invalid answer' });
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.user._id, status: 'in_progress' });
    if (!session) return res.status(404).json({ message: 'Active session not found' });
    if (index >= session.answers.length || currentIndex >= session.answers.length) return res.status(400).json({ message: 'Invalid question number' });
    session.answers[index].answer = answer;
    session.currentIndex = currentIndex;
    await session.save();
    res.json({ session });
  } catch { res.status(500).json({ message: 'Unable to save answer' }); }
});
router.post('/sessions/:id/pause', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid session ID' });
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.user._id, status: 'in_progress' });
    if (!session) return res.status(404).json({ message: 'Active session not found' });
    session.elapsedSeconds += Math.max(0, Math.floor((Date.now() - new Date(session.resumedAt || session.createdAt).getTime()) / 1000));
    session.status = 'paused'; session.resumedAt = null;
    await session.save(); res.json({ session });
  } catch { res.status(500).json({ message: 'Unable to pause session' }); }
});
router.post('/sessions/:id/resume', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid session ID' });
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.user._id, status: 'paused' });
    if (!session) return res.status(404).json({ message: 'Paused session not found' });
    session.status = 'in_progress'; session.resumedAt = new Date();
    await session.save(); res.json({ session });
  } catch { res.status(500).json({ message: 'Unable to resume session' }); }
});
router.post('/sessions/:id/complete', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid session ID' });
  try {
    const session = await Session.findOne({ _id: req.params.id, user: req.user._id, status: 'in_progress' });
    if (!session) return res.status(404).json({ message: 'Active session not found' });
    session.status = 'completed'; session.completedAt = new Date();
    await session.save(); res.json({ session });
  } catch { res.status(500).json({ message: 'Unable to complete session' }); }
});
router.post('/sessions', async (req, res) => {
  const { topic, source, answers } = req.body;
  if (!topic?.trim() || !['knowledge', 'internet', 'both'].includes(source) || !Array.isArray(answers) || !answers.length || answers.length > 6) return res.status(400).json({ message: 'Invalid practice session' });
  try {
    const safeAnswers = answers.map(({ question, answer, sourceType, sourceTitle, sourceUrl, resourceId }) => ({ question: String(question).slice(0, 500), answer: String(answer || '').slice(0, 10000), sourceType, sourceTitle: String(sourceTitle).slice(0, 160), sourceUrl: validUrl(sourceUrl, ['wikipedia.org']) ? sourceUrl : '', resourceId: mongoose.isValidObjectId(resourceId) ? resourceId : undefined }));
    res.status(201).json({ session: await Session.create({ user: req.user._id, topic, source, status: 'completed', completedAt: new Date(), answers: safeAnswers }) });
  } catch (error) { res.status(400).json({ message: error.message }); }
});
module.exports = router;
