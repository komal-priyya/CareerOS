const mongoose = require("mongoose");

const applicationSchema = new mongoose.Schema({
  company: { type: String, required: true, trim: true },
  role: { type: String, required: true, trim: true },
  appliedDate: { type: Date, default: Date.now },
  currentStage: { type: String, enum: ["Saved", "Applied", "Online Assessment", "Interview", "Offer", "Rejected", "Withdrawn"], default: "Applied" },
  jobLink: { type: String, default: "", trim: true },
  notes: { type: String, default: "", trim: true },
  nextAction: { type: String, default: "", trim: true },
  deadline: { type: Date, default: null },
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
}, { timestamps: true });

module.exports = mongoose.model("Application", applicationSchema);
