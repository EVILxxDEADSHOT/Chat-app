const express = require('express');
const router = express.Router();
const { searchUser, getUserStatus, getMe } = require('../controllers/userController');
const auth = require('../middleware/auth');

router.get('/me', auth, getMe);
router.get('/search/:uniqueId', auth, searchUser);
router.get('/status/:userId', auth, getUserStatus);

module.exports = router;
