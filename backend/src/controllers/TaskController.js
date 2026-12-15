
const { default: mongoose } = require('mongoose');
const Task = require('../models/TaskModel')
const Goal = require('../models/Goal')
const fs = require('fs/promises')
const path = require('path')




const normalizeTask = (data) => ({
    title: data.title.trim(),
    description: data.description ?? "",
    status: data.status ?? "pending",
    priority: data.priority ?? "medium",
    dueDate: data.dueDate
        ? new Date(data.dueDate).getTime()
        : null,
    goal: String(data.goal || ""),
    resourceLinks: data.resourceLinks || "[]",
    resourceFiles: (data.resourceFiles || []).map((file) => file.originalname)
});
const taskUploadedResources = (files = []) => files.map((file) => ({ type: "file", name: file.originalname, path: `/uploads/${file.filename}`, mimeType: file.mimetype, size: file.size }));
const cleanupTaskUploads = async (files = []) => Promise.all(files.map((file) => fs.unlink(file.path).catch(() => {})));
const parseTaskLinks = (raw) => {
  let links;
  try { links = raw ? JSON.parse(raw) : []; } catch { throw new Error("Resource links must be a list"); }
  if (!Array.isArray(links)) throw new Error("Resource links must be a list");
  return links.filter((url) => typeof url === "string" && url.trim()).map((url) => {
    if (!isValidResourceUrl(url.trim())) throw new Error("Enter valid http or https resource links");
    return { type: "link", url: url.trim(), name: url.trim() };
  });
};
// create Task
const createTask = async (req, res) => {
  console.log("CREATE TASK REQUEST RECEIVED");

    try {

      console.log("1. Controller reached");
        const { title, description, status, priority, dueDate, reqId, goal, resourceLinks } = req.body;

        // rejects non-string titles and  rejects empty titles and titles containing only spaces
        if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Task title is required"
            });

            //    if (typeof description !== "string" || !description.trim()) {
            // return res.status(400).json({
            //     success: false,
            //     message: "Task title is required"
            // });


            
          }
        if (typeof reqId !== "string" || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(reqId)
        ) {
            return res.status(400).json({
                success: false,
                message: "A valid request ID is required"
            });


        }

        if (goal && (!mongoose.isValidObjectId(goal) || !(await Goal.exists({ _id: goal, user: req.user._id })))) {
            await cleanupTaskUploads(req.files);
            return res.status(400).json({ success: false, message: "Select a valid goal" });
        }
        const { project } = req.body;
        if (project && (!mongoose.isValidObjectId(project) || !(await require("../models/Project").exists({ _id: project, user: req.user._id })))) {
            await cleanupTaskUploads(req.files);
            return res.status(400).json({ success: false, message: "Select a valid project" });
        }
        let resources;
        try { resources = parseTaskLinks(resourceLinks); } catch (error) {
            await cleanupTaskUploads(req.files);
            return res.status(400).json({ success: false, message: error.message });
        }
        resources.push(...taskUploadedResources(req.files));

console.log("2. Before MongoDB save");
        const todo = await Task.create({
            title: title.trim(),
            description: description ?? "",
            status,
            priority,
            dueDate,
            goal: goal || null,
            project: project || null,
            resources,
            reqId,
            user: req.user._id,
            userName: req.user.name

        })
console.log("3. After MongoDB save");
        return res.status(201).json({
            success: true,
            message: "Task created successfully",
            data: todo
        })
    }
    catch (error) {
 console.error("CREATE TASK ERROR:", error);
        await cleanupTaskUploads(req.files);

        // MongoDB uses error code 11000 when an 
        // insertion violates a unique index.
        if (error.code === 11000) {
            const existingTask = await Task.findOne({
                user: req.user._id,
                reqId: req.body.reqId
            });

            if (existingTask) {
                const incoming = normalizeTask(req.body);
                const existing = normalizeTask(existingTask);

                if (JSON.stringify(incoming) !== JSON.stringify(existing)) {
                    return res.status(409).json({
                        success: false,
                        message: "Request ID already used for different task data"
                    });
                }

                return res.status(200).json({
                    success: true,
                    message: "Task already created",
                    data: existingTask
                });

            }

            return res.status(500).json({
                success: false,
        message: "Failed to create task"

            });
        }
    }
}
// GET ALL TASKS 
const getAllTasks = async (req, res) => {

    try {

       
        const tasks = await Task.find({
  user: req.user._id
}).sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            data: tasks
        })

    } catch (error) {
        console.error("Get tasks error:", error);

        return res.status(500).json({
            success: false,
            message: "Failed to fetch tasks"
        })
    }
}
const deleteTask = async (req,res)=>{

try{

 const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID",
      });
    }
     const deletedTask = await Task.findOneAndDelete({
      _id: id,
      user: req.user._id,
    });

    if (!deletedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found",
      });
    }

    const filePaths = [
      ...(deletedTask.resources || []).filter((resource) => resource.type === "file").map((resource) => resource.path),
      deletedTask.resourceFile?.path,
    ].filter(Boolean);
    await Promise.all(filePaths.map((filePath) => fs.unlink(path.join(__dirname, "../../..", filePath.replace(/^\//, ""))).catch(() => {})));

    return res.status(200).json({
      success: true,
      message: "Task deleted successfully",
    });


}catch(error){

    console.error("Delete task error:", error);

      return res.status(500).json({
      success: false,
      message: "Failed to delete task",
    });

}


}

 const updateTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.isValidObjectId(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid task ID"
      });
    }

    const allowedFields = [
      "title",
      "description",
      "status",
      "priority"
      ,"dueDate",
      "goal",
      "project",
      "resourceLinks",
      "removeResourceIds"
    ];

    const updates = {};

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    }

    if (Object.keys(updates).length === 0 && !req.files?.length) {
      return res.status(400).json({
        success: false,
        message: "No valid fields to update"
      });
    }

    if (
      updates.title !== undefined &&
      (typeof updates.title !== "string" || !updates.title.trim())
    ) {
      return res.status(400).json({
        success: false,
        message: "Valid task title is required"
      });
    }

    if (updates.title !== undefined) {
      updates.title = updates.title.trim();
    }

    if (updates.dueDate !== undefined) {
      if (!updates.dueDate) updates.dueDate = null;
      else if (Number.isNaN(new Date(updates.dueDate).getTime())) return res.status(400).json({ success: false, message: "Enter a valid due date" });
    }

    if (updates.goal !== undefined) {
      if (updates.goal === "" || updates.goal === null) updates.goal = null;
      else if (!mongoose.isValidObjectId(updates.goal) || !(await Goal.exists({ _id: updates.goal, user: req.user._id }))) {
        await cleanupTaskUploads(req.files);
        return res.status(400).json({ success: false, message: "Select a valid goal" });
      }
    }
    if (updates.project !== undefined) {
      if (updates.project === "" || updates.project === null) updates.project = null;
      else if (!mongoose.isValidObjectId(updates.project) || !(await require("../models/Project").exists({ _id: updates.project, user: req.user._id }))) {
        await cleanupTaskUploads(req.files);
        return res.status(400).json({ success: false, message: "Select a valid project" });
      }
    }
    const existingTask = await Task.findOne({ _id: id, user: req.user._id });
    if (!existingTask) {
      await cleanupTaskUploads(req.files);
      return res.status(404).json({ success: false, message: "Task not found" });
    }
    let removedResourcePaths = [];
    if (req.body.resourceLinks !== undefined || req.body.removeResourceIds !== undefined || req.files?.length) {
      let links;
      try { links = req.body.resourceLinks !== undefined ? parseTaskLinks(req.body.resourceLinks) : (existingTask.resources || []).filter((item) => item.type === "link"); }
      catch (error) { await cleanupTaskUploads(req.files); return res.status(400).json({ success: false, message: error.message }); }
      let removeIds = [];
      try { removeIds = req.body.removeResourceIds ? JSON.parse(req.body.removeResourceIds) : []; } catch { removeIds = []; }
      const files = (existingTask.resources || []).filter((item) => item.type === "file" && !removeIds.includes(String(item._id)));
      removedResourcePaths = (existingTask.resources || []).filter((item) => item.type === "file" && removeIds.includes(String(item._id))).map((item) => item.path);
      updates.resources = [...links, ...files, ...taskUploadedResources(req.files)];
    }

    const updatedTask = await Task.findOneAndUpdate(
      {
        _id: id,
        user: req.user._id
      },
      { $set: updates },
      {
        returnDocument: "after",   
        runValidators: true
      }
    );

    if (!updatedTask) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    await Promise.all(removedResourcePaths.map((filePath) => fs.unlink(path.join(__dirname, "../../..", filePath.replace(/^\//, ""))).catch(() => {})));

    return res.status(200).json({
      success: true,
      message: "Task updated successfully",
      data: updatedTask
    });

  } catch (error) {
    await cleanupTaskUploads(req.files);
    if (error.name === "ValidationError" ||
        error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: error.message
      });
    }

    console.error("Update task error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update task"
    });
  }
}; 

function isValidResourceUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch { return false; }
}

module.exports = { createTask, getAllTasks , deleteTask,updateTask}

