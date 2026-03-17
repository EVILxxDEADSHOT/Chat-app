const multer = require('multer');
const path = require('path');
const File = require('../models/File');

// Store in memory (we'll save to MongoDB, not disk)
const storage = multer.memoryStorage();

const fileFilter = (req, file, cb) => {
  const allowedTypes = /jpeg|jpg|png|gif|webp|pdf|doc|docx|txt|xlsx|csv|pptx/;
  const ext = path.extname(file.originalname).toLowerCase().replace('.', '');

  if (allowedTypes.test(ext)) {
    cb(null, true);
  } else {
    cb(new Error('File type not allowed'), false);
  }
};

const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB max
  },
});

/**
 * @desc    Upload a file — stores binary in MongoDB with 10-min TTL
 * @route   POST /api/files/upload
 * @access  Private
 */
const uploadFile = async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No file uploaded',
      });
    }

    // Save to MongoDB
    const fileDoc = await File.create({
      data: req.file.buffer,
      mimetype: req.file.mimetype,
      originalName: req.file.originalname,
      size: req.file.size,
      uploadedBy: req.user._id,
    });

    // Build a URL that serves the file from MongoDB
    const fileUrl = `${req.protocol}://${req.get('host')}/api/files/${fileDoc._id}`;

    res.status(200).json({
      success: true,
      message: 'File uploaded (auto-deletes in 10 minutes)',
      data: {
        url: fileUrl,
        format: path.extname(req.file.originalname).replace('.', ''),
        size: req.file.size,
        originalName: req.file.originalname,
      },
    });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during file upload',
    });
  }
};

/**
 * @desc    Serve a file from MongoDB by ID
 * @route   GET /api/files/:id
 * @access  Public (file URL is shared in chat)
 */
const getFile = async (req, res) => {
  try {
    const file = await File.findById(req.params.id);

    if (!file) {
      return res.status(404).json({
        success: false,
        message: 'File not found or has expired',
      });
    }

    res.set({
      'Content-Type': file.mimetype,
      'Content-Disposition': `inline; filename="${file.originalName}"`,
      'Cache-Control': 'no-cache',
    });

    res.send(file.data);
  } catch (error) {
    console.error('Get file error:', error);
    res.status(404).json({
      success: false,
      message: 'File not found',
    });
  }
};

module.exports = { upload, uploadFile, getFile };
