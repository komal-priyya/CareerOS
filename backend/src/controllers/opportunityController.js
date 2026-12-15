const  Opportunity= require ( "../models/Opportunity.js");
const { fetchAllJobsForceJobs } = require("../services/jobsForceService");
const { fetchJobicyJobs } = require("../services/jobicyService");
const getOpportunities = async (req, res) => {
  try {
    const opportunities = await Opportunity.find({

         $or: [
        { addedBy: req.user._id },
        {
          visibility: "public",
          reviewStatus: "approved",
        },
      ],
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      opportunities,
    });
  } catch (error) {
      console.error("Error fetching opportunities:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch opportunities",
    });
  }
};

const createOpportunity = async (req, res) => {
  try {
    const {
      title,
      organization,
      type,
      description,
      deadline,
      applicationUrl,
      skills,
      visibility,
    } = req.body;

       if (typeof title !== "string" || !title.trim()) {
            return res.status(400).json({
                success: false,
                message: "Opportunity  title is required"
            });
          }

    const opportunity = await Opportunity.create({
      title,
      organization,
      type,
      description,
      deadline: deadline === "" ? undefined : deadline,
      applicationUrl,
      skills,
      visibility,
      addedBy: req.user._id,
      reviewStatus: "pending",
    });

    return res.status(201).json({
      message: "Opportunity created successfully",
      opportunity,
    });
  } catch (error) {
    if (error.name === "ValidationError" || error.name === "CastError") {
      return res.status(400).json({
        message: error.message,
      });
    }

    console.error("Create opportunity error:", error);

    return res.status(500).json({
      message: "Unable to create opportunity",
    });
  }
};

const updateOpportunity = async (req, res) => {
  try {
    const allowedFields = ["title", "organization", "type", "description", "deadline", "applicationUrl", "skills", "visibility", "reviewStatus"];
    const updates = Object.fromEntries(
      Object.entries(req.body).filter(([key]) => allowedFields.includes(key))
    );
    if (updates.deadline === "") updates.deadline = null;
    const opportunity = await Opportunity.findOneAndUpdate(
      { _id: req.params.id, addedBy: req.user._id },
      { $set: updates },
      { new: true, runValidators: true }
    );
    if (!opportunity) return res.status(404).json({ message: "Opportunity not found" });
    return res.json({ success: true, opportunity });
  } catch (error) {
    return res.status(400).json({ success: false, message: error.message || "Unable to update opportunity" });
  }
};

const deleteOpportunity = async (req, res) => {
  try {
    const opportunity = await Opportunity.findOneAndDelete({ _id: req.params.id, addedBy: req.user._id });
    if (!opportunity) return res.status(404).json({ message: "Opportunity not found" });
    return res.status(200).json({ success: true, message: "Opportunity deleted" });
  } catch (error) {
    return res.status(400).json({ success: false, message: "Unable to delete opportunity" });
  }
};

const getMyOpportunities = async (req, res) => {
  try {
    const opportunities = await Opportunity.find({
      addedBy: req.user._id,
    }).sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      opportunities,
    });
  } catch (error) {
    console.error("Error fetching my opportunities:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your opportunities",
    });
  }
};

const discoverOpportunities = async (req, res) => {
  try {
    const { q, city, job_type: jobType, page, source = "jobsforce" } = req.query;
    if (source === "jobicy") {
      const result = await fetchJobicyJobs({ query: q });
      const opportunities = (result.jobs || []).map((job) => ({
        externalId: String(job.id),
        title: job.jobTitle,
        organization: job.companyName,
        description: job.jobExcerpt || job.jobDescription || "",
        applicationUrl: job.url,
        sourceUrl: job.url,
        source: "Jobicy",
        location: job.jobGeo || "Remote",
        type: Array.isArray(job.jobType) ? job.jobType.join(", ") : job.jobType || "other",
        workMode: "Remote",
        salary: job.annualSalaryMin || job.annualSalaryMax ? `${job.salaryCurrency || ""} ${job.annualSalaryMin || ""}${job.annualSalaryMin && job.annualSalaryMax ? "–" : ""}${job.annualSalaryMax || ""} ${job.salaryPeriod || "annual"}`.trim() : null,
        postedAt: job.pubDate || null,
        deadline: null,
        experience: job.jobLevel || null,
        fresherFriendly: ["entry-level", "junior"].includes(String(job.jobLevel || "").toLowerCase()),
      }));
      return res.status(200).json({ success: true, source: "Jobicy", opportunities, total: result.jobCount || opportunities.length, nextCursor: result.nextCursor || null });
    }

    const result = await fetchAllJobsForceJobs({ query: q, city, jobType });
    const opportunities = result.results.map((job) => ({
      externalId: job.id,
      title: job.title,
      organization: job.hiring.display,
      description: job.summary,
      applicationUrl: job.apply_url,
      sourceUrl: job.url,
      source: "JobsForce India",
      location: [job.location.city, job.location.state].filter(Boolean).join(", ") || (job.location.remote ? "Remote" : "India"),
      type: job.job_type || "other",
      workMode: job.work_mode,
      salary: job.salary?.label || null,
      postedAt: job.posted_date,
      deadline: job.valid_through,
      experience: job.experience?.label || null,
      fresherFriendly: job.experience?.fresher_friendly || false,
    }));

    return res.status(200).json({
      success: true,
      opportunities,
      total: result.total,
      page: result.page,
      hasMore: result.has_more,
      nextPage: result.next_page,
      notes: result.notes,
      browseUrl: result.browse_url,
    });
  } catch (error) {
    console.error("Discover opportunities error:", error);

    return res.status(502).json({
      success: false,
      message: error.message || "Unable to fetch opportunities right now",
    });
  }
};


module.exports = { createOpportunity, updateOpportunity, deleteOpportunity, getOpportunities, getMyOpportunities, discoverOpportunities };
