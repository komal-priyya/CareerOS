const Project = require("../models/Project");
const Task = require("../models/TaskModel");
const Goal = require("../models/Goal");
const User = require("../models/UserModel");
const fs = require("fs/promises");
const path = require("path");

const validUrl = (value) => {
  try { const url = new URL(value); return url.protocol === "http:" || url.protocol === "https:"; } catch { return false; }
};
const parseLinks = (raw) => {
  let links;
  try { links = raw ? JSON.parse(raw) : []; } catch { throw new Error("Resource links must be a list"); }
  if (!Array.isArray(links)) throw new Error("Resource links must be a list");
  return links.filter((url) => typeof url === "string" && url.trim()).map((url) => {
    if (!validUrl(url.trim())) throw new Error("Enter valid http or https resource links");
    return { type: "link", url: url.trim(), name: url.trim() };
  });
};
const fileResources = (files = []) => files.map((file) => ({ type: "file", name: file.originalname, path: `/uploads/${file.filename}`, mimeType: file.mimetype, size: file.size }));
const cleanup = async (files = []) => Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));

const list = async (req, res) => {
  try {
    const projects = await Project.find({ $or: [{ user: req.user._id }, { sharedWith: req.user._id }] }).populate("tasks", "title status dueDate").populate("goals", "title status deadline").populate("user", "name email").populate("sharedWith", "name email").sort({ updatedAt: -1 });
    const ids = projects.map((project) => project._id);
    const owners = [...new Set(projects.map((project) => String(project.user?._id || project.user)))];
    const [linkedTasks, linkedGoals] = await Promise.all([
      Task.find({ user: { $in: owners }, project: { $in: ids } }).select("_id title status dueDate project"),
      Goal.find({ user: { $in: owners }, project: { $in: ids } }).select("_id title status deadline project"),
    ]);
    res.json({ success: true, data: projects.map((project) => {
      const data = project.toObject();
      const taskMap = new Map([...(data.tasks || []).filter(Boolean), ...linkedTasks.filter((task) => String(task.project) === String(project._id))].map((task) => [String(task._id), task]));
      const goalMap = new Map([...(data.goals || []).filter(Boolean), ...linkedGoals.filter((goal) => String(goal.project) === String(project._id))].map((goal) => [String(goal._id), goal]));
      return { ...data, canEdit: String(data.user?._id || data.user) === String(req.user._id), tasks: [...taskMap.values()], goals: [...goalMap.values()] };
    }) });
  }
  catch (error) { console.error("List projects error:", error); res.status(500).json({ success: false, message: "Failed to load projects" }); }
};

const create = async (req, res) => {
  try {
    if (typeof req.body.title !== "string" || !req.body.title.trim()) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Project title is required" }); }
    let resources;
    try { resources = [...parseLinks(req.body.resourceLinks), ...fileResources(req.files)]; }
    catch (error) { await cleanup(req.files); return res.status(400).json({ success: false, message: error.message }); }
    const status = req.body.status || "planning";
    if (!["planning", "in-progress", "completed", "paused"].includes(status)) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Invalid project status" }); }
    const parseIds = (raw) => { try { const ids = raw ? JSON.parse(raw) : []; return Array.isArray(ids) ? [...new Set(ids.map(String))] : null; } catch { return null; } };
    const tasks = parseIds(req.body.tasks); const goals = parseIds(req.body.goals);
    if (!tasks || !goals || tasks.some((id) => !require("mongoose").isValidObjectId(id)) || goals.some((id) => !require("mongoose").isValidObjectId(id))) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose valid project tasks and goals" }); }
    if ((tasks.length && await Task.countDocuments({ _id: { $in: tasks }, user: req.user._id }) !== tasks.length) || (goals.length && await Goal.countDocuments({ _id: { $in: goals }, user: req.user._id }) !== goals.length)) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose tasks and goals from your account" }); }
    const project = await Project.create({ title: req.body.title.trim(), description: req.body.description || "", status, tasks, goals, resources, user: req.user._id });
    res.status(201).json({ success: true, data: project });
  } catch (error) { await cleanup(req.files); console.error("Create project error:", error); res.status(500).json({ success: false, message: "Failed to create project" }); }
};

const update = async (req, res) => {
  try {
    const project = await Project.findOne({ _id: req.params.id, user: req.user._id });
    if (!project) { await cleanup(req.files); return res.status(404).json({ success: false, message: "Project not found" }); }
    const updates = {};
    if (req.body.title !== undefined) {
      if (typeof req.body.title !== "string" || !req.body.title.trim()) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Project title is required" }); }
      updates.title = req.body.title.trim();
    }
    if (req.body.description !== undefined) updates.description = req.body.description;
    if (req.body.status !== undefined) {
      if (!["planning", "in-progress", "completed", "paused"].includes(req.body.status)) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Invalid project status" }); }
      updates.status = req.body.status;
    }
    if (req.body.tasks !== undefined) {
      let ids; try { ids = JSON.parse(req.body.tasks); } catch { ids = null; }
      if (!Array.isArray(ids) || ids.some((id) => !require("mongoose").isValidObjectId(id))) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose valid project tasks" }); }
      if (ids.length && await Task.countDocuments({ _id: { $in: ids }, user: req.user._id }) !== new Set(ids.map(String)).size) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose tasks from your account" }); }
      updates.tasks = [...new Set(ids.map(String))];
    }
    if (req.body.goals !== undefined) {
      let ids; try { ids = JSON.parse(req.body.goals); } catch { ids = null; }
      if (!Array.isArray(ids) || ids.some((id) => !require("mongoose").isValidObjectId(id))) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose valid project goals" }); }
      if (ids.length && await Goal.countDocuments({ _id: { $in: ids }, user: req.user._id }) !== new Set(ids.map(String)).size) { await cleanup(req.files); return res.status(400).json({ success: false, message: "Choose goals from your account" }); }
      updates.goals = [...new Set(ids.map(String))];
    }
    const changesResources = req.body.resourceLinks !== undefined || req.body.removeResourceIds !== undefined || req.files?.length;
    let removedPaths = [];
    if (changesResources) {
      let links;
      try { links = req.body.resourceLinks !== undefined ? parseLinks(req.body.resourceLinks) : project.resources.filter((item) => item.type === "link"); }
      catch (error) { await cleanup(req.files); return res.status(400).json({ success: false, message: error.message }); }
      let removeIds = [];
      try { removeIds = req.body.removeResourceIds ? JSON.parse(req.body.removeResourceIds) : []; } catch { removeIds = []; }
      const files = project.resources.filter((item) => item.type === "file" && !removeIds.includes(String(item._id)));
      removedPaths = project.resources.filter((item) => item.type === "file" && removeIds.includes(String(item._id))).map((item) => item.path);
      updates.resources = [...links, ...files, ...fileResources(req.files)];
    }
    if (!Object.keys(updates).length) { await cleanup(req.files); return res.status(400).json({ success: false, message: "No project changes provided" }); }
    const updated = await Project.findOneAndUpdate({ _id: project._id, user: req.user._id }, { $set: updates }, { new: true, runValidators: true });
    await Promise.all(removedPaths.map((filePath) => fs.unlink(path.join(__dirname, "../../..", filePath.replace(/^\//, ""))).catch(() => {})));
    res.json({ success: true, data: await Project.findById(updated._id).populate("tasks", "title status dueDate").populate("goals", "title status deadline").populate("user", "name email").populate("sharedWith", "name email") });
  } catch (error) { await cleanup(req.files); console.error("Update project error:", error); res.status(500).json({ success: false, message: "Failed to update project" }); }
};

const searchUsers = async (req, res) => {
  try { const query = String(req.query.q || "").trim(); if (query.length < 2) return res.json({ success: true, data: [] }); const escaped = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); const users = await User.find({ _id: { $ne: req.user._id }, $or: [{ email: new RegExp(escaped, "i") }, { name: new RegExp(escaped, "i") }] }).select("name email").limit(8); res.json({ success: true, data: users }); } catch { res.status(500).json({ success: false, message: "Unable to find users" }); }
};

const share = async (req, res) => {
  try { const project = await Project.findOne({ _id: req.params.id, user: req.user._id }); if (!project) return res.status(404).json({ success: false, message: "Project not found" }); const user = await User.findOne({ email: String(req.body.email || "").trim().toLowerCase() }).select("name email"); if (!user || String(user._id) === String(req.user._id)) return res.status(404).json({ success: false, message: "Enter the email of another registered user" }); if (!project.sharedWith.some((id) => String(id) === String(user._id))) { project.sharedWith.push(user._id); await project.save(); } res.json({ success: true, data: await Project.findById(project._id).populate("tasks", "title status dueDate").populate("goals", "title status deadline").populate("user", "name email").populate("sharedWith", "name email") }); } catch { res.status(500).json({ success: false, message: "Unable to share project" }); }
};
const unshare = async (req, res) => {
  try { const project = await Project.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $pull: { sharedWith: req.params.userId } }, { new: true }).populate("tasks", "title status dueDate").populate("goals", "title status deadline").populate("user", "name email").populate("sharedWith", "name email"); if (!project) return res.status(404).json({ success: false, message: "Project not found" }); res.json({ success: true, data: project }); } catch { res.status(500).json({ success: false, message: "Unable to remove collaborator" }); }
};

const remove = async (req, res) => {
  try {
    const project = await Project.findOneAndDelete({ _id: req.params.id, user: req.user._id });
    if (!project) return res.status(404).json({ success: false, message: "Project not found" });
    await Promise.all(project.resources.filter((item) => item.type === "file" && item.path).map((item) => fs.unlink(path.join(__dirname, "../../..", item.path.replace(/^\//, ""))).catch(() => {})));
    res.json({ success: true, message: "Project deleted" });
  } catch (error) { console.error("Delete project error:", error); res.status(500).json({ success: false, message: "Failed to delete project" }); }
};

module.exports = { list, create, update, remove, searchUsers, share, unshare };
