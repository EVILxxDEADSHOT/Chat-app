const express = require('express');
const router = express.Router();
const { addFriend, getFriends, getPendingRequests, removeFriend } = require('../controllers/friendController');
const auth = require('../middleware/auth');

router.post('/add', auth, addFriend);
router.get('/', auth, getFriends);
router.get('/pending', auth, getPendingRequests);
router.delete('/:friendId', auth, removeFriend);

module.exports = router;
