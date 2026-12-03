const express = require("express");
const db = require("../config/db");
const router = express.Router();

// GET /api/users - list team members for the assignee dropdown
router.get("/", async (req, res, next) => {
  try {
    const [users] = await db.query(
      "SELECT id, name, email FROM users ORDER BY name"
    );
    res.json(users);
  } catch (err) { next(err); }
});

module.exports = router;
