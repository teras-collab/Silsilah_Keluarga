const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs').promises;
const { authMiddleware } = require('../middleware/auth');

const router = express.Router();

// Configure multer for photo uploads
const storage = multer.diskStorage({
  destination: async (req, file, cb) => {
    const uploadDir = path.join(__dirname, '../uploads/photos');
    try {
      await fs.mkdir(uploadDir, { recursive: true });
      cb(null, uploadDir);
    } catch (error) {
      cb(error);
    }
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, 'photo-' + uniqueSuffix + path.extname(file.originalname));
  }
});

const upload = multer({
  storage: storage,
  limits: {
    fileSize: 250 * 1024 // 250KB max
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = /jpeg|jpg|png|gif|webp/;
    const extname = allowedTypes.test(path.extname(file.originalname).toLowerCase());
    const mimetype = allowedTypes.test(file.mimetype);

    if (mimetype && extname) {
      return cb(null, true);
    } else {
      cb(new Error('Hanya file gambar (JPEG, PNG, GIF, WebP) yang diperbolehkan'));
    }
  }
});

// Upload photo
router.post('/', authMiddleware, upload.single('photo'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Tidak ada file yang diupload' });
    }

    const photoUrl = `/uploads/photos/${req.file.filename}`;
    res.json({ url: photoUrl });
  } catch (error) {
    console.error('Upload error:', error);
    if (error.code === 'LIMIT_FILE_SIZE') {
      return res.status(400).json({ error: 'Ukuran file maksimal 250KB' });
    }
    res.status(500).json({ error: error.message || 'Gagal upload foto' });
  }
});

// Delete photo
router.delete('/', authMiddleware, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) {
      return res.status(400).json({ error: 'URL foto harus disediakan' });
    }

    // Extract filename from URL
    const filename = path.basename(url);
    const filePath = path.join(__dirname, '../uploads/photos', filename);

    // Check if file exists and delete
    try {
      await fs.access(filePath);
      await fs.unlink(filePath);
      res.json({ message: 'Foto berhasil dihapus' });
    } catch (error) {
      // File doesn't exist or already deleted
      res.json({ message: 'Foto tidak ditemukan atau sudah dihapus' });
    }
  } catch (error) {
    console.error('Delete photo error:', error);
    res.status(500).json({ error: 'Gagal menghapus foto' });
  }
});

module.exports = router;
