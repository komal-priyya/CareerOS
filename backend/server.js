const path = require("path");
require("dotenv").config({ path: path.join(__dirname, ".env") });
const express = require("express");
const cors = require("cors");
const connectDB = require("./src/db/db");
const authRoutes = require("./src/routes/authRoutes.js");
const cookieParser = require("cookie-parser");
const app = express();

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:5173",
    credentials: true,
  })
);
app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

app.get("/test", (req, res) => {
  res.json({
    message: "server is working",
  });
});

app.use((req, res, next) => {
  console.log("REQUEST:", req.method, req.path);
  next();
});
app.use("/api/auth", authRoutes);

const startServer = async () => {
  try {
    await connectDB();
    app.listen(5000, () => {
      console.log("Server running on port 5000");
    });
  } catch {
    console.error("Server startup failed. Check the backend environment and database access.");
    process.exit(1);
  }
};

startServer();
