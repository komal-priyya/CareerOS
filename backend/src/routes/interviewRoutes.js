const express = require('express');
const mongoose = require('mongoose');
const Interview = require('../models/Interview');
const auth = require('../middlewares/authMiddleware');

const router = express.Router();
router.use(auth);

const fields = ['company', 'role', 'stage', 'scheduledAt', 'mode', 'location', 'status', 'preparation', 'notes', 'outcome'];
const pickFields = (body) => Object.fromEntries(fields.filter((field) => Object.hasOwn(body, field)).map((field) => [field, body[field]]));

router.get('/', async (req, res) => {
  try {
    const interviews = await Interview.find({ user: req.user._id }).sort({ scheduledAt: 1 });
    res.json({ interviews });
  } catch (error) {
    res.status(500).json({ message: 'Unable to load interviews' });
  }
});

router.post('/', async (req, res) => {
  try {
    const interview = await Interview.create({ ...pickFields(req.body), user: req.user._id });
    res.status(201).json({ interview });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.patch('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid interview ID' });
  try {
    const interview = await Interview.findOneAndUpdate(
      { _id: req.params.id, user: req.user._id },
      pickFields(req.body),
      { new: true, runValidators: true }
    );
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    res.json({ interview });
  } catch (error) {
    res.status(400).json({ message: error.message });
  }
});

router.delete('/:id', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid interview ID' });
  try {
    const interview = await Interview.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!interview) return res.status(404).json({ message: 'Interview not found' });
    res.json({ message: 'Interview deleted' });
  } catch (error) {
    res.status(500).json({ message: 'Unable to delete interview' });
  }
});

module.exports = router;
