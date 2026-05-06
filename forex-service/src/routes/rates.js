import express from 'express';
import db from '../db/index.js';
import { logAudit } from '../utils/auditlogger.js';

const router = express.Router();

// Middleware to simulate authenticated user (replace with real auth)
router.use((req, res, next) => {
  req.user = { id: 'user-1234' }; // Replace with your actual user info
  next();
});

router.put('/rates/:id', async (req, res) => {
  const rateId = req.params.id;
  const { fromCurrency, toCurrency, rate } = req.body;
  const userId = req.user.id;

  try {
    // Fetch the old forex rate
    const oldRes = await db.query('SELECT * FROM forex_rates WHERE id = $1', [rateId]);
    if (oldRes.rows.length === 0) {
      return res.status(404).json({ message: 'Forex rate not found' });
    }
    const before = oldRes.rows[0];

    // Update the forex rate
    const updateRes = await db.query(
      'UPDATE forex_rates SET from_currency = $1, to_currency = $2, rate = $3 WHERE id = $4 RETURNING *',
      [fromCurrency, toCurrency, rate, rateId]
    );
    const after = updateRes.rows[0];

    // Log audit
    await logAudit({
      userId,
      activity: `Updated forex rate with id ${rateId}`,
      beforeChanges: before,
      afterChanges: after
    });

    res.json({ success: true, data: after });
  } catch (err) {
    console.error('Error updating forex rate:', err);
    res.status(500).json({ success: false, message: 'Internal server error' });
  }
});

export default router;
