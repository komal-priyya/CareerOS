import { useState, useRef, useEffect } from "react";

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
};

function CreateTaskForm({
  onTaskCreated,
  onCancel,
  defaultDueDate = "",
}) {
  const [formData, setFormData] = useState({
    ...defaultForm,
    dueDate: defaultDueDate,
  });

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [goals, setGoals] = useState([]);
  const [projects, setProjects] = useState([]);

  useEffect(() => {
    Promise.all([
      fetch("http://localhost:5000/api/goals", { credentials: "include" }).then((r) => r.json()),
      fetch("http://localhost:5000/api/projects", { credentials: "include" }).then((r) => r.json()),
    ]).then(([goalData, projectData]) => {
      setGoals(Array.isArray(goalData.data) ? goalData.data : []);
      setProjects(Array.isArray(projectData.data) ? projectData.data.filter((project) => project.canEdit) : []);
    }).catch((err) => console.error("Load task links error:", err));
  }, []);

  const requestIdRef = useRef(null);
  const submittingRef = useRef(false);

  // HANDLE INPUT CHANGES
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    // Changed data means a new request
    requestIdRef.current = null;
  };

  // CLEAR INPUT
  const handleClear = (fieldName) => {
    setFormData((prev) => ({
      ...prev,
      [fieldName]: "",
    }));

    requestIdRef.current = null;
  };

  // CREATE TASK
  const handleSubmit = async (e) => {
    e.preventDefault();

    if (submittingRef.current) return;

    if (!formData.title.trim()) {
      setError("Task title is required");
      return;
    }

    submittingRef.current = true;
    setLoading(true);
    setError("");

    if (!requestIdRef.current) {
      requestIdRef.current = crypto.randomUUID();
    }

    const payload = new globalThis.FormData();
    Object.entries(formData).forEach(([key, value]) => {
      if (key === "resourceLinks" || key === "resourceFiles") return;
      payload.append(key, key === "title" ? value.trim() : value ?? "");
    });
    payload.append("resourceLinks", JSON.stringify(formData.resourceLinks.filter((url) => url.trim())));
    payload.append("reqId", requestIdRef.current);
    formData.resourceFiles.forEach((file) => payload.append("resourceFiles", file));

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

      if (!data.data?._id) {
        setError("Invalid task response");
        return;
      }

      requestIdRef.current = null;

      // Notify the parent page
      onTaskCreated(data.data);
    } catch (err) {
      console.error("Create task error:", err);
      setError("Network error. You can retry the same task.");
    } finally {
      submittingRef.current = false;
      setLoading(false);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="space-y-4 rounded-xl border bg-white p-5"
    >
      <h2 className="text-lg font-semibold">
        Create New Task
      </h2>

      {/* TITLE */}
      <div>
        <label htmlFor="create-title">Title</label>

        <div className="relative">
          <input
            id="create-title"
            name="title"
            value={formData.title}
            onChange={handleChange}
            placeholder="Enter task title"
            className="w-full rounded-lg border px-3 py-2 pr-10"
          />

          {formData.title && (
            <button
              type="button"
              onClick={() => handleClear("title")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              ×
            </button>
          )}
        </div>
      </div>

      <fieldset className="grid gap-3 rounded-lg border p-4">
        <legend className="px-1 text-sm font-medium">Resources <span className="font-normal text-gray-500">(optional)</span></legend>
        {formData.resourceLinks.map((url, index) => <div className="flex gap-2" key={`task-link-${index}`}><input type="url" aria-label={`Task link ${index + 1}`} placeholder="https://example.com" value={url} onChange={(event) => { setFormData((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.map((item, itemIndex) => itemIndex === index ? event.target.value : item) })); requestIdRef.current = null; }} className="min-w-0 flex-1 rounded-lg border px-3 py-2" />{formData.resourceLinks.length > 1 && <button type="button" onClick={() => setFormData((prev) => ({ ...prev, resourceLinks: prev.resourceLinks.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button>}</div>)}
        <button type="button" className="justify-self-start text-sm font-semibold text-emerald-700" onClick={() => setFormData((prev) => ({ ...prev, resourceLinks: [...prev.resourceLinks, ""] }))}>+ Add another link</button>
        <label htmlFor="create-resource-files">Documents</label>
        <input id="create-resource-files" type="file" multiple accept=".pdf,.txt,.md,.csv,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.webp,.gif" onChange={(event) => { setFormData((prev) => ({ ...prev, resourceFiles: [...prev.resourceFiles, ...Array.from(event.target.files || [])] })); requestIdRef.current = null; }} />
        {formData.resourceFiles.map((file, index) => <div className="flex items-center justify-between gap-2 text-sm" key={`${file.name}-${index}`}><span className="truncate">{file.name}</span><button type="button" onClick={() => setFormData((prev) => ({ ...prev, resourceFiles: prev.resourceFiles.filter((_, itemIndex) => itemIndex !== index) }))}>Remove</button></div>)}
        <small className="text-gray-500">PDF, Word, Excel, PowerPoint, text, or image · up to 10 MB each</small>
      </fieldset>

      {/* DESCRIPTION */}
      <div>
        <label htmlFor="create-description">
          Description
        </label>

        <div className="relative">
          <input
            id="create-description"
            name="description"
            value={formData.description}
            onChange={handleChange}
            placeholder="Enter description"
            className="w-full rounded-lg border px-3 py-2 pr-10"
          />

          {formData.description && (
            <button
              type="button"
              onClick={() => handleClear("description")}
              className="absolute right-3 top-1/2 -translate-y-1/2"
            >
              ×
            </button>
          )}
        </div>
      </div>

      {/* STATUS */}
      <div>
        <label htmlFor="create-task-goal">Goal</label>
        <select id="create-task-goal" name="goal" value={formData.goal} onChange={handleChange} className="w-full rounded-lg border p-2">
          <option value="">No goal</option>{goals.map((goal) => <option key={goal._id} value={goal._id}>{goal.title}</option>)}
        </select>
      </div>
      <div>
        <label htmlFor="create-task-project">Project</label>
        <select id="create-task-project" name="project" value={formData.project} onChange={handleChange} className="w-full rounded-lg border p-2">
          <option value="">No project</option>{projects.map((project) => <option key={project._id} value={project._id}>{project.title}</option>)}
        </select>
      </div>

      {/* STATUS */}
      <div>
        <label htmlFor="create-status">Status</label>

        <select
          id="create-status"
          name="status"
          value={formData.status}
          onChange={handleChange}
          className="w-full rounded-lg border p-2"
        >
          <option value="pending">Pending</option>
          <option value="in-progress">In Progress</option>
          <option value="completed">Completed</option>
          <option value="cancelled">Cancelled</option>
        </select>
      </div>

      {/* PRIORITY */}
      <div>
        <label htmlFor="create-priority">Priority</label>

        <select
          id="create-priority"
          name="priority"
          value={formData.priority}
          onChange={handleChange}
          className="w-full rounded-lg border p-2"
        >
          <option value="low">Low</option>
          <option value="medium">Medium</option>
          <option value="high">High</option>
        </select>
      </div>

      {/* DUE DATE */}
      <div>
        <label htmlFor="create-dueDate">
          Due Date
        </label>

        <input
          type="date"
          id="create-dueDate"
          name="dueDate"
          value={formData.dueDate}
          onChange={handleChange}
          className="w-full rounded-lg border p-2"
        />
      </div>

      {/* ERROR */}
      {error && (
        <p role="alert" className="text-red-500">
          {error}
        </p>
      )}

      {/* BUTTONS */}
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={loading}
          className="rounded-lg bg-blue-600 px-4 py-2 text-white disabled:opacity-50"
        >
          {loading ? "Creating..." : "Add Task"}
        </button>

        <button
          type="button"
          onClick={onCancel}
          disabled={loading}
          className="rounded-lg border px-4 py-2"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}

export default CreateTaskForm;
