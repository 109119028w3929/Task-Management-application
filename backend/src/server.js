require("dotenv").config();
const express = require("express");
const cors = require("cors");
const db = require("./config/db");
const taskRoutes = require("./routes/tasks");
const userRoutes = require("./routes/users");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const app = express();
app.use(cors({ origin: "http://localhost:5173" }));
app.use(express.json());

app.get("/api/health", (req, res) => res.json({ message: "API is running" }));
app.use("/api/tasks", taskRoutes);
app.use("/api/users", userRoutes);
app.use(notFound);
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

async function start() {
  try {
    await db.query("SELECT 1");
    console.log("MySQL connected");
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  } catch (error) {
    console.error("Could not connect to MySQL:", error.message);
    process.exit(1);
  }
}
start();
