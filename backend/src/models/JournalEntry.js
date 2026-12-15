const mongoose = require("mongoose");

const journalEntrySchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
  kind: { type: String, enum: ["journal", "sticky"], required: true },
  title: { type: String, trim: true, maxlength: 160, default: "" },
  content: { type: String, required: true, trim: true, maxlength: 20000 },
  color: { type: String, enum: ["yellow", "pink", "blue", "green", "purple"], default: "yellow" },
}, { timestamps: true });

module.exports = mongoose.model("JournalEntry", journalEntrySchema);
