import express from "express";
import pool from "../db.js";
import { auditSecurity } from "../mid/audit.js";

const router = express.Router();

/**
 * Validate that the user_id in request matches authenticated user
 */
function validateUserOwnership(req, res, requestedUserId) {
  const authenticatedUserId = req.auth?.userId;
  
  if (!authenticatedUserId) {
    return res.status(401).json({ error: 'Unauthorized: No authenticated user' });
  }

  const authIdStr = String(authenticatedUserId);
  const reqIdStr = String(requestedUserId);

  if (authIdStr !== reqIdStr) {
    auditSecurity(req, "forbidden_resource_access", {
      resource: "debts",
      authUserId: authIdStr,
      requestedUserId: reqIdStr,
    });
    return res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
  }

  return null; // Validation passed
}

function getEffectiveUserId(req, res, payloadUserId) {
  const authenticatedUserId = req.auth?.userId;

  if (!authenticatedUserId) {
    res.status(401).json({ error: 'Unauthorized: No authenticated user' });
    return null;
  }

  const authIdStr = String(authenticatedUserId);

  if (payloadUserId !== undefined && payloadUserId !== null && String(payloadUserId) !== authIdStr) {
    auditSecurity(req, "forbidden_write_access", {
      resource: "debts",
      authUserId: authIdStr,
      payloadUserId: String(payloadUserId),
    });
    res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
    return null;
  }

  return authIdStr;
}

// Get debt summary - specific route first
router.get("/summary/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    const result = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'owed_to_me' AND is_settled = false THEN amount ELSE 0 END), 0) as total_owed_to_me,
        COALESCE(SUM(CASE WHEN type = 'i_owe' AND is_settled = false THEN amount ELSE 0 END), 0) as total_i_owe,
        COALESCE(SUM(CASE WHEN is_settled = false THEN amount ELSE 0 END), 0) as total_unsettled,
        COUNT(CASE WHEN is_settled = false THEN 1 END) as unsettled_count
      FROM debts WHERE user_id = $1`,
      [userId]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching debt summary:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all debts for a user - generic route second
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    
    const { type, is_settled } = req.query;
    
    let sql = "SELECT * FROM debts WHERE user_id = $1";
    const params = [userId];
    
    if (type) {
      params.push(type);
      sql += ` AND type = $${params.length}`;
    }
    
    if (is_settled !== undefined) {
      params.push(is_settled === 'true');
      sql += ` AND is_settled = $${params.length}`;
    }
    
    sql += " ORDER BY due_date ASC NULLS LAST, created_at DESC";
    
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching debts:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get debt summary

// Create a new debt
router.post("/", async (req, res) => {
  try {
    const { user_id, person_name, amount, type, description, due_date } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    if (!person_name || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid person_name or amount" });
    }
    
    if (!type || !['i_owe', 'owed_to_me'].includes(type)) {
      return res.status(400).json({ error: "Invalid debt type" });
    }
    
    const result = await pool.query(
      `INSERT INTO debts (user_id, person_name, amount, type, description, due_date) 
      VALUES ($1, $2, $3, $4, $5, $6) 
      RETURNING *`,
      [effectiveUserId, person_name, parseFloat(amount), type, description, due_date]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
      console.error("❌ Error creating debt:", err);
      res.status(500).json({ error: "Server error" });
  }
});

  // Update a debt
  router.put("/:id", async (req, res) => {
  try {
      const { id } = req.params;
      const { user_id, person_name, amount, type, description, due_date, is_settled } = req.body;

      const effectiveUserId = getEffectiveUserId(req, res, user_id);
      if (!effectiveUserId) return;
    
      if (!person_name || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
        return res.status(400).json({ error: "Invalid person_name or amount" });
      }
    
      const settled_date = is_settled && is_settled !== false ? new Date().toISOString().split('T')[0] : null;
    
      const result = await pool.query(
        `UPDATE debts 
        SET person_name = $1, amount = $2, type = $3, description = $4, 
            due_date = $5, is_settled = $6, settled_date = $7, updated_at = CURRENT_TIMESTAMP 
        WHERE id = $8 AND user_id = $9
        RETURNING *`,
        [person_name, amount, type, description, due_date, is_settled, settled_date, id, effectiveUserId]
      );
    
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Debt not found" });
      }
    
      res.status(200).json(result.rows[0]);
  } catch (err) {
      console.error("❌ Error updating debt:", err);
    res.status(500).json({ error: "Server error" });
  }
});

  // Mark debt as settled
  router.patch("/:id/settle", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
      const result = await pool.query(
        "UPDATE debts SET is_settled = true, settled_date = CURRENT_DATE, updated_at = CURRENT_TIMESTAMP WHERE id = $1 AND user_id = $2 RETURNING *",
        [id, effectiveUserId]
      );
    
      if (result.rows.length === 0) {
        return res.status(404).json({ error: "Debt not found" });
      }
    
      res.json(result.rows[0]);
  } catch (err) {
      console.error("❌ Error settling debt:", err);
    res.status(500).json({ error: "Server error" });
  }
});

  // Delete a debt
  router.delete("/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const { user_id } = req.body;

      const effectiveUserId = getEffectiveUserId(req, res, user_id);
      if (!effectiveUserId) return;
    
      const result = await pool.query("DELETE FROM debts WHERE id = $1 AND user_id = $2", [id, effectiveUserId]);
    
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Debt not found" });
      }
    
      res.status(200).json({ message: "Debt deleted" });
    } catch (err) {
      console.error("❌ Error deleting debt:", err);
      res.status(500).json({ error: "Server error" });
    }
  });

export default router;
