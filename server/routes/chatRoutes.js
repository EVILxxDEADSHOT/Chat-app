const express = require('express');
const router = express.Router();
const { getChatHistory, deleteChatHistory } = require('../controllers/chatController');
const auth = require('../middleware/auth');

router.get('/:friendId', auth, getChatHistory);
router.delete('/:friendId', auth, deleteChatHistory);

module.exports = router;
