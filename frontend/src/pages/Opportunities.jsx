import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import "./Opportunities.css";


async function loadDiscoverJobs({ source, query, city, type }) {
  const params = new URLSearchParams();
  if (query.trim()) params.set("q", query.trim());
  if (source === "jobsforce" && city.trim()) params.set("city", city.trim());
  if (source === "jobsforce" && type) params.set("job_type", type);
  params.set("source", source);
  const response = await fetch(`http://localhost:5000/api/opportunities/discover?${params}`, { credentials: "include" });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Failed to fetch discover jobs");
  }

  const data = await response.json();
  return data.opportunities;
}

const Opportunities = () => {
const location = useLocation();
const [discoverJobs, setDiscoverJobs] = useState([]);
const [discoverLoading, setDiscoverLoading] = useState(true);
const [discoverError, setDiscoverError] = useState("");
const [discoverQuery, setDiscoverQuery] = useState("");
const [discoverCity, setDiscoverCity] = useState("");
const [discoverType, setDiscoverType] = useState("");
const [discoverSource, setDiscoverSource] = useState("jobsforce");
const [savedJobs, setSavedJobs] = useState(() => {
  try { return JSON.parse(localStorage.getItem("careeros:saved-opportunities") || "[]"); } catch { return []; }
});
const [showSavedJobs, setShowSavedJobs] = useState(false);

  const [opportunities, setOpportunities] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [editingId, setEditingId] = useState(null);
  const [editForm, setEditForm] = useState({});
  const [actionError, setActionError] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [livePage, setLivePage] = useState(1);
  const livePageSize = 9;
  const [notice] = useState(location.state?.created ? "Opportunity created successfully." : "");

  const toggleSavedJob = (job) => {
    setSavedJobs((previous) => {
      const exists = previous.some((saved) => saved.externalId === job.externalId && saved.source === job.source);
      const next = exists ? previous.filter((saved) => !(saved.externalId === job.externalId && saved.source === job.source)) : [{ ...job, savedAt: new Date().toISOString() }, ...previous];
      localStorage.setItem("careeros:saved-opportunities", JSON.stringify(next));
      return next;
    });
  };

  const updateOpportunity = async (id, updates) => {
    const response = await fetch(`http://localhost:5000/api/opportunities/${id}`, {
      method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(updates),
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to update opportunity");
    setOpportunities((previous) => previous.map((item) => item._id === id ? data.opportunity : item));
    return data.opportunity;
  };

  const deleteOpportunity = async (id) => {
    if (!window.confirm("Delete this opportunity?")) return;
    try {
      const response = await fetch(`http://localhost:5000/api/opportunities/${id}`, { method: "DELETE", credentials: "include" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.message || "Unable to delete opportunity");
      setOpportunities((previous) => previous.filter((item) => item._id !== id));
    } catch (requestError) { setActionError(requestError.message); }
  };

  useEffect(() => {
    const fetchOpportunities = async () => {
      try {
        const response = await fetch(
          "http://localhost:5000/api/opportunities",
          {
            credentials: "include",
          }
        );

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.message || "Failed to fetch opportunities");
        }

        setOpportunities(data.opportunities);
      } catch (error) {
        setError(error.message);
      } finally {
        setLoading(false);
      }
    };

    fetchOpportunities();
  }, []);


const fetchDiscoverJobs = async ({ source = discoverSource, query = discoverQuery, city = discoverCity, type = discoverType } = {}) => {
    setDiscoverLoading(true);
    setDiscoverError("");
    setDiscoverJobs([]);
    setLivePage(1);
    try {
      setDiscoverJobs(await loadDiscoverJobs({ source, query, city, type }));
    } catch (error) {
      setDiscoverError(error.message || "Unable to load live opportunities");
    } finally {
      setDiscoverLoading(false);
    }
  };

useEffect(() => {
  let cancelled = false;
  loadDiscoverJobs({ source: 'jobsforce', query: '', city: '', type: '' })
    .then((jobs) => { if (!cancelled) setDiscoverJobs(jobs); })
    .catch((error) => { if (!cancelled) setDiscoverError(error.message || 'Unable to load live opportunities'); })
    .finally(() => { if (!cancelled) setDiscoverLoading(false); });
  return () => { cancelled = true; };
}, []);


  if (loading) {
    return <p>Loading opportunities...</p>;
  }

  if (error) {
    return <p role="alert">{error}</p>;
  }

  const filteredOpportunities = statusFilter === "all"
    ? opportunities
    : opportunities.filter((opportunity) => opportunity.reviewStatus === statusFilter);
  const jobsToDisplay = showSavedJobs ? savedJobs : discoverJobs;
  const displayPageCount = Math.max(1, Math.ceil(jobsToDisplay.length / livePageSize));
  const visibleDiscoverJobs = jobsToDisplay.slice((livePage - 1) * livePageSize, livePage * livePageSize);

  return (
    <div className="opportunities-page">
      <header className="opportunity-hero"><div className="opportunity-hero-copy"><span className="opportunity-eyebrow">Your next step starts here</span><h1>Find your opportunity</h1><p>Search current openings across India, or save an opportunity you found somewhere else.</p><div className="opportunity-hero-actions"><a href="#live-opportunities">Explore live listings <span aria-hidden="true">↓</span></a><Link to="/opportunities/create">＋ Add an opportunity</Link></div></div><div className="opportunity-hero-art" aria-hidden="true"><span>✦</span><strong>Make<br />your move.</strong><i>↗</i></div></header>
      {notice && <p className="opportunity-success" role="status">{notice}</p>}

      <section className="my-opportunities-section" id="my-opportunities"><div className="opportunity-section-heading"><div><span className="opportunity-eyebrow">Your personal list</span><h2>My opportunities</h2><p>Opportunities you added yourself. Edit, remove, or update their review status here.</p></div><Link className="opportunity-create-link" to="/opportunities/create">＋ Add opportunity</Link></div>
      <label className="opportunity-filter">Filter by review status
        <select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)}>
          <option value="all">All statuses</option>
          <option value="approved">Approved</option>
          <option value="rejected">Rejected</option>
          <option value="pending">Pending</option>
        </select>
      </label>
      <div className="review-status-help"><span><i className="pending-dot" /> Pending <small>Waiting for review</small></span><span><i className="approved-dot" /> Approved <small>Ready to share</small></span><span><i className="rejected-dot" /> Rejected <small>Not approved</small></span></div>
      {actionError && <p role="alert">{actionError}</p>}
      <div className="opportunity-grid">{filteredOpportunities.length === 0 ? (
        <div className="opportunity-empty"><span aria-hidden="true">✧</span><h3>{opportunities.length ? "No matches for this status" : "Your list is ready to grow"}</h3><p>{opportunities.length ? "Choose another status filter to see your opportunities." : "Add an opportunity you found, or discover current listings below."}</p>{!opportunities.length && <Link to="/opportunities/create">＋ Add your first opportunity</Link>}</div>
      ) : (
        filteredOpportunities.map((opportunity) => (
          <article className={`opportunity-card${editingId === opportunity._id ? " is-editing" : ""}`} key={opportunity._id}>
            {editingId === opportunity._id ? <>
              <label>Title<input value={editForm.title || ""} onChange={(event) => setEditForm({ ...editForm, title: event.target.value })} /></label>
              <label>Organization<input value={editForm.organization || ""} onChange={(event) => setEditForm({ ...editForm, organization: event.target.value })} /></label>
              <label>Type<select value={editForm.type || "internship"} onChange={(event) => setEditForm({ ...editForm, type: event.target.value })}><option value="internship">Internship</option><option value="hackathon">Hackathon</option><option value="fellowship">Fellowship</option><option value="competition">Competition</option><option value="other">Other</option></select></label>
              <label>Description<textarea value={editForm.description || ""} onChange={(event) => setEditForm({ ...editForm, description: event.target.value })} /></label>
              <label>Application URL<input type="url" value={editForm.applicationUrl || ""} onChange={(event) => setEditForm({ ...editForm, applicationUrl: event.target.value })} /></label>
              <label>Deadline<input type="date" value={editForm.deadline || ""} onChange={(event) => setEditForm({ ...editForm, deadline: event.target.value })} /></label>
              <label>Visibility<select value={editForm.visibility || "private"} onChange={(event) => setEditForm({ ...editForm, visibility: event.target.value })}><option value="private">Private</option><option value="public">Public</option></select></label>
              <div className="opportunity-actions"><button className="opportunity-button primary" onClick={async () => { try { await updateOpportunity(opportunity._id, editForm); setEditingId(null); } catch (requestError) { setActionError(requestError.message); } }}>Save changes</button><button className="opportunity-button" onClick={() => setEditingId(null)}>Cancel</button></div>
            </> : <>
              <h2>{opportunity.title}</h2><p>{opportunity.organization}</p><p>Type: {opportunity.type}</p><p>{opportunity.description}</p>
              {opportunity.deadline && <p>Deadline: {new Date(opportunity.deadline).toLocaleDateString("en-IN")}</p>}
              <div className="opportunity-card-meta"><span className={`opportunity-status ${opportunity.reviewStatus}`}>{opportunity.reviewStatus}</span><span>{opportunity.visibility}</span></div>
              <label className="opportunity-status-control">Review status<select value={opportunity.reviewStatus} onChange={async (event) => { try { await updateOpportunity(opportunity._id, { reviewStatus: event.target.value }); } catch (requestError) { setActionError(requestError.message); } }}><option value="pending">Pending</option><option value="approved">Approved</option><option value="rejected">Rejected</option></select></label>
              <a href={opportunity.applicationUrl} target="_blank" rel="noopener noreferrer">View opportunity / Apply</a>
              <div className="opportunity-actions"><button className="opportunity-button" onClick={() => { setEditingId(opportunity._id); setEditForm({ ...opportunity, deadline: opportunity.deadline ? new Date(opportunity.deadline).toISOString().slice(0, 10) : "" }); }}>Edit</button><button className="opportunity-button danger" onClick={() => deleteOpportunity(opportunity._id)}>Delete</button></div>
            </>}
          </article>
        ))
      )}</div></section>

      <section className="discover-section" id="live-opportunities">
        <div className="opportunity-section-heading"><div><span className="opportunity-eyebrow">Updated from external sources</span><h2>Live opportunities</h2><p>Choose a source, search current openings, then follow the source link to review details and apply.</p></div><div className="live-section-actions"><button type="button" className={`saved-jobs-toggle${showSavedJobs ? " active" : ""}`} aria-pressed={showSavedJobs} onClick={() => { setShowSavedJobs(true); setLivePage(1); }}><span aria-hidden="true">♡</span> Saved <b>{savedJobs.length}</b></button><button className={`opportunity-button refresh-button${!showSavedJobs ? " active" : ""}`} type="button" onClick={() => { setShowSavedJobs(false); fetchDiscoverJobs(); }} disabled={discoverLoading}><span aria-hidden="true">↻</span> {discoverLoading ? "Refreshing…" : "Live listings"}</button></div></div>
        <div className="source-switcher" role="group" aria-label="Choose job source"><button type="button" className={discoverSource === "jobsforce" && !showSavedJobs ? "active" : ""} aria-pressed={discoverSource === "jobsforce" && !showSavedJobs} onClick={() => { setDiscoverSource("jobsforce"); setShowSavedJobs(false); setDiscoverQuery(""); setDiscoverCity(""); setDiscoverType(""); fetchDiscoverJobs({ source: "jobsforce", query: "", city: "", type: "" }); }}>JobsForce India <small>India roles</small></button><button type="button" className={discoverSource === "jobicy" && !showSavedJobs ? "active" : ""} aria-pressed={discoverSource === "jobicy" && !showSavedJobs} onClick={() => { setDiscoverSource("jobicy"); setShowSavedJobs(false); setDiscoverQuery(""); setDiscoverCity(""); setDiscoverType(""); fetchDiscoverJobs({ source: "jobicy", query: "", city: "", type: "" }); }}>Jobicy <small>Remote tech roles</small></button></div>
        {!showSavedJobs && <form className="discover-filters" onSubmit={(event) => { event.preventDefault(); setLivePage(1); fetchDiscoverJobs(); }}>
          <label>Role or skill<input value={discoverQuery} onChange={(event) => setDiscoverQuery(event.target.value)} placeholder={discoverSource === "jobicy" ? "e.g. full stack, React, Python" : "e.g. frontend developer"} /></label>
          {discoverSource === "jobsforce" && <label>City<input value={discoverCity} onChange={(event) => setDiscoverCity(event.target.value)} placeholder="e.g. Bengaluru" /></label>}
          {discoverSource === "jobsforce" && <label>Opportunity type<select value={discoverType} onChange={(event) => setDiscoverType(event.target.value)}><option value="">All types</option><option value="internship">Internship</option><option value="full-time">Full-time</option><option value="part-time">Part-time</option><option value="contract">Contract</option><option value="temporary">Temporary</option></select></label>}
          <button className="opportunity-button primary" type="submit" disabled={discoverLoading}>Search</button>
        </form>}
        {!showSavedJobs && discoverError && <p className="discover-error" role="alert">{discoverError}</p>}
        <p className="live-results-count">{showSavedJobs ? `${jobsToDisplay.length} saved ${jobsToDisplay.length === 1 ? "listing" : "listings"} · page ${livePage} of ${displayPageCount}` : discoverJobs.length ? `${discoverJobs.length} listings · page ${livePage} of ${displayPageCount}` : ""}</p>
        <div className="opportunity-grid discover-grid">{discoverLoading && discoverJobs.length === 0 && !showSavedJobs ? <p>Loading live listings…</p> : jobsToDisplay.length === 0 ? <div className="opportunity-empty"><span aria-hidden="true">♡</span><h3>{showSavedJobs ? "No saved listings yet" : "No live listings found"}</h3><p>{showSavedJobs ? "Save interesting jobs with the heart button and find them here later." : "Try changing your filters or refresh the listings."}</p></div> : visibleDiscoverJobs.map((job) => {
          const isSaved = savedJobs.some((saved) => saved.externalId === job.externalId && saved.source === job.source);
          return <article className="job-card" key={`${job.source}-${job.externalId}`}>
          <div className="job-card__top"><span className="job-card__source">{job.source}</span>{job.postedAt && <time className="job-card__posted">{new Date(job.postedAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</time>}</div>
          <div className="job-card__main"><span className="job-card__logo" aria-hidden="true">{(job.organization || "?").trim().charAt(0).toUpperCase()}</span><div className="job-card__heading"><h3 className="job-card__title">{job.title}</h3><p className="job-card__company">{job.organization}</p></div></div>
          <ul className="job-card__tags">{[job.type, job.location, job.workMode, job.experience].filter(Boolean).map((tag, index) => <li className={index === 3 ? "job-card__tag--level" : ""} key={tag}>{tag}</li>)}{job.fresherFriendly && <li className="job-card__tag--level">Fresher friendly</li>}</ul>
          {job.salary && <p className="discover-salary">{job.salary}</p>}{job.deadline && <p className="discover-detail">Apply by {new Date(job.deadline).toLocaleDateString("en-IN")}</p>}
          <p className="job-card__desc">{job.description}</p><footer className="job-card__foot"><a className="job-card__details" href={job.sourceUrl} target="_blank" rel="noopener noreferrer">View details</a><div className="job-card__actions"><button type="button" className={`job-card__save${isSaved ? " is-saved" : ""}`} aria-pressed={isSaved} onClick={() => toggleSavedJob(job)}>{isSaved ? "♥ Saved" : "♡ Save"}</button><a className="job-card__apply" href={job.applicationUrl} target="_blank" rel="noopener noreferrer">Apply <span aria-hidden="true">↗</span></a></div></footer>
        </article>})}</div>
        {displayPageCount > 1 && <nav className="opportunity-pagination" aria-label="Live opportunity pages"><button type="button" disabled={livePage === 1} onClick={() => setLivePage((page) => Math.max(1, page - 1))}>← Previous</button><span>Page {livePage} of {displayPageCount}</span><button type="button" disabled={livePage === displayPageCount} onClick={() => setLivePage((page) => Math.min(displayPageCount, page + 1))}>Next →</button></nav>}
      </section>
    </div>
  );
};

export default Opportunities;
