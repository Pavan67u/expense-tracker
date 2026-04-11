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
      resource: "bills",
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
      resource: "bills",
      authUserId: authIdStr,
      payloadUserId: String(payloadUserId),
    });
    res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
    return null;
  }

  return authIdStr;
}

// Get upcoming bills (due in next 7 days) - specific route first
router.get("/upcoming/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    const result = await pool.query(
      `SELECT * FROM bill_reminders 
      WHERE user_id = $1 
        AND is_paid = false 
        AND due_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days'
      ORDER BY due_date ASC`,
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching upcoming bills:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all bill reminders for a user - generic route second
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    
    const { upcoming } = req.query;
    
    let sql = "SELECT * FROM bill_reminders WHERE user_id = $1";
    const params = [userId];
    
    if (upcoming === 'true') {
      sql += " AND is_paid = false AND due_date >= CURRENT_DATE";
    }
    
    sql += " ORDER BY due_date ASC, created_at DESC";
    
    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching bill reminders:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get upcoming bills (due in next 7 days)

// Create a new bill reminder
router.post("/", async (req, res) => {
  try {
    const { user_id, title, amount, due_date, category, is_recurring, recurring_frequency, reminder_days_before } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    if (!title || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid title or amount" });
    }
    
    const result = await pool.query(
      `INSERT INTO bill_reminders 
        (user_id, title, amount, due_date, category, is_recurring, recurring_frequency, reminder_days_before) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8) 
      RETURNING *`,
      [effectiveUserId, title, parseFloat(amount), due_date, category || 'Bills', is_recurring || false, recurring_frequency, reminder_days_before || 3]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error creating bill reminder:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update a bill reminder
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, title, amount, due_date, category, is_recurring, recurring_frequency, is_paid, reminder_days_before } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query(
      `UPDATE bill_reminders 
      SET title = COALESCE($1, title), 
          amount = COALESCE($2, amount), 
          due_date = COALESCE($3, due_date), 
          category = COALESCE($4, category), 
          is_recurring = COALESCE($5, is_recurring), 
          recurring_frequency = COALESCE($6, recurring_frequency), 
          is_paid = COALESCE($7, is_paid), 
          reminder_days_before = COALESCE($8, reminder_days_before)
      WHERE id = $9 AND user_id = $10
      RETURNING *`,
      [title, amount, due_date, category, is_recurring, recurring_frequency, is_paid, reminder_days_before, id, effectiveUserId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Bill reminder not found" });
    }
    
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error updating bill reminder:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Mark bill as paid
router.patch("/:id/pay", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query(
      "UPDATE bill_reminders SET is_paid = true WHERE id = $1 AND user_id = $2 RETURNING *",
      [id, effectiveUserId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Bill reminder not found" });
    }
    
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error marking bill as paid:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Delete a bill reminder
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query("DELETE FROM bill_reminders WHERE id = $1 AND user_id = $2", [id, effectiveUserId]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Bill reminder not found" });
    }
    
    res.status(200).json({ message: "Bill reminder deleted" });
  } catch (err) {
    console.error("❌ Error deleting bill reminder:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;


