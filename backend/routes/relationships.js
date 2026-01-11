const express = require('express');
const db = require('../config/database');

const router = express.Router();

// Get all relationships
router.get('/', async (req, res) => {
  try {
    const [relationships] = await db.query(
      'SELECT * FROM family_relationships ORDER BY label'
    );
    const formattedRelationships = relationships.map(r => ({
      ...r,
      id: String(r.id)
    }));
    res.json(formattedRelationships);
  } catch (error) {
    console.error('Get relationships error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create relationship
router.post('/', async (req, res) => {
  try {
    const { type, label } = req.body;
    if (!type || !label) return res.status(400).json({ error: 'type and label required' });

    const [result] = await db.query(
      'INSERT INTO family_relationships (type, label) VALUES (?, ?)',
      [type, label]
    );

    const [rows] = await db.query('SELECT * FROM family_relationships WHERE id = ?', [result.insertId]);
    const r = rows[0];
    res.status(201).json({ ...r, id: String(r.id) });
  } catch (error) {
    console.error('Create relationship error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update relationship
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    const { type, label } = req.body;
    if (!type || !label) return res.status(400).json({ error: 'type and label required' });

    await db.query('UPDATE family_relationships SET type = ?, label = ? WHERE id = ?', [type, label, id]);
    const [rows] = await db.query('SELECT * FROM family_relationships WHERE id = ?', [id]);
    if (!rows || rows.length === 0) return res.status(404).json({ error: 'Not found' });
    const r = rows[0];
    res.json({ ...r, id: String(r.id) });
  } catch (error) {
    console.error('Update relationship error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete relationship
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    await db.query('DELETE FROM family_relationships WHERE id = ?', [id]);
    res.json({ message: 'Deleted' });
  } catch (error) {
    console.error('Delete relationship error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
