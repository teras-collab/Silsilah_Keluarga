const express = require('express');
const { body, validationResult } = require('express-validator');
const db = require('../config/database');
const { authMiddleware } = require('../middleware/auth');
const path = require('path');
const fs = require('fs').promises;

const router = express.Router();

const formatMembersWithRelations = (members) => {
  const formattedMembers = members.map(m => ({
    ...m,
    id: String(m.id),
    family_list_id: m.family_list_id ? String(m.family_list_id) : null,
    relationship_id: m.relationship_id ? String(m.relationship_id) : null,
    father_id: m.father_id ? String(m.father_id) : null,
    mother_id: m.mother_id ? String(m.mother_id) : null,
    spouse_id: m.spouse_id ? String(m.spouse_id) : null,
    related_member_id: m.related_member_id ? String(m.related_member_id) : null,
    is_main: Boolean(m.is_main)
  }));

  const membersById = new Map(formattedMembers.map(m => [m.id, m]));
  const childrenByParentId = new Map();
  formattedMembers.forEach(member => {
    if (member.father_id) {
      const list = childrenByParentId.get(member.father_id) || [];
      list.push(member);
      childrenByParentId.set(member.father_id, list);
    }
    if (member.mother_id) {
      const list = childrenByParentId.get(member.mother_id) || [];
      list.push(member);
      childrenByParentId.set(member.mother_id, list);
    }
  });

  return formattedMembers.map(member => {
    const father = member.father_id ? membersById.get(member.father_id) : null;
    const mother = member.mother_id ? membersById.get(member.mother_id) : null;
    const spouse = member.spouse_id ? membersById.get(member.spouse_id) : null;
    const childrens = childrenByParentId.get(member.id) || [];
    const siblings = formattedMembers.filter(other =>
      other.id !== member.id &&
      other.father_id &&
      other.mother_id &&
      other.father_id === member.father_id &&
      other.mother_id === member.mother_id
    );

    const grandFatherIds = new Set();
    if (father?.father_id) grandFatherIds.add(father.father_id);
    if (mother?.father_id) grandFatherIds.add(mother.father_id);

    const grandMotherIds = new Set();
    if (father?.mother_id) grandMotherIds.add(father.mother_id);
    if (mother?.mother_id) grandMotherIds.add(mother.mother_id);

    const grandFather = Array.from(grandFatherIds)
      .map(id => membersById.get(id))
      .filter(Boolean)
      .map(m => ({ id: m.id, name: m.name }));

    const grandMother = Array.from(grandMotherIds)
      .map(id => membersById.get(id))
      .filter(Boolean)
      .map(m => ({ id: m.id, name: m.name }));

    return {
      ...member,
      father: father ? { id: father.id, name: father.name } : null,
      mother: mother ? { id: mother.id, name: mother.name } : null,
      spouse: spouse ? { id: spouse.id, name: spouse.name } : null,
      childrens: childrens.map(child => ({ id: child.id, name: child.name })),
      siblings: siblings.map(sibling => ({ id: sibling.id, name: sibling.name })),
      grandFather,
      grandMother
    };
  });
};

// Get all members
// Public endpoint: allow read-only access without authentication for viewer
router.get('/', async (req, res) => {
  try {
    const family_list_id = req.query.family_list_id;
    let query = 'SELECT * FROM family_members';
    let params = [];

    if (family_list_id) {
      query += ' WHERE family_list_id = ?';
      params.push(family_list_id);
    }

    query += ' ORDER BY created_at';
    const [members] = await db.query(query, params);
    res.json(formatMembersWithRelations(members));
  } catch (error) {
    console.error('Get members error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Create member
router.post('/',
  authMiddleware,
  [
    body('family_list_id').notEmpty(),
    body('name').trim().notEmpty()
  ],
  async (req, res) => {
    try {
      const errors = validationResult(req);
      if (!errors.isEmpty()) {
        return res.status(400).json({ errors: errors.array() });
      }

      const {
        family_list_id,
        name,
      gender,
      birth_date,
      death_date,
      photo_url,
      is_main,
      father_id,
      mother_id,
      spouse_id,
      relationship_id,
      related_member_id,
      position_x,
      position_y
    } = req.body;

      const [result] = await db.query(
        `INSERT INTO family_members 
        (family_list_id, name, gender, birth_date, death_date, photo_url, is_main, father_id, mother_id, spouse_id, relationship_id, related_member_id, position_x, position_y) 
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          family_list_id,
          name,
          gender,
          birth_date,
          death_date,
          photo_url,
          is_main || false,
          father_id || null,
          mother_id || null,
          spouse_id || null,
          relationship_id || null,
          related_member_id || null,
          position_x || 0,
          position_y || 0
        ]
      );

      const [members] = await db.query('SELECT * FROM family_members WHERE id = ?', [result.insertId]);
      const member = members[0];
      const [familyMembers] = await db.query('SELECT * FROM family_members WHERE family_list_id = ?', [member.family_list_id]);
      const membersWithRelations = formatMembersWithRelations(familyMembers);
      const createdMember = membersWithRelations.find(m => m.id === String(member.id));
      res.status(201).json(createdMember || member);
    } catch (error) {
      console.error('Create member error:', error);
      res.status(500).json({ error: 'Server error' });
    }
  }
);

// Update member
router.put('/:id', authMiddleware, async (req, res) => {
  try {
    const {
      name,
      gender,
      birth_date,
      death_date,
      photo_url,
      is_main,
      father_id,
      mother_id,
      spouse_id,
      relationship_id,
      related_member_id,
      position_x,
      position_y
    } = req.body;

    // If updating photo_url, delete old photo
    if (photo_url !== undefined) {
      const [oldMembers] = await db.query('SELECT photo_url FROM family_members WHERE id = ?', [req.params.id]);
      if (oldMembers[0]?.photo_url && oldMembers[0].photo_url !== photo_url) {
        const oldFilename = path.basename(oldMembers[0].photo_url);
        const oldFilePath = path.join(__dirname, '../uploads/photos', oldFilename);
        try {
          await fs.unlink(oldFilePath);
        } catch (error) {
          console.log('Old photo not found or already deleted');
        }
      }
    }

    const updates = [];
    const values = [];

    if (name !== undefined) { updates.push('name = ?'); values.push(name); }
    if (gender !== undefined) { updates.push('gender = ?'); values.push(gender); }
    if (birth_date !== undefined) { updates.push('birth_date = ?'); values.push(birth_date); }
    if (death_date !== undefined) { updates.push('death_date = ?'); values.push(death_date); }
    if (photo_url !== undefined) { updates.push('photo_url = ?'); values.push(photo_url); }
    if (father_id !== undefined) { updates.push('father_id = ?'); values.push(father_id); }
    if (mother_id !== undefined) { updates.push('mother_id = ?'); values.push(mother_id); }
    if (spouse_id !== undefined) { updates.push('spouse_id = ?'); values.push(spouse_id); }
    if (relationship_id !== undefined) { updates.push('relationship_id = ?'); values.push(relationship_id); }
    if (related_member_id !== undefined) { updates.push('related_member_id = ?'); values.push(related_member_id); }
    if (is_main !== undefined) { updates.push('is_main = ?'); values.push(is_main); }
    if (position_x !== undefined) { updates.push('position_x = ?'); values.push(position_x); }
    if (position_y !== undefined) { updates.push('position_y = ?'); values.push(position_y); }

    if (updates.length === 0) {
      return res.status(400).json({ error: 'No fields to update' });
    }

    values.push(req.params.id);
    await db.query(
      `UPDATE family_members SET ${updates.join(', ')} WHERE id = ?`,
      values
    );

    const [members] = await db.query('SELECT * FROM family_members WHERE id = ?', [req.params.id]);
    const member = members[0];
    const [familyMembers] = await db.query('SELECT * FROM family_members WHERE family_list_id = ?', [member.family_list_id]);
    const membersWithRelations = formatMembersWithRelations(familyMembers);
    const updatedMember = membersWithRelations.find(m => m.id === String(member.id));
    res.json(updatedMember || member);
  } catch (error) {
    console.error('Update member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

// Delete member
router.delete('/:id', authMiddleware, async (req, res) => {
  try {
    // Get member photo before deleting
    const [members] = await db.query('SELECT photo_url FROM family_members WHERE id = ?', [req.params.id]);

    // Delete member from database
    await db.query('DELETE FROM family_members WHERE id = ?', [req.params.id]);

    // Delete photo file if exists
    if (members[0]?.photo_url) {
      const filename = path.basename(members[0].photo_url);
      const filePath = path.join(__dirname, '../uploads/photos', filename);
      try {
        await fs.unlink(filePath);
      } catch (error) {
        console.log('Photo file not found or already deleted');
      }
    }

    res.json({ message: 'Member deleted' });
  } catch (error) {
    console.error('Delete member error:', error);
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;
