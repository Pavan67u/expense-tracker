import express from "express";
import pool from "../db.js";
import { auditSecurity } from "../mid/audit.js";

const router = express.Router();

/**
 * Validate that the user_id in request matches authenticated user
 * Prevents users from accessing other users' data
 */
function validateUserOwnership(req, res, requestedUserId) {
  const authenticatedUserId = req.auth?.userId;

  if (!authenticatedUserId) {
    return res.status(401).json({ error: 'Unauthorized: No authenticated user' });
  }

  // Convert both to strings for comparison
  const authIdStr = String(authenticatedUserId);
  const reqIdStr = String(requestedUserId);

  if (authIdStr !== reqIdStr) {
    auditSecurity(req, "forbidden_resource_access", {
      resource: "transactions",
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
      resource: "transactions",
      authUserId: authIdStr,
      payloadUserId: String(payloadUserId),
    });
    res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
    return null;
  }

  return authIdStr;
}

// Helper to resolve Clerk user id to internal user id (if present)
async function resolveUserId(userId) {
  try {
    // If userId already matches internal IDs or existing transactions, return it
    const check = await pool.query("SELECT 1 FROM transactions WHERE user_id = $1 LIMIT 1", [userId]);
    if (check.rowCount > 0) return userId;

    // Try to find a mapping in users table (clerk_id -> id)
    const res = await pool.query("SELECT id FROM users WHERE clerk_id = $1 LIMIT 1", [userId]);
    if (res.rowCount > 0) return String(res.rows[0].id);

    // Try to find a mapping in users table by ID directly
    const directRes = await pool.query("SELECT id FROM users WHERE id = $1 LIMIT 1", [userId]);
    if (directRes.rowCount > 0) return String(directRes.rows[0].id);

    // If Clerk secret is available, try to fetch the user from Clerk and match by email
    if (process.env.CLERK_SECRET_KEY) {
      try {
        const { clerkClient } = await import('@clerk/clerk-sdk-node');
        const clerkUser = await clerkClient.users.getUser(userId).catch(() => null);
        const email = clerkUser?.emailAddresses?.[0]?.emailAddress || clerkUser?.primaryEmailAddress || null;
        const name = clerkUser?.firstName || clerkUser?.fullName || clerkUser?.lastName || null;
        if (email) {
          // Try to find local user by email (seeded users may match by email)
          const u = await pool.query("SELECT id FROM users WHERE email = $1 LIMIT 1", [email]);
          if (u.rowCount > 0) return String(u.rows[0].id);

          // Not found - create a local mapping so future lookups match
          const insert = await pool.query(
            `INSERT INTO users (clerk_id, name, email) VALUES ($1, $2, $3) RETURNING id`,
            [userId, name || 'Clerk User', email]
          );
          if (insert.rowCount > 0) return String(insert.rows[0].id);
        }
      } catch (clerkErr) {
        console.error('❌ Clerk lookup failed while resolving user id:', clerkErr);
      }
    }

    // No mapping found; return original (may match transactions that store clerk ids directly)
    return userId;
  } catch (err) {
    console.error('❌ Error resolving user id:', err);
    return userId;
  }
}
// Detect recurring transactions for a user (heuristic)
router.get("/recurring/:userId/detect", async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
    // Look back 6 months, group by normalized title + amount, require 3+ distinct months
    const result = await pool.query(
      `WITH recent AS (
        SELECT *,
               LOWER(REGEXP_REPLACE(title, '\\d+', '', 'g')) AS norm_title,
               DATE_TRUNC('month', transaction_date) AS month
        FROM transactions
        WHERE user_id = $1 AND transaction_date >= CURRENT_DATE - INTERVAL '6 months'
      )
      SELECT norm_title as title_key,
             MIN(title) as sample_title,
             amount,
             COUNT(*) as occurrences,
             COUNT(DISTINCT month) as distinct_months,
             MIN(transaction_date) as first_seen,
             MAX(transaction_date) as last_seen,
             ARRAY_AGG(DISTINCT TO_CHAR(month, 'Mon YYYY')) as months
      FROM recent
      GROUP BY norm_title, amount
      HAVING COUNT(DISTINCT month) >= 3
      ORDER BY distinct_months DESC, occurrences DESC, last_seen DESC`
      , [userId]
    );

    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error detecting recurring transactions:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get summary for a user (MUST be before /:userId to avoid route conflict)
router.get("/summary/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    console.log("📊 Fetching summary for user:", userId);
    const result = await pool.query(
      `SELECT 
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) as income,
        COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) as expenses,
        COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) as balance
      FROM transactions WHERE user_id = $1`,
      [userId]
    );
    console.log("📊 Summary result:", result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching summary:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get analytics for a user
router.get("/analytics/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { period = 'month' } = req.query;

    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    let dateFilter = "DATE_TRUNC('month', transaction_date) = DATE_TRUNC('month', CURRENT_DATE)";
    if (period === 'week') {
      dateFilter = "DATE_TRUNC('week', transaction_date) = DATE_TRUNC('week', CURRENT_DATE)";
    } else if (period === 'year') {
      dateFilter = "DATE_TRUNC('year', transaction_date) = DATE_TRUNC('year', CURRENT_DATE)";
    }

    // Resolve possible Clerk -> internal user id mapping
    const resolvedUserId = await resolveUserId(userId);

    // Category breakdown
    const categoryBreakdown = await pool.query(
      `SELECT category, type, 
        SUM(amount) as total,
        COUNT(*) as count
      FROM transactions 
      WHERE user_id = $1 AND ${dateFilter}
      GROUP BY category, type
      ORDER BY total DESC`,
      [resolvedUserId]
    );

    // Monthly trend (last 6 months)
    // Time series trend depending on requested period
    let monthlyTrend;
    if (period === 'week') {
      // Last 6 weeks
      monthlyTrend = await pool.query(
        `SELECT 
          TO_CHAR(DATE_TRUNC('week', transaction_date), 'Mon DD') as month,
          DATE_TRUNC('week', transaction_date) as month_date,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
        FROM transactions
        WHERE user_id = $1
          AND transaction_date >= CURRENT_DATE - INTERVAL '6 weeks'
        GROUP BY DATE_TRUNC('week', transaction_date)
        ORDER BY month_date ASC`,
        [resolvedUserId]
      );
    } else if (period === 'year') {
      // Last 6 years
      monthlyTrend = await pool.query(
        `SELECT 
          TO_CHAR(DATE_TRUNC('year', transaction_date), 'YYYY') as month,
          DATE_TRUNC('year', transaction_date) as month_date,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
        FROM transactions
        WHERE user_id = $1
          AND transaction_date >= CURRENT_DATE - INTERVAL '6 years'
        GROUP BY DATE_TRUNC('year', transaction_date)
        ORDER BY month_date ASC`,
        [resolvedUserId]
      );
    } else {
      // Default: last 6 months
      monthlyTrend = await pool.query(
        `SELECT 
          TO_CHAR(DATE_TRUNC('month', transaction_date), 'Mon YYYY') as month,
          DATE_TRUNC('month', transaction_date) as month_date,
          SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
          SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
        FROM transactions 
        WHERE user_id = $1 
          AND transaction_date >= CURRENT_DATE - INTERVAL '6 months'
        GROUP BY DATE_TRUNC('month', transaction_date), TO_CHAR(transaction_date, 'Mon YYYY')
        ORDER BY month_date ASC`,
        [resolvedUserId]
      );
    }

    // Fetch DB-side CURRENT_DATE so buckets align with the SQL date filters
    const dbNowResult = await pool.query("SELECT CURRENT_DATE as now");
    const dbNow = new Date(dbNowResult.rows[0].now);

    // Ensure we return a fixed number of buckets (6) for the frontend chart
    function buildBuckets(periodKey, rows) {
      const buckets = [];
      const now = dbNow;
      if (periodKey === 'week') {
        // 6 weeks ending this week
        for (let i = 5; i >= 0; i--) {
          const start = new Date(now);
          // move to start of current week (Monday) then subtract i weeks
          const day = start.getDay();
          const diffToMon = (day + 6) % 7; // 0->Mon offset
          start.setDate(start.getDate() - diffToMon - (i * 7));
          start.setHours(0, 0, 0, 0);
          const label = start.toLocaleString('en-US', { month: 'short', day: '2-digit' });
          const match = rows.find(r => new Date(r.month_date).getTime() === start.getTime());
          buckets.push({ month: label, month_date: start.toISOString(), income: match ? match.income : '0', expenses: match ? match.expenses : '0' });
        }
      } else if (periodKey === 'year') {
        for (let i = 5; i >= 0; i--) {
          const start = new Date(now.getFullYear() - i, 0, 1);
          start.setHours(0, 0, 0, 0);
          const label = String(start.getFullYear());
          const match = rows.find(r => new Date(r.month_date).getFullYear() === start.getFullYear());
          buckets.push({ month: label, month_date: start.toISOString(), income: match ? match.income : '0', expenses: match ? match.expenses : '0' });
        }
      } else {
        // months
        for (let i = 5; i >= 0; i--) {
          const start = new Date(now.getFullYear(), now.getMonth() - i, 1);
          start.setHours(0, 0, 0, 0);
          const label = start.toLocaleString('en-US', { month: 'short', year: 'numeric' });
          const match = rows.find(r => new Date(r.month_date).getFullYear() === start.getFullYear() && new Date(r.month_date).getMonth() === start.getMonth());
          buckets.push({ month: label, month_date: start.toISOString(), income: match ? match.income : '0', expenses: match ? match.expenses : '0' });
        }
      }
      return buckets;
    }

    const filledTrend = buildBuckets(period, monthlyTrend.rows || []);

    // Top expenses
    const topExpenses = await pool.query(
      `SELECT title, amount, category, transaction_date
      FROM transactions 
      WHERE user_id = $1 AND type = 'expense' AND ${dateFilter}
      ORDER BY amount DESC
      LIMIT 5`,
      [resolvedUserId]
    );

    res.json({
      categoryBreakdown: categoryBreakdown.rows,
      monthlyTrend: filledTrend,
      topExpenses: topExpenses.rows
    });
  } catch (err) {
    console.error("❌ Error fetching analytics:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Search and filter transactions
router.get("/search/:userId", async (req, res) => {
  try {
    const { userId } = req.params;
    const { query, category, type, startDate, endDate, minAmount, maxAmount } = req.query;

    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    let sql = "SELECT * FROM transactions WHERE user_id = $1";
    const params = [userId];
    let paramCount = 1;

    if (query) {
      paramCount++;
      sql += ` AND (title ILIKE $${paramCount} OR notes ILIKE $${paramCount})`;
      params.push(`%${query}%`);
    }

    if (category) {
      paramCount++;
      sql += ` AND category = $${paramCount}`;
      params.push(category);
    }

    if (type) {
      paramCount++;
      sql += ` AND type = $${paramCount}`;
      params.push(type);
    }

    if (startDate) {
      paramCount++;
      sql += ` AND transaction_date >= $${paramCount}`;
      params.push(startDate);
    }

    if (endDate) {
      paramCount++;
      sql += ` AND transaction_date <= $${paramCount}`;
      params.push(endDate);
    }

    if (minAmount) {
      paramCount++;
      sql += ` AND amount >= $${paramCount}`;
      params.push(minAmount);
    }

    if (maxAmount) {
      paramCount++;
      sql += ` AND amount <= $${paramCount}`;
      params.push(maxAmount);
    }

    sql += " ORDER BY transaction_date DESC, created_at DESC";

    const result = await pool.query(sql, params);
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error searching transactions:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Add new transaction
router.post("/", async (req, res) => {
  const { user_id, title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency } = req.body;
  const effectiveUserId = getEffectiveUserId(req, res, user_id);
  if (!effectiveUserId) return;
  console.log("📝 Creating transaction:", { user_id: effectiveUserId, title, amount, category, type });
  try {
    const result = await pool.query(
      `INSERT INTO transactions 
        (user_id, title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
      RETURNING *`,
      [
        effectiveUserId,
        title,
        amount,
        category || 'other',
        type || 'expense',
        notes || null,
        tags || null,
        transaction_date || new Date(),
        is_recurring || false,
        recurring_frequency || null
      ]
    );
    console.log("✅ Transaction created:", result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error creating transaction:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Update transaction
router.put("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;

    const result = await pool.query(
      `UPDATE transactions 
      SET title = $1, amount = $2, category = $3, type = $4, 
          notes = $5, tags = $6, transaction_date = $7, 
          is_recurring = $8, recurring_frequency = $9
      WHERE id = $10 AND user_id = $11
      RETURNING *`,
      [title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency, id, effectiveUserId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    res.status(200).json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error updating transaction:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Delete transaction
router.delete("/:id", async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;

    const result = await pool.query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [id, effectiveUserId]);

    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    res.status(200).json({ message: "Transaction deleted" });
  } catch (err) {
    console.error("❌ Error deleting transaction:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Export transactions as CSV/JSON
const exportTransactions = async (req, res) => {
  try {
    const { userId } = req.params;

    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    const requested = (req.params.format || req.query.format || 'csv').toString().toLowerCase();
    const format = requested === 'json' ? 'json' : 'csv';
    const result = await pool.query(
      "SELECT * FROM transactions WHERE user_id = $1 ORDER BY transaction_date DESC",
      [userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No transactions found" });
    }

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', 'attachment; filename=transactions.json');
      return res.send(JSON.stringify(result.rows, null, 2));
    }

    // Create CSV (default)
    const headers = ['Date', 'Title', 'Amount', 'Category', 'Type', 'Notes', 'Tags'];
    const csvRows = [headers.join(',')];

    result.rows.forEach(row => {
      const tagsValue = Array.isArray(row.tags)
        ? row.tags.join(';').replace(/"/g, '""')
        : '';

      const values = [
        row.transaction_date || row.created_at,
        `"${(row.title || '').replace(/"/g, '""')}"`,
        row.amount,
        row.category,
        row.type,
        `"${(row.notes || '').replace(/"/g, '""')}"`,
        `"${tagsValue}"`
      ];
      csvRows.push(values.join(','));
    });

    const csv = csvRows.join('\n');
    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=transactions.csv');
    res.send(csv);
  } catch (err) {
    console.error("❌ Error exporting transactions:", err);
    // Log to file for debugging
    import('fs').then(fs => {
      fs.writeFileSync('error.log', `${new Date().toISOString()} - Export Error: ${err.message}\n${err.stack}\n---\n`, { flag: 'a' });
    });
    res.status(500).json({ error: "Server error: " + err.message });
  }
};

router.get("/export/:userId/csv", exportTransactions);
router.get("/export/:userId", exportTransactions);

// Get single transaction for a user (placed after export to avoid route conflicts)
router.get("/:userId/:transactionId", async (req, res) => {
  try {
    const { userId, transactionId } = req.params;

    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    console.log("📋 Fetching transaction:", transactionId, "for user:", userId);
    const result = await pool.query(
      "SELECT * FROM transactions WHERE user_id = $1 AND id = $2",
      [userId, transactionId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }

    console.log("📋 Found transaction:", result.rows[0]);
    res.json(result.rows[0]);
  } catch (err) {
    console.error("❌ Error fetching transaction:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Get all transactions for a user
router.get("/:userId", async (req, res) => {
  try {
    const { userId } = req.params;

    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;

    console.log("📋 Fetching transactions for user:", userId);
    const result = await pool.query(
      "SELECT * FROM transactions WHERE user_id = $1 ORDER BY transaction_date DESC, created_at DESC",
      [userId]
    );
    console.log("📋 Found", result.rows.length, "transactions");
    res.json(result.rows);
  } catch (err) {
    console.error("❌ Error fetching transactions:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
