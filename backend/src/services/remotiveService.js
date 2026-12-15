
const REMOTIVE_URL =
  "https://remotive.com/api/remote-jobs?category=software-dev&limit=10";

const fetchRemotiveJobs = async () => {
  const response = await fetch(REMOTIVE_URL);

  if (!response.ok) {
    throw new Error(`Remotive API failed: ${response.status}`);
  }

  const data = await response.json();

  return data.jobs;
};

module.exports = { fetchRemotiveJobs };
