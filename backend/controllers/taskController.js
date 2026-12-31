

const pool = require("../config/db");

// CREATE TASK
const createTask = async (req, res) => {
  try {
    const { title, category, priority, status, due_date } = req.body;

    if (!title || !title.trim()) {
      return res.status(400).json({
        message: "Task title is required"
      });
    }

    const result = await pool.query(
      `INSERT INTO tasks
       (user_id, title, category, priority, status, due_date)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING *`,
      [
        req.user.id,
        title.trim(),
        category || "General",
        priority || "Medium",
        status || "Pending",
        due_date || null
      ]
    );

    res.status(201).json({
      message: "Task created successfully",
      task: result.rows[0]
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to create task"
    });
  }
};

// GET ALL TASKS
const getTasks = async (req, res) => {
  try {
    const result = await pool.query(
      `SELECT * FROM tasks
       WHERE user_id = $1
       ORDER BY created_at DESC`,
      [req.user.id]
    );

    res.json({
      tasks: result.rows
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to fetch tasks"
    });
  }
};

// UPDATE TASK
const updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const { title, category, priority, status, due_date } = req.body;

    if (title !== undefined && !title.trim()) {
      return res.status(400).json({
        message: "Task title cannot be empty"
      });
    }

    const result = await pool.query(
      `UPDATE tasks
       SET title = COALESCE($1, title),
           category = COALESCE($2, category),
           priority = COALESCE($3, priority),
           status = COALESCE($4, status),
           due_date = COALESCE($5, due_date)
       WHERE id = $6 AND user_id = $7
       RETURNING *`,
      [
        title === undefined ? null : title.trim(),
        category,
        priority,
        status,
        due_date,
        id,
        req.user.id
      ]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    res.json({
      message: "Task updated successfully",
      task: result.rows[0]
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to update task"
    });
  }
};

// DELETE TASK
const deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `DELETE FROM tasks
       WHERE id = $1 AND user_id = $2
       RETURNING *`,
      [id, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "Task not found"
      });
    }

    res.json({
      message: "Task deleted successfully"
    });

  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: "Unable to delete task"
    });
  }
};

// EXPORT ALL FUNCTIONS
module.exports = {
  createTask,
  getTasks,
  updateTask,
  deleteTask
};
