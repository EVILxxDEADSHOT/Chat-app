const express = require('express');
const router = express.Router();
const { sendMessage, updateStatus } = require('../controllers/messageController');
const { validateMessage } = require('../middleware/validate');
const auth = require('../middleware/auth');

router.post('/send', auth, validateMessage, sendMessage);
router.patch('/status', auth, updateStatus);

module.exports = router;
