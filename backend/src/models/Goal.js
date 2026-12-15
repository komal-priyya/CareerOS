const mongoose = require("mongoose");

const goalSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  target: { type: Number, required: true, min: 1, default: 1 },
  deadline: { type: Date, required: true },
  status: { type: String, enum: ["active", "completed", "paused"], default: "active" },
  project: { type: mongoose.Schema.Types.ObjectId, ref: "Project", default: null },
  resources: [{
    type: { type: String, enum: ["link", "file"], required: true },
    url: { type: String, trim: true, default: "" },
    name: { type: String, trim: true, default: "" },
    path: { type: String, trim: true, default: "" },
    mimeType: { type: String, trim: true, default: "" },
    size: { type: Number, default: 0 },
  }],
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
}, { timestamps: true });

module.exports = mongoose.model("Goal", goalSchema);
