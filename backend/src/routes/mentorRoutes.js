const express = require('express');
const auth = require('../middlewares/authMiddleware');
const { answerFromDocuments } = require('../services/mentorAnswer');

const router = express.Router();
router.use(auth);

router.post('/ask', async (req, res) => {
  const question = String(req.body.question || '').trim();
  if (question.length < 3 || question.length > 1000) return res.status(400).json({ message: 'Enter a question between 3 and 1,000 characters' });
  try {
    res.json(await answerFromDocuments({ userId: req.user._id, question }));
  } catch {
    res.status(500).json({ message: 'Unable to search your Knowledge Hub right now' });
  }
});

module.exports = router;
