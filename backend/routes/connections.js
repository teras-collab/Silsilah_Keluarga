const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all connections for a family list
// Public endpoint: allow read-only access without authentication for viewer
router.get('/', async (req, res) => {
  try {
    const family_list_id = req.query.family_list_id;

    if (!family_list_id) {
      return res.status(400).json({ error: 'family_list_id is required' });
    }

    const [connections] = await db.query(
      `SELECT c.*, 
        m1.name as member_name, 
        m2.name as related_member_name,
        r.label as relationship_label
       FROM family_connections c
       JOIN family_members m1 ON c.member_id = m1.id
       JOIN family_members m2 ON c.related_member_id = m2.id
       LEFT JOIN family_relationships r ON c.relationship_id = r.id
       WHERE c.family_list_id = ?
       ORDER BY c.created_at`,
      [family_list_id]
    );

    const formattedConnections = connections.map(c => ({
      ...c,
      id: String(c.id),
      family_list_id: String(c.family_list_id),
      member_id: String(c.member_id),
      related_member_id: String(c.related_member_id),
      relationship_id: c.relationship_id ? String(c.relationship_id) : null
    }));

    res.json(formattedConnections);
  } catch (error) {
    console.error('Get connections error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create connection
router.post('/',
  authMiddleware,
  [
    body('family_list_id').notEmpty(),
    body('member_id').notEmpty(),
    body('related_member_id').notEmpty()
    // relationship_id is optional
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        family_list_id,
        member_id,
        related_member_id,
        relationship_id,
        source_handle,
        target_handle,
        position_x,
        position_y
      } = req.body;

      // Check if connection already exists
      const [existing] = await db.query(
        `SELECT id FROM family_connections 
         WHERE family_list_id = ? 
         AND member_id = ? 
         AND related_member_id = ?`,
        [family_list_id, member_id, related_member_id]
      );

      if (existing.length > 0) {
        return res.status(400).json({ error: 'Connection already exists' });
      }

      const [result] = await db.query(
        `INSERT INTO family_connections 
        (family_list_id, member_id, related_member_id, relationship_id, source_handle, target_handle, position_x, position_y) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [family_list_id, member_id, related_member_id, relationship_id, source_handle, target_handle, position_x || 0, position_y || 0]
      );

      const [connections] = await db.query(
        'SELECT * FROM family_connections WHERE id = ?',
        [result.insertId]
      );

      const connection = connections[0];
      res.status(201).json({
        ...connection,
        id: String(connection.id),
        family_list_id: String(connection.family_list_id),
        member_id: String(connection.member_id),
        related_member_id: String(connection.related_member_id),
        relationship_id: connection.relationship_id ? String(connection.relationship_id) : null
      });
    } catch (error) {
      console.error('Create connection error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Delete connection
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM family_connections WHERE id = ?', [req.params.id]);
    res.json({ message: 'Connection deleted' });
  } catch (error) {
    console.error('Delete connection error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
