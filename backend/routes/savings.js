import express from "express";
import pool from "../db.js";

const router = express.Router();

// Get single savings goal for a user
router.get("/:userId/:goalId", async (req, res) => {
  try {
    const { userId, goalId } = req.params;
    const result = await pool.query(
      `SELECT *, 
        CASE 
          WHEN target_amount > 0 THEN (current_amount / target_amount * 100)
          ELSE 0 
        END as progress_percentage
      FROM savings_goals 
      WHERE user_id = $1 AND id = $2`,
      [userId, goalId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Savings goal not found" });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching savings goal:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all savings goals for a user
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      `SELECT *, 
        CASE 
          WHEN target_amount > 0 THEN (current_amount / target_amount * 100)
          ELSE 0 
        END as progress_percentage
      FROM savings_goals 
      WHERE user_id = $1 
      ORDER BY is_completed ASC, deadline ASC NULLS LAST`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching savings goals:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Create a new savings goal
router.post("/", async (req, res) => {
  try {
    const { user_id, title, target_amount, current_amount, deadline, description } = req.body;
    
    if (!title || !target_amount || isNaN(parseFloat(target_amount)) || parseFloat(target_amount) <= 0) {
      return res.status(400).json({ error: "Invalid title or target_amount" });
    }
    
    const amount = current_amount ? parseFloat(current_amount) : 0;
    if (isNaN(amount) || amount < 0) {
      return res.status(400).json({ error: "Invalid current_amount" });
    }
    
    const result = await pool.query(
      `INSERT INTO savings_goals (user_id, title, target_amount, current_amount, deadline, description) 
      VALUES ($1, $2, $3, $4, $5, $6) 
      RETURNING *`,
      [user_id, title, parseFloat(target_amount), amount, deadline, description]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error creating savings goal:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update a savings goal
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, title, target_amount, current_amount, deadline, description, is_completed } = req.body;
    
    const result = await pool.query(
      `UPDATE savings_goals 
      SET title = $1, target_amount = $2, current_amount = $3, deadline = $4, 
          description = $5, is_completed = $6, updated_at = CURRENT_TIMESTAMP 
      WHERE id = $7 AND user_id = $8
      RETURNING *`,
      [title, target_amount, current_amount, deadline, description, is_completed, id, user_id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Savings goal not found" });
    }
    
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error updating savings goal:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Add money to a savings goal
router.patch("/:id/add", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, amount } = req.body;
    
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    
    const result = await pool.query(
      `UPDATE savings_goals 
      SET current_amount = current_amount + $1, 
          is_completed = CASE WHEN current_amount + $1 >= target_amount THEN true ELSE is_completed END,
          updated_at = CURRENT_TIMESTAMP 
      WHERE id = $2 AND user_id = $3
      RETURNING *`,
      [parseFloat(amount), id, user_id]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Savings goal not found" });
    }
    
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error adding to savings goal:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Delete a savings goal
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;
    
    const result = await pool.query("DELETE FROM savings_goals WHERE id = $1 AND user_id = $2", [id, user_id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Savings goal not found" });
    }
    
    res.status(200).json({ message: "Savings goal deleted" });
  } catch (err) {
    console.error("❌ Error deleting savings goal:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
