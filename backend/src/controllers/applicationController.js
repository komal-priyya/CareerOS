const Application = require("../models/Application.js");

const fields = ["company", "role", "appliedDate", "currentStage", "jobLink", "notes", "nextAction", "deadline"];
const cleanPayload = (body) => Object.fromEntries(fields.filter((key) => key in body).map((key) => [key, body[key] === "" && ["deadline", "appliedDate"].includes(key) ? null : body[key]]));

exports.getApplications = async (req, res) => {
  try {
    const applications = await Application.find({ user: req.user._id }).sort({ updatedAt: -1 });
    res.json({ success: true, applications });
  } catch (error) { res.status(500).json({ success: false, message: "Failed to fetch applications" }); }
};

exports.createApplication = async (req, res) => {
  try {
    const application = await Application.create({ ...cleanPayload(req.body), user: req.user._id });
    res.status(201).json({ success: true, application });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Unable to create application" }); }
};

exports.updateApplication = async (req, res) => {
  try {
    const application = await Application.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: cleanPayload(req.body) }, { new: true, runValidators: true });
    if (!application) return res.status(404).json({ success: false, message: "Application not found" });
    res.json({ success: true, application });
  } catch (error) { res.status(400).json({ success: false, message: error.message || "Unable to update application" }); }
};

exports.deleteApplication = async (req, res) => {
  try {
    const application = await Application.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!application) return res.status(404).json({ success: false, message: "Application not found" });
    res.json({ success: true });
  } catch (error) { res.status(400).json({ success: false, message: "Unable to delete application" }); }
};
