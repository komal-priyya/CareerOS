const JOBS_FORCE_URL = "https://jobsforceindia.com/api/public/v1/jobs";

const fetchJobsForceJobs = async ({ query = "", city = "", jobType = "", page = 1 } = {}) => {
  const url = new URL(JOBS_FORCE_URL);
  if (query) url.searchParams.set("q", query);
  if (city) url.searchParams.set("city", city);
  if (jobType) url.searchParams.set("job_type", jobType);
  url.searchParams.set("page", String(page));
  url.searchParams.set("per_page", "20");

  const response = await fetch(url, { headers: { Accept: "application/json" }, signal: AbortSignal.timeout(12000) });
  const contentType = response.headers.get("content-type") || "";
  if (!contentType.includes("application/json")) throw new Error("JobsForce returned a non-JSON response");
  const data = await response.json();
  if (!response.ok) throw new Error(data.error?.message || `JobsForce API failed: ${response.status}`);
  return data;
};

const fetchAllJobsForceJobs = async ({ query = "", city = "", jobType = "" } = {}) => {
  const allResults = [];
  let page = 1;
  let result;
  do {
    result = await fetchJobsForceJobs({ query, city, jobType, page });
    allResults.push(...(result.results || []));
    page = result.next_page;
  } while (result.has_more && page && page <= 10);
  return { ...result, results: allResults, has_more: Boolean(result.has_more && page > 10) };
};

module.exports = { fetchJobsForceJobs, fetchAllJobsForceJobs };
