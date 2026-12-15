const JOBICY_URL = "https://jobicy.com/api/jobs";

const fetchJobicyJobs = async ({ query = "", pageSize = 100 } = {}) => {
  const url = new URL(JOBICY_URL);
  url.searchParams.set("count", String(Math.min(Math.max(pageSize, 1), 100)));
  url.searchParams.set("industry", "engineering,data-science,devops-infrastructure,information-security");
  if (query.trim()) url.searchParams.set("tag", query.trim().slice(0, 140));

  const jobs = [];
  let nextCursor = null;
  let result;
  do {
    const pageUrl = new URL(url);
    if (nextCursor) pageUrl.searchParams.set("cursor", nextCursor);
    const response = await fetch(pageUrl, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(12000),
    });
    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("application/json")) throw new Error("Jobicy returned a non-JSON response");
    result = await response.json();
    if (!response.ok) throw new Error(result.message || `Jobicy API failed: ${response.status}`);
    jobs.push(...(result.jobs || []));
    nextCursor = result.nextCursor || null;
  } while (nextCursor);
  return { ...result, jobs };
};

module.exports = { fetchJobicyJobs };
