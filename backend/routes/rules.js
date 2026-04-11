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
      resource: "rules",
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
      resource: "rules",
      authUserId: authIdStr,
      payloadUserId: String(payloadUserId),
    });
    res.status(403).json({ error: 'Forbidden: Cannot access other users data' });
    return null;
  }

  return authIdStr;
}

// List rules
router.get('/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    
    // Validate user ownership
    const validationError = validateUserOwnership(req, res, userId);
    if (validationError) return;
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

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query(
      'INSERT INTO rules (user_id, name, condition_json, action_json, enabled) VALUES ($1, $2, $3, $4, COALESCE($5, true)) RETURNING *',
      [effectiveUserId, name, condition_json, action_json, enabled]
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

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query(
      `UPDATE rules SET 
        name = COALESCE($1, name),
        condition_json = COALESCE($2, condition_json),
        action_json = COALESCE($3, action_json),
        enabled = COALESCE($4, enabled),
        updated_at = CURRENT_TIMESTAMP
      WHERE id = $5 AND user_id = $6
      RETURNING *`,
      [name, condition_json, action_json, enabled, id, effectiveUserId]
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

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const result = await pool.query('DELETE FROM rules WHERE id = $1 AND user_id = $2', [id, effectiveUserId]);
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

    const effectiveUserId = getEffectiveUserId(req, res, user_id);
    if (!effectiveUserId) return;
    
    const rulesRes = await pool.query('SELECT * FROM rules WHERE user_id = $1 AND enabled = true', [effectiveUserId]);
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
