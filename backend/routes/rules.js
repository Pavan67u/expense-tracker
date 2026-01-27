import express from "express";
import pool from "../db.js";

const router = express.Router();

// List rules
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const result = await pool.query('SELECT * FROM rules WHERE user_id = $1 ORDER BY enabled DESC, updated_at DESC', [userId]);
    res.json(result.rows);
  } catch (err) {
    console.error('❌ Error listing rules:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create rule
router.post('/', async (req, res) => {
  try {
    const { user_id, name, condition_json, action_json, enabled } = req.body;
    const result = await pool.query(
      'INSERT INTO rules (user_id, name, condition_json, action_json, enabled) VALUES ($1, $2, $3, $4, COALESCE($5, true)) RETURNING *',
      [user_id, name, condition_json, action_json, enabled]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('❌ Error creating rule:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update rule
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id, name, condition_json, action_json, enabled } = req.body;
    const result = await pool.query(
      `UPDATE rules SET 
        name = COALESCE($1, name),
        condition_json = COALESCE($2, condition_json),
        action_json = COALESCE($3, action_json),
        enabled = COALESCE($4, enabled),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $5 AND user_id = $6
      RETURNING *`,
      [name, condition_json, action_json, enabled, id, user_id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Rule not found' });
    res.json(result.rows[0]);
  } catch (err) {
    console.error('❌ Error updating rule:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete rule
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { user_id } = req.body;
    const result = await pool.query('DELETE FROM rules WHERE id = $1 AND user_id = $2', [id, user_id]);
    if (!result.rowCount) return res.status(404).json({ error: 'Rule not found' });
    res.json({ message: 'Rule deleted' });
  } catch (err) {
    console.error('❌ Error deleting rule:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

// Apply rules to a transaction payload (simulate)
router.post('/apply', async (req, res) => {
  try {
    const { user_id, title, amount, category, notes } = req.body;
    const rulesRes = await pool.query('SELECT * FROM rules WHERE user_id = $1 AND enabled = true', [user_id]);
    const rules = rulesRes.rows;

    const suggestions = { tags: [], splits: [] };

    const testRule = (rule) => {
      const cond = rule.condition_json || {};
      if (cond.min_amount && parseFloat(amount) < parseFloat(cond.min_amount)) return false;
      if (cond.max_amount && parseFloat(amount) > parseFloat(cond.max_amount)) return false;
      if (cond.category && category && cond.category !== category) return false;
      if (cond.title_regex) {
        try {
          const re = new RegExp(cond.title_regex, 'i');
          if (!re.test(title || '')) return false;
        } catch {} // ignore regex errors
      }
      return true;
    };

    for (const rule of rules) {
      if (!testRule(rule)) continue;
      const action = rule.action_json || {};
      if (Array.isArray(action.add_tags)) {
        suggestions.tags.push(...action.add_tags);
      }
      if (Array.isArray(action.split)) {
        // split items: [{ percent, category, note }]
        const total = parseFloat(amount) || 0;
        for (const s of action.split) {
          const percent = parseFloat(s.percent) || 0;
          if (percent <= 0) continue;
          const splitAmt = parseFloat(((total * percent) / 100).toFixed(2));
          suggestions.splits.push({ amount: splitAmt, category: s.category || category, note: s.note || notes });
        }
      }
    }

    // Deduplicate tags
    suggestions.tags = Array.from(new Set(suggestions.tags));

    res.json(suggestions);
  } catch (err) {
    console.error('❌ Error applying rules:', err);
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;
