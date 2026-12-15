import { useState } from "react";

const CreateOpportunityForm = ({ onCreated }) => {
  const [form, setForm] = useState({
    title: "",
    organization: "",
    type: "internship",
    deadline: "",
    applicationUrl: "",
    visibility: "private",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const handleChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();

    if (saving) return;

    setSaving(true);
    setError("");

    try {
      const response = await fetch(
        "http://localhost:5000/api/opportunities/create",
        {
          method: "POST",
          credentials: "include",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(form),
        }
      );

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.includes("application/json")) {
        const responseText = await response.text();
        throw new Error(
          `The server returned a non-JSON response (${response.status}). Check that the backend is running at http://localhost:5000. ${responseText.slice(0, 120)}`
        );
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Failed to create opportunity");
      }

      onCreated(data.opportunity);

      setForm({
        title: "",
        organization: "",
        type: "internship",
        deadline: "",
        applicationUrl: "",
        visibility: "private",
      });
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form className="opportunity-form" onSubmit={handleSubmit}>
      <h2>Add opportunity</h2>

      <fieldset disabled={saving}>
        <label>
          Title
          <input
            name="title"
            value={form.title}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Organization
          <input
            name="organization"
            value={form.organization}
            onChange={handleChange}
            required
          />
        </label>

        <label>
          Type
          <select name="type" value={form.type} onChange={handleChange}>
            <option value="internship">Internship</option>
            <option value="hackathon">Hackathon</option>
            <option value="fellowship">Fellowship</option>
            <option value="competition">Competition</option>
            <option value="other">Other</option>
          </select>
        </label>

        <label>
          Application URL
          <input
            type="url"
            name="applicationUrl"
            value={form.applicationUrl}
            onChange={handleChange}
            placeholder="https://example.com/apply"
            required
          />
        </label>

        <label>
          Deadline
          <input type="date" name="deadline" value={form.deadline} onChange={handleChange} />
        </label>

        <label>
          Visibility
          <select
            name="visibility"
            value={form.visibility}
            onChange={handleChange}
          >
            <option value="private">Private, only me</option>
            <option value="public">Submit for public sharing</option>
          </select>
        </label>

        {form.visibility === "public" && (
          <p>This opportunity will appear publicly after approval.</p>
        )}

        <button type="submit">
          {saving ? "Saving..." : "Add opportunity"}
        </button>
      </fieldset>

      {error && <p role="alert">{error}</p>}
    </form>
  );
};

export default CreateOpportunityForm;
