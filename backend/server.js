require("dotenv").config();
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

const path = require("path");
const app = express();

app.use(
  cors({
    origin: "http://localhost:5173",
    credentials:true
  })
);
app.use(express.json());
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
start();
