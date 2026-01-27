import express from "express";
import pool from "../db.js";

const router = express.Router();

// Get user preferences
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      "SELECT * FROM user_preferences WHERE user_id = $1",
      [userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Preferences not found" });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching preferences:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update user preferences
router.put("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { theme, currency } = req.body;
    
    if (theme && !['light', 'dark'].includes(theme)) {
      return res.status(400).json({ error: "Invalid theme" });
    }
    
    if (currency && typeof currency !== 'string') {
      return res.status(400).json({ error: "Invalid currency" });
    }
    
    const result = await pool.query(
      `INSERT INTO user_preferences (user_id, theme, currency) 
      VALUES ($1, $2, $3) 
      ON CONFLICT (user_id) 
      DO UPDATE SET theme = COALESCE($2, user_preferences.theme), 
                    currency = COALESCE($3, user_preferences.currency),
                    updated_at = CURRENT_TIMESTAMP
      RETURNING *`,
      [userId, theme, currency]
    );
    
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error updating preferences:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
