const express = require('express');
const router = express.Router();
const { upload, uploadFile, getFile } = require('../controllers/fileController');
const { uploadLimiter } = require('../middleware/rateLimiter');
const auth = require('../middleware/auth');

router.post('/upload', auth, uploadLimiter, upload.single('file'), uploadFile);
router.get('/:id', getFile);

module.exports = router;
