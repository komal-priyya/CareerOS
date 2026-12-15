const mongoose = require("mongoose");
const Goal = require("../models/Goal");
const Task = require("../models/TaskModel");
const Project = require("../models/Project");
const fs = require("fs/promises");
const path = require("path");

function isValidResourceUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch { return false; }
}

function uploadedResource(file) {
  return { type: "file", name: file.originalname, path: `/uploads/${file.filename}`, mimeType: file.mimetype, size: file.size };
}
function uploadedResources(files = []) { return files.map(uploadedResource); }
async function cleanupUploaded(files = []) { await Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {}))); }

function parseLinks(raw) {
  if (!raw) return [];
  let links;
  try { links = JSON.parse(raw); } catch { links = [raw]; }
  if (!Array.isArray(links)) throw new Error("Links must be a list");
  return links.filter((url) => typeof url === "string" && url.trim()).map((url) => {
    if (!isValidResourceUrl(url.trim())) throw new Error("Enter valid http or https links");
    return { type: "link", url: url.trim(), name: url.trim() };
  });
}

const listGoals = async (req, res) => {
  try {
    const goals = await Goal.find({ user: req.user._id }).sort({ deadline: 1, createdAt: -1 });
    const taskCounts = await Task.aggregate([
      { $match: { user: new mongoose.Types.ObjectId(req.user._id), goal: { $ne: null } } },
      { $group: { _id: "$goal", total: { $sum: 1 }, completed: { $sum: { $cond: [{ $eq: ["$status", "completed"] }, 1, 0] } } } },
    ]);
    const counts = new Map(taskCounts.map((item) => [String(item._id), item]));
    res.json({ success: true, data: goals.map((goal) => ({ ...goal.toObject(), taskCount: counts.get(String(goal._id))?.total || 0, completedTasks: counts.get(String(goal._id))?.completed || 0 })) });
  } catch (error) {
    console.error("List goals error:", error);
    res.status(500).json({ success: false, message: "Failed to fetch goals" });
  }
};

const createGoal = async (req, res) => {
  try {
    const { title, target, deadline, resourceLinks, project } = req.body;
    const parsedDeadline = new Date(deadline);
    if (typeof title !== "string" || !title.trim() || !Number.isFinite(Number(target)) || Number(target) < 1 || !deadline || Number.isNaN(parsedDeadline.getTime())) {
      await cleanupUploaded(req.files);
      return res.status(400).json({ success: false, message: "Enter a title, a target of at least 1, and a valid deadline" });
    }
    if (project && (!mongoose.isValidObjectId(project) || !(await Project.exists({ _id: project, user: req.user._id })))) {
      await cleanupUploaded(req.files);
      return res.status(400).json({ success: false, message: "Select a valid project" });
    }
    let resources;
    try { resources = parseLinks(resourceLinks); } catch (error) {
      await cleanupUploaded(req.files);
      return res.status(400).json({ success: false, message: error.message });
    }
    resources.push(...uploadedResources(req.files));
    const goal = await Goal.create({ title: title.trim(), target: Number(target), deadline: parsedDeadline, project: project || null, resources, user: req.user._id });
    res.status(201).json({ success: true, data: { ...goal.toObject(), taskCount: 0, completedTasks: 0 } });
  } catch (error) {
    await cleanupUploaded(req.files);
    console.error("Create goal error:", error);
    res.status(500).json({ success: false, message: "Failed to create goal" });
  }
};

const updateGoal = async (req, res) => {
  try {
    const updates = {};
    if (req.body.title !== undefined) {
      if (typeof req.body.title !== "string" || !req.body.title.trim()) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "Goal title is required" }); }
      updates.title = req.body.title.trim();
    }
    if (req.body.target !== undefined) {
      if (!Number.isFinite(Number(req.body.target)) || Number(req.body.target) < 1) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "Target must be at least 1" }); }
      updates.target = Number(req.body.target);
    }
    if (req.body.deadline !== undefined) {
      const date = new Date(req.body.deadline);
      if (Number.isNaN(date.getTime())) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "Enter a valid deadline" }); }
      updates.deadline = date;
    }
    if (req.body.status !== undefined) {
      if (!["active", "completed", "paused"].includes(req.body.status)) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "Invalid goal status" }); }
      updates.status = req.body.status;
    }
    if (req.body.project !== undefined) {
      if (!req.body.project) updates.project = null;
      else if (!mongoose.isValidObjectId(req.body.project) || !(await Project.exists({ _id: req.body.project, user: req.user._id }))) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "Select a valid project" }); }
      else updates.project = req.body.project;
    }
    const existingGoal = await Goal.findOne({ _id: req.params.id, user: req.user._id });
    if (!existingGoal) {
      await cleanupUploaded(req.files);
      return res.status(404).json({ success: false, message: "Goal not found" });
    }
    let removedPaths = [];
    if (req.body.resourceLinks !== undefined || req.body.removeResourceIds !== undefined || req.files?.length) {
      let links;
      try { links = req.body.resourceLinks !== undefined ? parseLinks(req.body.resourceLinks) : existingGoal.resources.filter((resource) => resource.type === "link"); } catch (error) {
        await cleanupUploaded(req.files);
        return res.status(400).json({ success: false, message: error.message });
      }
      let removeIds = [];
      try { removeIds = req.body.removeResourceIds ? JSON.parse(req.body.removeResourceIds) : []; } catch { removeIds = []; }
      const files = existingGoal.resources.filter((resource) => resource.type === "file" && !removeIds.includes(String(resource._id)));
      removedPaths = existingGoal.resources.filter((resource) => resource.type === "file" && removeIds.includes(String(resource._id))).map((resource) => resource.path);
      updates.resources = [...links, ...files];
      if (req.files?.length) updates.resources.push(...uploadedResources(req.files));
    }
    if (!Object.keys(updates).length) { await cleanupUploaded(req.files); return res.status(400).json({ success: false, message: "No valid fields to update" }); }
    const goal = await Goal.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: updates }, { new: true, runValidators: true });
    if (!goal) { await cleanupUploaded(req.files); return res.status(404).json({ success: false, message: "Goal not found" }); }
    await Promise.all(removedPaths.map((filePath) => fs.unlink(path.join(__dirname, "../../..", filePath.replace(/^\//, ""))).catch(() => {})));
    const [taskCount, completedTasks] = await Promise.all([
      Task.countDocuments({ user: req.user._id, goal: goal._id }),
      Task.countDocuments({ user: req.user._id, goal: goal._id, status: "completed" }),
    ]);
    res.json({ success: true, data: { ...goal.toObject(), taskCount, completedTasks } });
  } catch (error) {
    await cleanupUploaded(req.files);
    console.error("Update goal error:", error);
    res.status(500).json({ success: false, message: "Failed to update goal" });
  }
};

const deleteGoal = async (req, res) => {
  try {
    const goal = await Goal.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!goal) return res.status(404).json({ success: false, message: "Goal not found" });
    await Task.updateMany({ user: req.user._id, goal: goal._id }, { $set: { goal: null } });
    await Promise.all((goal.resources || []).filter((resource) => resource.type === "file" && resource.path).map((resource) => fs.unlink(path.join(__dirname, "../../..", resource.path.replace(/^\//, ""))).catch(() => {})));
    res.json({ success: true, message: "Goal deleted and linked tasks unlinked" });
  } catch (error) {
    console.error("Delete goal error:", error);
    res.status(500).json({ success: false, message: "Failed to delete goal" });
  }
};

module.exports = { listGoals, createGoal, updateGoal, deleteGoal };
