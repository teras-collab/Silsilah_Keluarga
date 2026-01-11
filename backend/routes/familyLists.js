const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Get all family lists
// Public endpoint: list metadata can be viewed without authentication
router.get('/', async (req, res) => {
  try {
    const [lists] = await db.query(
      `SELECT fl.*, COUNT(fm.id) as member_count
       FROM family_lists fl
       LEFT JOIN family_members fm ON fm.family_list_id = fl.id
       GROUP BY fl.id
       ORDER BY fl.created_at DESC`
    );
    const formattedLists = lists.map(list => ({
      ...list,
      id: String(list.id),
      created_by: list.created_by ? String(list.created_by) : null,
      member_count: list.member_count ? Number(list.member_count) : 0,
    }));
    res.json(formattedLists);
  } catch (error) {
    console.error('Get family lists error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create family list
router.post('/',
  authMiddleware,
  [body('name').trim().notEmpty()],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name } = req.body;
      const [result] = await db.query(
        'INSERT INTO family_lists (name, created_by) VALUES (?, ?)',
        [name, req.user.id]
      );

      const [lists] = await db.query('SELECT * FROM family_lists WHERE id = ?', [result.insertId]);
      const list = lists[0];
      res.status(201).json({
        ...list,
        id: String(list.id),
        created_by: list.created_by ? String(list.created_by) : null
      });
    } catch (error) {
      console.error('Create family list error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Get members by family list
// Public endpoint: allow viewer to fetch members for a list without auth
router.get('/:id/members', async (req, res) => {
  try {
    const [members] = await db.query(
      'SELECT * FROM family_members WHERE family_list_id = ? ORDER BY created_at',
      [req.params.id]
    );
    const formattedMembers = members.map(m => ({
      ...m,
      id: String(m.id),
      family_list_id: m.family_list_id ? String(m.family_list_id) : null
    }));
    res.json(formattedMembers);
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete family list
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    await db.query('DELETE FROM family_lists WHERE id = ?', [req.params.id]);
    res.json({ message: 'Family list deleted' });
  } catch (error) {
    console.error('Delete family list error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Update family list (name)
router.put('/:id',
  authMiddleware,
  [body('name').trim().notEmpty()],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const { name } = req.body;
      const { id } = req.params;

      await db.query('UPDATE family_lists SET name = ? WHERE id = ?', [name, id]);

      const [lists] = await db.query('SELECT * FROM family_lists WHERE id = ?', [id]);
      if (!lists || lists.length === 0) {
        return res.status(404).json({ error: 'Family list not found' });
      }

      const list = lists[0];
      res.json({
        ...list,
        id: String(list.id),
        created_by: list.created_by ? String(list.created_by) : null
      });
    } catch (error) {
      console.error('Update family list error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

module.exports = router;
