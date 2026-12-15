const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const TaskRoutes= require('./src/routes/TaskRoutes.js')
const express = require("express");
const  opportunityRoutes =require ("./src/routes/opportunityRoutes.js");
const cors = require("cors");
const connectDB= require("./src/db/db");
const authRoutes= require("./src/routes/authRoutes.js");
const cookieParser = require("cookie-parser");
const interviewRoutes = require('./src/routes/interviewRoutes');
const interviewPracticeRoutes = require('./src/routes/interviewPracticeRoutes');
const knowledgeRoutes = require('./src/routes/knowledgeRoutes');
const mentorRoutes = require('./src/routes/mentorRoutes');
const applicationRoutes = require('./src/routes/applicationRoutes');
const journalRoutes = require('./src/routes/journalRoutes');
const goalRoutes = require('./src/routes/goalRoutes');
const projectRoutes = require('./src/routes/projectRoutes');

const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const app = express();

// Uploaded profile images are also displayed by the separate frontend origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: { success: false, message: "Too many authentication attempts. Please try again later." },
});

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials:true
  })
);
app.post("/api/auth/login", authLimiter);
app.post("/api/auth/register", authLimiter);
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(
  "/uploads",
  express.static(path.join(__dirname, "uploads"))
);

// app.use((req,res,next)=>{
//   console.log("REQUEST:",req.method,req.url);
//   next()
// })
app.use('/api/auth',authRoutes);

app.use('/api/tasks',TaskRoutes)
app.use("/api/opportunities", opportunityRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/interview-practice', interviewPracticeRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/mentor', mentorRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/journal', journalRoutes);
app.use('/api/goals', goalRoutes);
app.use('/api/projects', projectRoutes);

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

const start = async () => {
  await connectDB();
  app.listen(5000, () => console.log('Server running on port 5000'));
};
if (require.main === module) {
  start().catch(() => {
    console.error("Server startup failed. Check the backend environment and database access.");
    process.exit(1);
  });
}

module.exports = app;
