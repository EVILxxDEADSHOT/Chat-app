const express = require('express');
const router = express.Router();
const {
  createGroup,
  getMyGroups,
  getGroupDetails,
  addMember,
  removeMember,
  sendGroupMessage,
  getGroupMessages,
} = require('../controllers/groupController');
const auth = require('../middleware/auth');
const { validateGroupCreate } = require('../middleware/validate');

router.post('/', auth, validateGroupCreate, createGroup);
router.get('/', auth, getMyGroups);
router.get('/:groupId', auth, getGroupDetails);
router.post('/:groupId/members', auth, addMember);
router.delete('/:groupId/members/:userId', auth, removeMember);
router.post('/:groupId/messages', auth, sendGroupMessage);
router.get('/:groupId/messages', auth, getGroupMessages);

module.exports = router;
