const Group = require('../models/Group');
const Message = require('../models/Message');
const Notification = require('../models/Notification');
const User = require('../models/User');

/**
 * @desc    Create a new group
 * @route   POST /api/groups
 * @access  Private
 */
const createGroup = async (req, res) => {
  try {
    const { name, description, members } = req.body;
    const createdBy = req.user._id;

    // Build members array with creator as admin
    const memberList = [{ userId: createdBy, role: 'admin' }];

    // Add extra members if provided
    if (members && Array.isArray(members)) {
      for (const memberId of members) {
        if (memberId !== createdBy.toString()) {
          memberList.push({ userId: memberId, role: 'member' });
        }
      }
    }

    const group = await Group.create({
      name,
      description: description || '',
      createdBy,
      members: memberList,
    });

    // Send group invite notifications to members (excluding creator)
    const notifications = memberList
      .filter((m) => m.userId.toString() !== createdBy.toString())
      .map((m) => ({
        userId: m.userId,
        type: 'group_invite',
        referenceId: group._id,
        fromUser: createdBy,
        title: 'Added to Group',
        body: `${req.user.username} added you to "${name}"`,
      }));

    if (notifications.length > 0) {
      await Notification.insertMany(notifications);
    }

    await group.populate('members.userId', 'username uniqueId avatar');

    res.status(201).json({
      success: true,
      message: 'Group created successfully',
      data: group,
    });
  } catch (error) {
    console.error('Create group error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating group',
    });
  }
};

/**
 * @desc    Get all groups the current user belongs to
 * @route   GET /api/groups
 * @access  Private
 */
const getMyGroups = async (req, res) => {
  try {
    const userId = req.user._id;

    const groups = await Group.find({ 'members.userId': userId })
      .populate('members.userId', 'username uniqueId avatar isOnline')
      .populate('createdBy', 'username')
      .sort({ updatedAt: -1 });

    res.status(200).json({
      success: true,
      count: groups.length,
      data: groups,
    });
  } catch (error) {
    console.error('Get my groups error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching groups',
    });
  }
};

/**
 * @desc    Get group details
 * @route   GET /api/groups/:groupId
 * @access  Private
 */
const getGroupDetails = async (req, res) => {
  try {
    const { groupId } = req.params;

    const group = await Group.findById(groupId)
      .populate('members.userId', 'username uniqueId avatar isOnline lastSeen')
      .populate('createdBy', 'username');

    if (!group) {
      return res.status(404).json({
        success: false,
        message: 'Group not found',
      });
    }

    // Check if user is a member
    const isMember = group.members.some(
      (m) => m.userId._id.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group',
      });
    }

    res.status(200).json({
      success: true,
      data: group,
    });
  } catch (error) {
    console.error('Get group details error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching group details',
    });
  }
};

/**
 * @desc    Add a member to a group
 * @route   POST /api/groups/:groupId/members
 * @access  Private (admin only)
 */
const addMember = async (req, res) => {
  try {
    const { groupId } = req.params;
    const { userId } = req.body;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Check if requester is admin
    const requester = group.members.find(
      (m) => m.userId.toString() === req.user._id.toString()
    );

    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can add members',
      });
    }

    // Check if user is already a member
    const alreadyMember = group.members.some(
      (m) => m.userId.toString() === userId
    );

    if (alreadyMember) {
      return res.status(400).json({
        success: false,
        message: 'User is already a member',
      });
    }

    // Verify user exists
    const userToAdd = await User.findById(userId);
    if (!userToAdd) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    group.members.push({ userId, role: 'member' });
    await group.save();

    // Send notification
    await Notification.create({
      userId,
      type: 'group_invite',
      referenceId: group._id,
      fromUser: req.user._id,
      title: 'Added to Group',
      body: `${req.user.username} added you to "${group.name}"`,
    });

    res.status(200).json({
      success: true,
      message: 'Member added successfully',
    });
  } catch (error) {
    console.error('Add member error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding member',
    });
  }
};

/**
 * @desc    Remove a member from a group
 * @route   DELETE /api/groups/:groupId/members/:userId
 * @access  Private (admin only)
 */
const removeMember = async (req, res) => {
  try {
    const { groupId, userId } = req.params;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Check if requester is admin
    const requester = group.members.find(
      (m) => m.userId.toString() === req.user._id.toString()
    );

    if (!requester || requester.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Only admins can remove members',
      });
    }

    // Cannot remove yourself if you are the only admin
    if (userId === req.user._id.toString()) {
      const adminCount = group.members.filter((m) => m.role === 'admin').length;
      if (adminCount <= 1) {
        return res.status(400).json({
          success: false,
          message: 'Cannot leave as the only admin. Promote another member first.',
        });
      }
    }

    group.members = group.members.filter(
      (m) => m.userId.toString() !== userId
    );
    await group.save();

    res.status(200).json({
      success: true,
      message: 'Member removed successfully',
    });
  } catch (error) {
    console.error('Remove member error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while removing member',
    });
  }
};

/**
 * @desc    Send a message to a group
 * @route   POST /api/groups/:groupId/messages
 * @access  Private
 */
const sendGroupMessage = async (req, res) => {
  try {
    const { groupId } = req.params;
    const senderId = req.user._id;
    const { messageText, messageType, fileUrl, ephemeralIV, authTag } = req.body;

    const group = await Group.findById(groupId);

    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    // Verify sender is a member
    const isMember = group.members.some(
      (m) => m.userId.toString() === senderId.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group',
      });
    }

    const message = await Message.create({
      senderId,
      groupId,
      messageText,
      messageType: messageType || 'text',
      fileUrl: fileUrl || '',
      status: 'sent',
      ephemeralIV: ephemeralIV || '',
      authTag: authTag || '',
    });

    const populatedMessage = await message.populate(
      'senderId',
      'username avatar'
    );

    res.status(201).json({
      success: true,
      message: 'Group message sent',
      data: populatedMessage,
    });
  } catch (error) {
    console.error('Send group message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending group message',
    });
  }
};

/**
 * @desc    Get group chat messages
 * @route   GET /api/groups/:groupId/messages
 * @access  Private
 */
const getGroupMessages = async (req, res) => {
  try {
    const { groupId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Verify membership
    const group = await Group.findById(groupId);
    if (!group) {
      return res.status(404).json({ success: false, message: 'Group not found' });
    }

    const isMember = group.members.some(
      (m) => m.userId.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: 'You are not a member of this group',
      });
    }

    const messages = await Message.find({ groupId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('senderId', 'username avatar');

    const total = await Message.countDocuments({ groupId });

    res.status(200).json({
      success: true,
      data: messages.reverse(),
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get group messages error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching group messages',
    });
  }
};

module.exports = {
  createGroup,
  getMyGroups,
  getGroupDetails,
  addMember,
  removeMember,
  sendGroupMessage,
  getGroupMessages,
};
