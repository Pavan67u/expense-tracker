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
      resource: "budgets",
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
      resource: "budgets",
      authUserId: authIdStr,
      payloadUserId: String(payloadUserId),
    });
    res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
    return null;
  }

  return authIdStr;
}

// Get budget status (spending vs budget) - specific route first
router.get("/status/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    const { period = 'monthly' } = req.query;
    
    const startDateExpr = period === 'weekly'
      ? "DATE_TRUNC('week', CURRENT_DATE)"
      : period === 'yearly'
        ? "DATE_TRUNC('year', CURRENT_DATE)"
        : "DATE_TRUNC('month', CURRENT_DATE)";

    const endDateExpr = period === 'weekly'
      ? "DATE_TRUNC('week', CURRENT_DATE) + INTERVAL '6 days'"
      : period === 'yearly'
        ? "(DATE_TRUNC('year', CURRENT_DATE) + INTERVAL '1 year - 1 day')"
        : "(DATE_TRUNC('month', CURRENT_DATE) + INTERVAL '1 month - 1 day')";

    const dateFilter = `transaction_date BETWEEN ${startDateExpr} AND ${endDateExpr}`;

    const result = await pool.query(
      `SELECT 
        b.id,
        b.category,
        b.amount as budget_amount,
        b.period,
        COALESCE(SUM(t.amount), 0) as spent_amount,
        b.amount - COALESCE(SUM(t.amount), 0) as remaining,
        CASE 
          WHEN b.amount > 0 THEN (COALESCE(SUM(t.amount), 0) / b.amount * 100)
          ELSE 0 
        END as percentage_used,
        ${startDateExpr} as period_start,
        ${endDateExpr} as period_end,
        EXTRACT(DAY FROM (${endDateExpr} - ${startDateExpr})) + 1 as days_total,
        GREATEST(1, EXTRACT(DAY FROM (CURRENT_DATE - ${startDateExpr})) + 1) as days_elapsed
      FROM budgets b
      LEFT JOIN transactions t ON b.category = t.category 
        AND t.user_id = b.user_id 
        AND t.type = 'expense'
        AND ${dateFilter}
      WHERE b.user_id = $1 AND b.period = $2
      GROUP BY b.id, b.category, b.amount, b.period
      ORDER BY percentage_used DESC`,
      [userId, period]
    );
    
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching budget status:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all budgets for a user - generic route second
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    
    const result = await pool.query(
      "SELECT * FROM budgets WHERE user_id = $1 ORDER BY category",
      [userId]
    );
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching budgets:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Create a new budget
router.post("/", async (req, res) => {
  try {
    const { user_id, category, amount, period } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    if (!category || !amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid category or amount" });
    }
    
    const result = await pool.query(
      `INSERT INTO budgets (user_id, category, amount, period) 
      VALUES ($1, $2, $3, $4) 
      ON CONFLICT (user_id, category, period) 
      DO UPDATE SET amount = $3, updated_at = CURRENT_TIMESTAMP
      RETURNING *`,
      [effectiveUserId, category, parseFloat(amount), period || 'monthly']
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error creating budget:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update a budget
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, amount, period } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      return res.status(400).json({ error: "Invalid amount" });
    }
    
    const result = await pool.query(
      "UPDATE budgets SET amount = $1, period = $2, updated_at = CURRENT_TIMESTAMP WHERE id = $3 AND user_id = $4 RETURNING *",
      [parseFloat(amount), period, id, effectiveUserId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Budget not found" });
    }
    
    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error updating budget:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Delete a budget
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query("DELETE FROM budgets WHERE id = $1 AND user_id = $2", [id, effectiveUserId]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Budget not found" });
    }
    
    res.status(200).json({ message: "Budget deleted" });
  } catch (err) {
    console.error("❌ Error deleting budget:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
