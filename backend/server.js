const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());

const authRoutes = require("./route/authRoutes");
const taskRoutes = require("./route/taskRoutes");

app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);

const pool = require("./config/db");

app.get("/", (req, res) => {
  res.send("TaskFlow Backend is running!");
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`TaskFlow backend running on port ${PORT}`);
});