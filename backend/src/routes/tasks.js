const express = require("express");
const { body, param, query } = require("express-validator");
const db = require("../config/db");
const validate = require("../middleware/validate");
const router = express.Router();

const allowedStatuses = ["To Do", "In Progress", "Completed"];
const allowedPriorities = ["Low", "Medium", "High"];

const taskSelect = `
  SELECT t.id, t.title, t.description, t.status, t.priority,
         DATE_FORMAT(t.due_date, '%Y-%m-%d') AS due_date,
         t.assignee_id, u.name AS assignee_name,
         t.created_at, t.updated_at
  FROM tasks t
  LEFT JOIN users u ON u.id = t.assignee_id
`;

router.get("/stats", async (req, res, next) => {
  try {
    const [counts] = await db.query(`
      SELECT
        COUNT(*) AS total,
        SUM(status = 'To Do') AS todo,
        SUM(status = 'In Progress') AS inProgress,
        SUM(status = 'Completed') AS completed,
        SUM(due_date < CURDATE() AND status <> 'Completed') AS overdue
      FROM tasks
    `);
    res.json(counts[0]);
  } catch (err) { next(err); }
});

router.get("/", [
  query("page").optional().isInt({ min: 1 }).toInt(),
  query("limit").optional().isInt({ min: 1, max: 100 }).toInt(),
  query("status")
  .optional({ values: "falsy" })
  .isIn(allowedStatuses)
  .withMessage("Invalid status"),
  query("priority")
  .optional({ values: "falsy" })
  .isIn(allowedPriorities)
  .withMessage("Invalid priority"),
  query("assigneeId").optional({ values: "falsy" }).isInt({ min: 1 }).toInt(),
  query("search").optional().isString().trim(),
  query("sortBy").optional().isIn(["created_at", "due_date", "title", "priority"]),
  query("order").optional().isIn(["ASC", "DESC"])
], validate, async (req, res, next) => {
  try {
    const page = req.query.page || 1;
    const limit = req.query.limit || 5;
    const offset = (page - 1) * limit;
    const conditions = [];
    const values = [];

    if (req.query.search) {
      conditions.push("t.title LIKE ?");
      values.push(`%${req.query.search}%`);
    }
    if (req.query.status) {
      conditions.push("t.status = ?");
      values.push(req.query.status);
    }
    if (req.query.priority) {
      conditions.push("t.priority = ?");
      values.push(req.query.priority);
    }
    if (req.query.assigneeId) {
      conditions.push("t.assignee_id = ?");
      values.push(req.query.assigneeId);
    }

    const where = conditions.length ? ` WHERE ${conditions.join(" AND ")}` : "";
    const sortBy = req.query.sortBy || "created_at";
    const order = req.query.order || "DESC";

    const [countRows] = await db.query(
      `SELECT COUNT(*) AS total FROM tasks t${where}`, values
    );
    const [tasks] = await db.query(
      `${taskSelect}${where} ORDER BY t.${sortBy} ${order} LIMIT ? OFFSET ?`,
      [...values, limit, offset]
    );

    res.json({
      data: tasks,
      pagination: {
        page, limit, total: countRows[0].total,
        totalPages: Math.ceil(countRows[0].total / limit)
      }
    });
  } catch (err) { next(err); }
});

router.get("/:id", [
  param("id").isInt({ min: 1 }).toInt()
], validate, async (req, res, next) => {
  try {
    const [rows] = await db.query(`${taskSelect} WHERE t.id = ?`, [req.params.id]);
    if (!rows.length) return res.status(404).json({ message: "Task not found" });
    res.json(rows[0]);
  } catch (err) { next(err); }
});

const taskRules = [
  body("title").trim().notEmpty().withMessage("Title is required")
    .isLength({ max: 150 }).withMessage("Title must be 150 characters or fewer"),
  body("description").optional({ values: "null" }).isString(),
  body("status").isIn(allowedStatuses).withMessage("Invalid status"),
  body("priority").isIn(allowedPriorities).withMessage("Invalid priority"),
  body("due_date").isISO8601().withMessage("A valid due date is required"),
  body("assignee_id").isInt({ min: 1 }).withMessage("Select a valid assignee")
];

router.post("/", taskRules, validate, async (req, res, next) => {
  try {
    const { title, description = "", status, priority, due_date, assignee_id } = req.body;
    const [user] = await db.query("SELECT id FROM users WHERE id = ?", [assignee_id]);
    if (!user.length) return res.status(400).json({ message: "Assignee does not exist" });

    const [result] = await db.query(
      `INSERT INTO tasks (title, description, status, priority, due_date, assignee_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [title, description, status, priority, due_date, assignee_id]
    );
    const [created] = await db.query(`${taskSelect} WHERE t.id = ?`, [result.insertId]);
    res.status(201).json(created[0]);
  } catch (err) { next(err); }
});

router.put("/:id", [
  param("id").isInt({ min: 1 }).toInt(),
  ...taskRules
], validate, async (req, res, next) => {
  try {
    const { title, description = "", status, priority, due_date, assignee_id } = req.body;
    const [existing] = await db.query("SELECT id FROM tasks WHERE id = ?", [req.params.id]);
    if (!existing.length) return res.status(404).json({ message: "Task not found" });
    const [user] = await db.query("SELECT id FROM users WHERE id = ?", [assignee_id]);
    if (!user.length) return res.status(400).json({ message: "Assignee does not exist" });

    await db.query(
      `UPDATE tasks SET title=?, description=?, status=?, priority=?,
       due_date=?, assignee_id=? WHERE id=?`,
      [title, description, status, priority, due_date, assignee_id, req.params.id]
    );
    const [updated] = await db.query(`${taskSelect} WHERE t.id = ?`, [req.params.id]);
    res.json(updated[0]);
  } catch (err) { next(err); }
});

router.delete("/:id", [
  param("id").isInt({ min: 1 }).toInt()
], validate, async (req, res, next) => {
  try {
    const [result] = await db.query("DELETE FROM tasks WHERE id = ?", [req.params.id]);
    if (!result.affectedRows) return res.status(404).json({ message: "Task not found" });
    res.json({ message: "Task deleted successfully" });
  } catch (err) { next(err); }
});

module.exports = router;
