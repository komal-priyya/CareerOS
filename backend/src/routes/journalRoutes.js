const express = require("express");
const auth = require("../middlewares/authMiddleware");
const JournalEntry = require("../models/JournalEntry");

const router = express.Router();
router.use(auth);

router.get("/", async (req, res) => {
  try {
    const entries = await JournalEntry.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json({ success: true, entries });
  } catch { res.status(500).json({ success: false, message: "Unable to load journal entries" }); }
});

router.post("/", async (req, res) => {
  const { kind, title = "", content, color = "yellow" } = req.body;
  if (!["journal", "sticky"].includes(kind) || typeof content !== "string" || !content.trim()) return res.status(400).json({ success: false, message: "Write some content before saving" });
  try {
    const entry = await JournalEntry.create({ user: req.user._id, kind, title: String(title).slice(0, 160), content: content.slice(0, 20000), color: kind === "sticky" ? color : "yellow" });
    res.status(201).json({ success: true, entry });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Unable to save entry" }); }
});

router.patch("/:id", async (req, res) => {
  const updates = {};
  for (const field of ["title", "content", "color"]) if (field in req.body) updates[field] = req.body[field];
  if ("content" in updates && (typeof updates.content !== "string" || !updates.content.trim())) return res.status(400).json({ success: false, message: "Entry content cannot be empty" });
  try {
    const entry = await JournalEntry.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: updates }, { new: true, runValidators: true });
    if (!entry) return res.status(404).json({ success: false, message: "Entry not found" });
    res.json({ success: true, entry });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Unable to update entry" }); }
});

router.delete("/:id", async (req, res) => {
  try {
    const entry = await JournalEntry.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!entry) return res.status(404).json({ success: false, message: "Entry not found" });
    res.json({ success: true });
  } catch { res.status(400).json({ success: false, message: "Unable to delete entry" }); }
});

module.exports = router;
