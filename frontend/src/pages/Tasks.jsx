
import React from "react";
import { useEffect, useState, useRef } from "react";
import './Tasks.css';

const defaultForm = {
  title: "",
  description: "",
  status: "pending",
  priority: "medium",
  dueDate: "",
  goal: "",
  project: "",
  resourceLinks: [""],
  resourceFiles: [],
  removeResourceIds: [],
};

const taskResources = (task) => task.resources?.length ? task.resources : [
  ...(task.resourceUrl ? [{ type: "link", url: task.resourceUrl, name: task.resourceUrl }] : []),
  ...(task.resourceFile?.path ? [{ type: "file", ...task.resourceFile }] : []),
];
const taskResourceLinks = (task) => taskResources(task).filter((item) => item.type === "link").map((item) => item.url);

const Tasks = () => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [showCreateForm, setShowCreateForm] = useState(false);

  // THREE-DOT MENU
  const [openMenuId, setOpenMenuId] = useState(null);

  // DELETE STATES
  const [deleteTaskId, setDeleteTaskId] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  // EDIT STATES
  const [editingTaskId, setEditingTaskId] = useState(null);
  const [editForm, setEditForm] = useState({ ...defaultForm });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState("");

  const requestIdRef = useRef(null);
  const submittingRef = useRef(false);
  const deletingRef = useRef(false);
  const editingRef = useRef(false);

  // TASK LIST STATES
  const [tasks, setTasks] = useState([]);
  const [goals, setGoals] = useState([]);
  const [projects, setProjects] = useState([]);
  const [tasksLoading, setTasksLoading] = useState(false);
  const [tasksError, setTasksError] = useState("");
  // FILTER STATE
const [activeFilter, setActiveFilter] = useState("all");

  // CREATE TASK FORM STATE
  const [FormData, setFormData] = useState(() => {
    let saved = {};

    try {
      saved = JSON.parse(localStorage.getItem("taskDraft")) || {};
    } catch {
      saved = {};
    }

    return {
      title: saved.title ?? "",
      description: saved.description ?? "",
      status: saved.status ?? "pending",
      priority: saved.priority ?? "medium",
      dueDate: saved.dueDate ?? "",
      goal: saved.goal ?? "",
      project: saved.project ?? "",
      resourceLinks: saved.resourceLinks ?? [""],
      resourceFiles: [],
      removeResourceIds: [],
    };
  });

  // overdue date
  const isOverdue = (task) => {
  if (!task.dueDate) return false;

  if (
    task.status === "completed" ||
    task.status === "cancelled"
  ) {
    return false;
  }

  const dueDate = new Date(task.dueDate);
  const today = new Date();

  dueDate.setHours(0, 0, 0, 0);
  today.setHours(0, 0, 0, 0);

  return dueDate < today;
};

  // SAVE FORM DRAFT
  useEffect(() => {
    const { resourceFiles, ...draft } = FormData;
    localStorage.setItem("taskDraft", JSON.stringify({ ...draft, resourceFiles: [] }));
  }, [FormData]);

  // CREATE FORM CHANGE
  const handleChange = (e) => {
    const { name, value } = e.target;

    requestIdRef.current = null;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // CLEAR FORM FIELD
  const handleClear = (fieldName) => {
    requestIdRef.current = null;

    setFormData((prev) => ({
      ...prev,
      [fieldName]: "",
    }));
  };

  // CREATE TASK
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    if (!FormData.title?.trim()) {
      setError("Task title is required");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError("");
    setMessage("");

    if (!requestIdRef.current) {
      requestIdRef.current = crypto.randomUUID();
    }

    const payload = new globalThis.FormData();
    payload.append("title", FormData.title.trim());
    payload.append("description", FormData.description || "");
    payload.append("status", FormData.status);
    payload.append("priority", FormData.priority);
    payload.append("dueDate", FormData.dueDate || "");
    payload.append("goal", FormData.goal || "");
    payload.append("project", FormData.project || "");
    payload.append("resourceLinks", JSON.stringify(FormData.resourceLinks.filter((url) => url.trim())));
    payload.append("reqId", requestIdRef.current);
    FormData.resourceFiles.forEach((file) => payload.append("resourceFiles", file));

    try {
      const response = await fetch(
        "http://localhost:5000/api/tasks/create",
        {
          method: "POST",
          credentials: "include",
          body: payload,
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setError(data.message || "Task creation failed");
        return;
      }

      setMessage(data.message || "Task created successfully");

      if (data.data?._id) {
        setTasks((prevTasks) => {
          const alreadyExists = prevTasks.some(
            (task) => task._id === data.data._id
          );

          if (alreadyExists) return prevTasks;

          return [data.data, ...prevTasks];
        });
      }

      requestIdRef.current = null;
      setFormData({ ...defaultForm });
      setShowCreateForm(false);
    } catch (err) {
      console.error("Create task error:", err);
      setError("Network error. You can retry the same task.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  // GET ALL TASKS
  useEffect(() => {
    const fetchTasks = async () => {
      try {
        setTasksLoading(true);
        setTasksError("");

        const response = await fetch(
          "http://localhost:5000/api/tasks/getAllTasks",
          {
            method: "GET",
            credentials: "include",
          }
        );

        const data = await response.json();

        console.log("GET Tasks response:", data);

        if (!response.ok) {
          setTasksError(data.message || "Failed to fetch tasks");
          return;
        }

        if (!Array.isArray(data.data)) {
          setTasksError("Invalid tasks response");
          return;
        }

        setTasks(
          [...data.data].sort(
            (a, b) =>
              new Date(b.createdAt || 0) -
              new Date(a.createdAt || 0)
          )
        );
      } catch (error) {
        console.error("Fetch tasks error:", err);
        setTasksError("Unable to load tasks");
      } finally {
        setTasksLoading(false);
      }
    };

    fetchTasks();

    fetch("http://localhost:5000/api/goals", { credentials: "include" })
      .then((response) => response.json())
      .then((data) => { if (Array.isArray(data.data)) setGoals(data.data); })
      .catch((goalError) => console.error("Fetch goals error:", goalError));
    fetch("http://localhost:5000/api/projects", { credentials: "include" })
      .then((response) => response.json())
      .then((data) => { if (Array.isArray(data.data)) setProjects(data.data.filter((project) => project.canEdit)); })
      .catch((projectError) => console.error("Fetch projects error:", projectError));
  }, []);
  

  // OPEN EDIT FORM
  const handleEditClick = (task) => {
    setEditingTaskId(task._id);

    setEditForm({
      title: task.title ?? "",
      description: task.description ?? "",
      status: task.status ?? "pending",
      priority: task.priority ?? "medium",
      dueDate: task.dueDate
        ? task.dueDate.slice(0, 10)
        : "",
      goal: task.goal?._id ?? task.goal ?? "",
      project: task.project?._id ?? task.project ?? "",
      resourceLinks: taskResourceLinks(task).length ? taskResourceLinks(task) : [""],
      resourceFiles: [],
      existingResources: taskResources(task).filter((item) => item.type === "file"),
      removeResourceIds: [],

    });

    setEditError("");
    setOpenMenuId(null);
  };

  // EDIT FORM CHANGE
  const handleEditChange = (e) => {
    const { name, value } = e.target;

    setEditForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  // UPDATE TASK
  const handleEditSubmit = async (e) => {
    e.preventDefault();

  //     console.log("SUBMIT CLICKED");
  // console.log("Title:", FormData.title);
  // console.log("Loading:", loading);
  // console.log("Submitting lock:", submittingRef.current);

    if (!editingTaskId || editingRef.current) return;

    if (!editForm.title.trim()) {
      setEditError("Task title is required");
      return;
    }

    editingRef.current = true;
    setEditLoading(true);
    setEditError("");
    setMessage("");

    const taskId = editingTaskId;

    try {
      const response = await fetch(
        `http://localhost:5000/api/tasks/${taskId}`,
        {
          method: "PATCH",
          credentials: "include",
          body: (() => {
            const payload = new globalThis.FormData();
            Object.entries(editForm).forEach(([key, value]) => {
              if (["resourceFiles", "existingResources", "removeResourceIds", "resourceLinks"].includes(key)) return;
              payload.append(key, key === "title" ? value.trim() : value ?? "");
            });
            payload.append("resourceLinks", JSON.stringify(editForm.resourceLinks.filter((url) => url.trim())));
            payload.append("removeResourceIds", JSON.stringify(editForm.removeResourceIds));
            editForm.resourceFiles.forEach((file) => payload.append("resourceFiles", file));
            return payload;
          })(),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setEditError(data.message || "Failed to update task");
        return;
      }

      if (!data.data?._id) {
        setEditError("Invalid update response");
        return;
      }

      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task._id === data.data._id ? data.data : task
        )
      );

      setEditingTaskId(null);
      setMessage("Task updated successfully");
    } catch (err) {
      console.error("Update task error:", err);
      setEditError("Unable to update task");
    } finally {
      editingRef.current = false;
      setEditLoading(false);
    }
  };

  // DELETE TASK
  const handleDelete = async () => {
    if (!deleteTaskId || deletingRef.current) return;

    deletingRef.current = true;
    setDeleteLoading(true);
    setTasksError("");
    setMessage("");

    const taskId = deleteTaskId;

    try {
      const response = await fetch(
        `http://localhost:5000/api/tasks/${taskId}`,
        {
          method: "DELETE",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok) {
        setTasksError(data.message || "Failed to delete task");
        return;
      }

      setTasks((prevTasks) =>
        prevTasks.filter((task) => task._id !== taskId)
      );

      setDeleteTaskId(null);
      setMessage("Task deleted successfully");
    } catch (err) {
      console.error("Delete task error:", err);
      setTasksError("Unable to delete task");
    } finally {
      deletingRef.current = false;
      setDeleteLoading(false);
    }
  };




  const handleToggleComplete =async (task) => {
    const newStatus =
      task.status === "completed" ? "pending" : "completed";

    console.log("Task ID:", task._id);
    console.log("New status:", newStatus);


    try{
const response = await fetch(`http://localhost:5000/api/tasks/${task._id}`,{

 method: "PATCH",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          status: newStatus,
        }),

      })

        const data = await response.json();

    if (!response.ok || !data.data?._id) {
      throw new Error(data.message || "Failed to update task");
    }

 setTasks((prevTasks) =>
      prevTasks.map((currentTask) =>
        currentTask._id === task._id
          ? data.data
          : currentTask
      )
    );
    }
    catch(error){
       console.error("Checkbox error:", error);
    setTasksError(error.message);
  };
}
const filteredTasks =
  activeFilter === "all"
    ? tasks
    : activeFilter === "overdue"
    ? tasks.filter(isOverdue)
    : tasks.filter((task) => task.status === activeFilter);

    const taskCounts = {
  all: tasks.length,
  pending: tasks.filter((task) => task.status === "pending").length,
  "in-progress": tasks.filter(
    (task) => task.status === "in-progress"
  ).length,
  completed: tasks.filter((task) => task.status === "completed").length,
  cancelled: tasks.filter((task) => task.status === "cancelled").length,
  overdue: tasks.filter(isOverdue).length,
};
  return (
    <div className="tasks-page">
   




      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-2xl font-semibold text-gray-800">
          My Tasks
        </h2>

        <button
          type="button"
          onClick={() => setShowCreateForm((prev) => !prev)}
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white hover:bg-blue-700"
        >
          {showCreateForm ? "Cancel" : "+ Create Task"}
        </button>
      </div>


      {showCreateForm && (
        <div className="mb-6 rounded-xl border border-gray-200 bg-white p-5">
          <h3 className="mb-4 text-lg font-semibold">
            Create New Task
          </h3>

          {/* CREATE TASK FORM */}
          <form onSubmit={handleSubmit} noValidate  >  
            <div>
              <label htmlFor="title">Title</label>

              <div className="relative w-full max-w-md">
                <input
                  id="title"
                  name="title"
                  placeholder="Enter Task title"
                  className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10"
                  value={FormData.title}
                  onChange={handleChange}
                  required
                />

                {FormData.title && (
                  <button
                    type="button"
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-lg text-gray-600 hover:text-red-500"
                    onClick={() => handleClear("title")}
                    aria-label="Clear title"
                  >
                    ×
                  </button>
                )}
              </div>

              <div className="mt-3">
                <label htmlFor="description">Description</label>

                <div className="relative w-full max-w-md">
                  <input
                    id="description"
                    name="description"
                    placeholder="Enter task description"
                    type="text"
                    className="w-full rounded-lg border border-gray-300 px-3 py-2 pr-10"
                    value={FormData.description}
                    onChange={handleChange}
                  />

                  {FormData.description && (
                    <button
                      type="button"
                      onClick={() => handleClear("description")}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-xl text-gray-600"
                      aria-label="Clear description"
                    >
                      ×
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-3">
              <label htmlFor="status">Status</label>

              <select
                id="status"
                name="status"
                value={FormData.status}
                onChange={handleChange}
                className="ml-2 rounded border p-2"
              >
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
                <option value="in-progress">In-Progress</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            {goals.length > 0 && <div className="mt-3">
              <label htmlFor="task-goal">Goal</label>
              <select id="task-goal" name="goal" value={FormData.goal ?? ""} onChange={handleChange} className="ml-2 rounded border p-2">
                <option value="">No goal</option>
                {goals.map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}
              </select>
            </div>}

            {projects.length > 0 && <div className="mt-3">
              <label htmlFor="task-project">Project</label>
              <select id="task-project" name="project" value={FormData.project ?? ""} onChange={handleChange} className="ml-2 rounded border p-2">
                <option value="">No project</option>
                {projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}
              </select>
            </div>}

            <div className="mt-3">
              <label htmlFor="priority">Priority</label>

              <select
                id="priority"
                name="priority"
                value={FormData.priority}
                onChange={handleChange}
                className="ml-2 rounded border p-2"
              >
                <option value="low">Low</option>
                <option value="medium">Medium</option>
                <option value="high">High</option>
              </select>
            </div>

            <div className="mt-3">
              <label htmlFor="dueDate" className="block mb-1">
                Due Date
              </label>

              <input
                type="date"
                id="dueDate"
                name="dueDate"
                value={FormData.dueDate}
                onChange={handleChange}
                className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2"
              />
            </div>

              <fieldset className="task-resource-fields mt-4 rounded-lg border border-gray-200 p-4">
              <legend className="px-1 font-medium">Resources <span className="text-sm font-normal text-gray-500">(optional)</span></legend>
              <div className="task-resource-list">{FormData.resourceLinks.map((url, index) => <div className="task-resource-row" key={`new-link-${index}`}><input aria-label={`Resource link ${index + 1}`} type="url" placeholder="https://example.com" value={url} onChange={(event) => setFormData((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.map((item, itemIndex) => itemIndex === index ? event.target.value : item) }))} className="w-full max-w-md rounded-lg border border-gray-300 px-3 py-2" />{FormData.resourceLinks.length > 1 && <button type="button" onClick={() => setFormData((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div>)}</div>
              <button type="button" className="task-add-resource" onClick={() => setFormData((prev) => ({ ...prev, resourceLinks: [...prev.resourceLinks, ""] }))}>+ Add another link</button>
              <label htmlFor="resourceFiles" className="mb-1 mt-3 block text-sm">Documents</label>
              <input id="resourceFiles" type="file" multiple accept=".pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif" onChange={(event) => setFormData((prev) => ({ ...prev, resourceFiles: [...prev.resourceFiles, ...Array.from(event.target.files || [])] }))} className="block w-full max-w-md text-sm" />
              {FormData.resourceFiles.map((file, index) => <div className="task-resource-row" key={`${file.name}-${index}`}><span>{file.name}</span><button type="button" onClick={() => setFormData((prev) => ({ ...prev, resourceFiles: prev.resourceFiles.filter((_, fileIndex) => fileIndex !== index) }))}>Remove</button></div>)}
              <p className="mt-1 text-xs text-gray-500">PDF, Word, Excel, PowerPoint, text, or image · up to 10 MB each</p>
            </fieldset>

            {error && (
              <p role="alert" className="mt-2 text-red-500">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="mt-4 rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
            >
              {loading ? "Creating..." : "Add Task"}
            </button>
          </form>
        </div>
      )}

      {/* TASK LIST */}
      <section className="mt-8">
        <h2 className="mb-4 text-xl font-semibold">My Tasks</h2>

        {message && (
          <p role="status" className="mb-3 text-green-600">
            {message}
          </p>
        )}

        {tasksLoading && <p>Loading tasks...</p>}

        {tasksError && (
          <p role="alert" className="mb-3 text-red-500">
            {tasksError}
          </p>
        )}

        {!tasksLoading && !tasksError && tasks.length === 0 && (
          <p>No tasks yet. Create your first task.</p>
        )}



{/* TASK FILTERS */}
<div className="mb-5 flex flex-wrap gap-3">

  <button
    type="button"
    onClick={() => setActiveFilter("all")}
    className={`rounded-lg px-4 py-2 text-sm font-medium ${
      activeFilter === "all"
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >
    All ({taskCounts.all})
  </button>

  <button
    type="button"
    onClick={() => setActiveFilter("pending")}
    className={`rounded-lg px-4 py-2 text-sm font-medium ${
      activeFilter === "pending"
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >
Pending ({taskCounts.pending})
  </button>

  <button
    type="button"
    onClick={() => setActiveFilter("in-progress")}
    className={`rounded-lg px-4 py-2 text-sm font-medium ${
      activeFilter === "in-progress"
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >
    In Progress ({taskCounts["in-progress"]})
  </button>

  <button
    type="button"
    onClick={() => setActiveFilter("completed")}
    className={`rounded-lg px-4 py-2 text-sm font-medium ${
      activeFilter === "completed"
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >

    Completed ({taskCounts.completed})
  </button>

  <button
    type="button"
    onClick={() => setActiveFilter("cancelled")}
    className={`rounded-lg px-4 py-2 text-sm font-medium ${
      activeFilter === "cancelled"
        ? "bg-blue-600 text-white"
        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
    }`}
  >
    Cancelled ({taskCounts.cancelled})
  </button>




  <button  type="button" onClick={()=>setActiveFilter("overdue")}  className={`rounded-lg px-4 py-2 text-sm font-medium ${
    activeFilter=="overdue"
    ?"bg-red-600 text-white"
    :"bg-red-50 text-red-700 hover:bg-red-100"
  }`}>
 Overdue ({taskCounts.overdue})

  </button>

</div>

{!tasksLoading &&
  tasks.length > 0 &&
  filteredTasks.length === 0 && (
    <p className="py-8 text-center text-gray-500">
      No tasks found.
    </p>
  )}


<div className="task-columns-header" aria-hidden="true"><span>Task</span><span>Priority</span><span>Status</span><span>Goal</span><span>Project</span><span>Due Date</span><span>Actions</span></div>
{!tasksLoading && <div className="task-card-list">
  {filteredTasks.map((task) => {
    const linkedGoalId = typeof task.goal === "object" ? task.goal?._id : task.goal;
    const linkedGoal = goals.find((goal) => goal._id === linkedGoalId);
    const linkedProjectId = typeof task.project === "object" ? task.project?._id : task.project;
    const linkedProject = projects.find((project) => project._id === linkedProjectId);
    const resources = taskResources(task);
    return <article className={`task-card ${task.status === "completed" ? "is-complete" : ""}`} key={task._id}>
      <div className="task-card-columns">
      <div className="task-card-main">
        <input type="checkbox" aria-label={`Mark ${task.title} ${task.status === "completed" ? "incomplete" : "complete"}`} checked={task.status === "completed"} onChange={() => handleToggleComplete(task)} />
        <div className="task-card-copy">
          <h3>{task.title}</h3>
          {task.description && <p>{task.description}</p>}
        </div>
      </div>
      <div className="task-card-meta">
        <div><span className="task-meta-label">Priority</span><span className={`task-badge priority-${task.priority}`}>{task.priority}</span></div>
        <div><span className="task-meta-label">Status</span><span className={`task-badge status-${task.status}`}>{task.status === "in-progress" ? "In progress" : task.status}</span></div>
        <div><span className="task-meta-label">Goal</span><span className={`task-linked-pill task-linked-goal${linkedGoal ? '' : ' is-unlinked'}`} title={linkedGoal?.title || 'No goal linked'}>{linkedGoal ? `◎ ${linkedGoal.title}` : "Not linked"}</span></div>
        <div><span className="task-meta-label">Project</span><span className={`task-linked-pill task-linked-project${linkedProject ? '' : ' is-unlinked'}`} title={linkedProject?.title || 'No project linked'}>{linkedProject?.title || "Not linked"}</span></div>
        <div><span className="task-meta-label">Due date</span><span className="task-meta-value">{task.dueDate ? new Date(task.dueDate).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" }) : "Not set"}</span></div>
      </div>
      </div>
      {resources.length > 0 && <div className="task-card-attachments"><span className="task-attachments-label">Attachments</span><div className="task-attachment-list">{resources.map((resource) => {
        const isLink = resource.type === "link";
        const href = isLink ? resource.url : `http://localhost:5000${resource.path}`;
        return <a className="task-attachment" key={resource._id || resource.url || resource.path} href={href} target="_blank" rel="noreferrer" title={resource.name || resource.url}>
          <span className={`task-attachment-icon ${isLink ? "is-link" : ""}`} aria-hidden="true">{isLink ? "↗" : "▤"}</span><span className="task-attachment-name">{resource.name || resource.url || "Open document"}</span><span className="task-attachment-open" aria-hidden="true">↗</span>
        </a>;
      })}</div></div>}
      <div className="task-card-actions"><div className="relative"><button type="button" aria-label={`Options for ${task.title}`} aria-expanded={openMenuId === task._id} onClick={() => setOpenMenuId((prev) => prev === task._id ? null : task._id)} className="task-menu-trigger">⋮</button>{openMenuId === task._id && <div className="absolute right-0 top-full z-20 mt-1 w-32 rounded-lg border border-gray-200 bg-white p-1 shadow-lg"><button type="button" onClick={() => handleEditClick(task)} className="block w-full rounded px-3 py-2 text-left text-sm text-gray-800 hover:bg-gray-100">Edit</button><button type="button" onClick={() => { setDeleteTaskId(task._id); setOpenMenuId(null); }} className="block w-full rounded px-3 py-2 text-left text-sm text-red-600 hover:bg-red-50">Delete</button></div>}</div></div>
    </article>;
  })}
</div>}
      </section>

      {/* EDIT TASK MODAL */}
      {editingTaskId && (
        <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-heading"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id="edit-heading"
              className="mb-4 text-xl font-semibold text-gray-900"
            >
              Edit Task
            </h2>

            <form onSubmit={handleEditSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="edit-title"
                  className="block text-gray-800"
                >
                  Title
                </label>

                <input
                  id="edit-title"
                  name="title"
                  value={editForm.title}
                  onChange={handleEditChange}
                  required
                  className="w-full rounded border p-2 text-gray-900"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-description"
                  className="block text-gray-800"
                >
                  Description
                </label>

                <input
                  id="edit-description"
                  name="description"
                  value={editForm.description}
                  onChange={handleEditChange}
                  className="w-full rounded border p-2 text-gray-900"
                />
              </div>

              <div>
                <label
                  htmlFor="edit-status"
                  className="block text-gray-800"
                >
                  Status
                </label>

                <select
                  id="edit-status"
                  name="status"
                  value={editForm.status}
                  onChange={handleEditChange}
                  className="w-full rounded border p-2 text-gray-900"
                >
                  <option value="pending">Pending</option>
                  <option value="completed">Completed</option>
                  <option value="in-progress">In-Progress</option>
                  <option value="cancelled">Cancelled</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="edit-priority"
                  className="block text-gray-800"
                >
                  Priority
                </label>

                <select
                  id="edit-priority"
                  name="priority"
                  value={editForm.priority}
                  onChange={handleEditChange}
                  className="w-full rounded border p-2 text-gray-900"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                </select>
              </div>

              {goals.length > 0 && <div>
                <label htmlFor="edit-task-goal" className="block text-gray-800">Goal</label>
                <select id="edit-task-goal" name="goal" value={editForm.goal ?? ""} onChange={handleEditChange} className="w-full rounded border p-2 text-gray-900">
                  <option value="">No goal</option>
                  {goals.map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}
                </select>
              </div>}

              {projects.length > 0 && <div>
                <label htmlFor="edit-task-project" className="block text-gray-800">Project</label>
                <select id="edit-task-project" name="project" value={editForm.project ?? ""} onChange={handleEditChange} className="w-full rounded border p-2 text-gray-900">
                  <option value="">No project</option>
                  {projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}
                </select>
              </div>}


              <div>
                <label
                  htmlFor="edit-dueDate"
                  className="block text-gray-800"
                >
                  Due Date
                </label>

                <input
                  type="date"
                  id="edit-dueDate"
                  name="dueDate"
                  value={editForm.dueDate}
                  onChange={handleEditChange}
                  className="w-full rounded border p-2 text-gray-900"
                />
              </div>

              <fieldset className="task-resource-fields rounded-lg border border-gray-200 p-4">
                <legend className="px-1 font-medium text-gray-800">Resources <span className="text-sm font-normal text-gray-500">(optional)</span></legend>
                <div className="task-resource-list">{editForm.resourceLinks.map((url, index) => <div className="task-resource-row" key={`edit-link-${index}`}><input aria-label={`Resource link ${index + 1}`} type="url" placeholder="https://example.com" value={url} onChange={(event) => setEditForm((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.map((item, itemIndex) => itemIndex === index ? event.target.value : item) }))} className="w-full rounded border p-2 text-gray-900" />{editForm.resourceLinks.length > 1 && <button type="button" onClick={() => setEditForm((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div>)}</div>
                <button type="button" className="task-add-resource" onClick={() => setEditForm((prev) => ({ ...prev, resourceLinks: [...prev.resourceLinks, ""] }))}>+ Add another link</button>
                {editForm.existingResources.map((resource) => <div className="task-resource-row" key={resource._id}><a href={`http://localhost:5000${resource.path}`} target="_blank" rel="noreferrer" className="truncate text-blue-700">{resource.name}</a><button type="button" onClick={() => setEditForm((prev) => ({ ...prev, existingResources: prev.existingResources.filter((item) => item._id !== resource._id), removeResourceIds: [...prev.removeResourceIds, resource._id] }))}>Remove</button></div>)}
                <label htmlFor="edit-resourceFiles" className="mb-1 mt-3 block text-sm text-gray-800">Add documents</label>
                <input id="edit-resourceFiles" type="file" multiple accept=".pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif" onChange={(event) => setEditForm((prev) => ({ ...prev, resourceFiles: [...prev.resourceFiles, ...Array.from(event.target.files || [])] }))} className="block w-full text-sm text-gray-800" />
                {editForm.resourceFiles.map((file, index) => <div className="task-resource-row" key={`${file.name}-${index}`}><span>{file.name}</span><button type="button" onClick={() => setEditForm((prev) => ({ ...prev, resourceFiles: prev.resourceFiles.filter((_, fileIndex) => fileIndex !== index) }))}>Remove</button></div>)}
                <p className="mt-1 text-xs text-gray-500">PDF, Word, Excel, PowerPoint, text, or image · up to 10 MB each</p>
              </fieldset>
              {editError && (
                <p role="alert" className="text-red-600">
                  {editError}
                </p>
              )}

              <div className="flex justify-end gap-3">
                <button
                  type="button"
                  disabled={editLoading}
                  onClick={() => {
                    setEditingTaskId(null);
                    setEditError("");
                  }}
                  className="rounded border px-4 py-2 text-gray-800"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={editLoading}
                  className="rounded bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
                >
                  {editLoading ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>

      )}


      {/* DELETE CONFIRMATION MODAL */}
      {deleteTaskId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-heading"
            aria-describedby="delete-description"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2
              id="delete-heading"
              className="text-xl font-semibold text-gray-900"
            >
              Delete Task?
            </h2>

            <p
              id="delete-description"
              className="mt-2 text-gray-600"
            >
              Are you sure you want to delete this task?
              This action cannot be undone.
            </p>

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                disabled={deleteLoading}
                onClick={() => setDeleteTaskId(null)}
                className="rounded border px-4 py-2 text-gray-800"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={deleteLoading}
                onClick={handleDelete}
                className="rounded bg-red-600 px-4 py-2 text-white disabled:opacity-50"
              >
                {deleteLoading ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>

        </div>
      )}
    </div>

  )
};

export default Tasks;

