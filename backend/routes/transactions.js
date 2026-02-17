import express from "express";
import pool from "../db.js";

const router = express.Router();

// Detect recurring transactions for a user (heuristic)
router.get("/recurring/:userId/detect", async (req, res) => {
  try {
    const { userId } = req.params;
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
    const { period = 'month' } = req.query; // 'week', 'month', 'year'
    
    let dateFilter = "DATE_TRUNC('month', transaction_date) = DATE_TRUNC('month', CURRENT_DATE)";
    if (period === 'week') {
      dateFilter = "DATE_TRUNC('week', transaction_date) = DATE_TRUNC('week', CURRENT_DATE)";
    } else if (period === 'year') {
      dateFilter = "DATE_TRUNC('year', transaction_date) = DATE_TRUNC('year', CURRENT_DATE)";
    }

    // Category breakdown
    const categoryBreakdown = await pool.query(
      `SELECT category, type, 
        SUM(amount) as total,
        COUNT(*) as count
      FROM transactions 
      WHERE user_id = $1 AND ${dateFilter}
      GROUP BY category, type
      ORDER BY total DESC`,
      [userId]
    );

    // Monthly trend (last 6 months)
    const monthlyTrend = await pool.query(
      `SELECT 
        TO_CHAR(transaction_date, 'Mon YYYY') as month,
        DATE_TRUNC('month', transaction_date) as month_date,
        SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) as income,
        SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) as expenses
      FROM transactions 
      WHERE user_id = $1 
        AND transaction_date >= CURRENT_DATE - INTERVAL '6 months'
      GROUP BY DATE_TRUNC('month', transaction_date), TO_CHAR(transaction_date, 'Mon YYYY')
      ORDER BY month_date ASC`,
      [userId]
    );

    // Top expenses
    const topExpenses = await pool.query(
      `SELECT title, amount, category, transaction_date
      FROM transactions 
      WHERE user_id = $1 AND type = 'expense' AND ${dateFilter}
      ORDER BY amount DESC
      LIMIT 5`,
      [userId]
    );

    res.json({
      categoryBreakdown: categoryBreakdown.rows,
      monthlyTrend: monthlyTrend.rows,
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
  console.log("📝 Creating transaction:", { user_id, title, amount, category, type });
  try {
    const result = await pool.query(
      `INSERT INTO transactions 
        (user_id, title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) 
      RETURNING *`,
      [
        user_id, 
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
    
    const result = await pool.query(
      `UPDATE transactions 
      SET title = $1, amount = $2, category = $3, type = $4, 
          notes = $5, tags = $6, transaction_date = $7, 
          is_recurring = $8, recurring_frequency = $9
      WHERE id = $10 AND user_id = $11
      RETURNING *`,
      [title, amount, category, type, notes, tags, transaction_date, is_recurring, recurring_frequency, id, user_id]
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
    
    const result = await pool.query("DELETE FROM transactions WHERE id = $1 AND user_id = $2", [id, user_id]);
    
    if (result.rowCount === 0) {
      return res.status(404).json({ error: "Transaction not found" });
    }
    
    res.status(200).json({ message: "Transaction deleted" });
  } catch (err) {
    console.error("❌ Error deleting transaction:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// Export transactions as CSV
router.get("/export/:userId/csv", async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query(
      "SELECT * FROM transactions WHERE user_id = $1 ORDER BY transaction_date DESC",
      [userId]
    );
    
    if (result.rows.length === 0) {
      return res.status(404).json({ error: "No transactions found" });
    }

    // Create CSV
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
});

// Get single transaction for a user (placed after export to avoid route conflicts)
router.get("/:userId/:transactionId", async (req, res) => {
  try {
    const { userId, transactionId } = req.params;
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
