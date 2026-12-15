const mongoose = require("mongoose");

const projectSchema = new mongoose.Schema({
  title: { type: String, required: true, trim: true, maxlength: 120 },
  description: { type: String, trim: true, default: "" },
  status: { type: String, enum: ["planning", "in-progress", "completed", "paused"], default: "planning" },
  tasks: [{ type: mongoose.Schema.Types.ObjectId, ref: "Task" }],
  goals: [{ type: mongoose.Schema.Types.ObjectId, ref: "Goal" }],
  sharedWith: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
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

module.exports = mongoose.model("Project", projectSchema);
