const Friend = require('../models/Friend');
const User = require('../models/User');
const Notification = require('../models/Notification');

/**
 * @desc    Send a friend request or accept an existing one
 * @route   POST /api/friends/add
 * @access  Private
 */
const addFriend = async (req, res) => {
  try {
    const { friendUniqueId } = req.body;
    const userId = req.user._id;

    // Find friend by uniqueId
    const friend = await User.findOne({ uniqueId: friendUniqueId });

    if (!friend) {
      return res.status(404).json({
        success: false,
        message: 'User not found with this ID',
      });
    }

    // Prevent adding self
    if (friend._id.toString() === userId.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot add yourself as a friend',
      });
    }

    // Check if friendship already exists
    const existingFriendship = await Friend.findOne({
      $or: [
        { userId, friendId: friend._id },
        { userId: friend._id, friendId: userId },
      ],
    });

    if (existingFriendship) {
      if (existingFriendship.status === 'accepted') {
        return res.status(400).json({
          success: false,
          message: 'You are already friends',
        });
      }

      // Accept pending request if the other person sent it
      if (
        existingFriendship.userId.toString() === friend._id.toString() &&
        existingFriendship.status === 'pending'
      ) {
        existingFriendship.status = 'accepted';
        await existingFriendship.save();

        // Create notification for the friend
        const notification = await Notification.create({
          userId: friend._id,
          type: 'friend_accepted',
          referenceId: userId,
          fromUser: userId,
          title: 'Friend Request Accepted',
          body: `${req.user.username} accepted your friend request`,
        });

        // Real-time Push via Socket.io
        const io = req.app.get('io');
        if (io) {
          io.to(friend._id.toString()).emit('notification:new', notification);
          // Also broadcast status change to the new friend immediately
          io.to(friend._id.toString()).emit('user:status-change', {
            userId: req.user._id,
            isOnline: true,
            lastSeen: null,
          });
          io.to(req.user._id.toString()).emit('user:status-change', {
            userId: friend._id,
            isOnline: friend.isOnline,
            lastSeen: friend.lastSeen,
          });
        }

        return res.status(200).json({
          success: true,
          message: 'Friend request accepted',
          data: existingFriendship,
        });
      }

      return res.status(400).json({
        success: false,
        message: 'Friend request already sent',
      });
    }

    // Create new friend request
    const friendship = await Friend.create({
      userId,
      friendId: friend._id,
      status: 'pending',
    });

    // Create notification for the friend
    const notification = await Notification.create({
      userId: friend._id,
      type: 'friend_request',
      referenceId: friendship._id,
      fromUser: userId,
      title: 'New Friend Request',
      body: `${req.user.username} sent you a friend request`,
    });

    // Real-time Push via Socket.io
    const io = req.app.get('io');
    if (io) {
      // We must populate the fromUser for the frontend UI notification
      const populatedNotif = await Notification.findById(notification._id).populate('fromUser', 'username avatar uniqueId _id');
      io.to(friend._id.toString()).emit('notification:new', populatedNotif);
    }

    res.status(201).json({
      success: true,
      message: 'Friend request sent',
      data: friendship,
    });
  } catch (error) {
    console.error('Add friend error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while adding friend',
    });
  }
};

/**
 * @desc    Get list of accepted friends (with online status)
 * @route   GET /api/friends
 * @access  Private
 */
const getFriends = async (req, res) => {
  try {
    const userId = req.user._id;

    const friendships = await Friend.find({
      $or: [{ userId }, { friendId: userId }],
      status: 'accepted',
    })
      .populate('userId', 'username uniqueId avatar isOnline lastSeen publicKey')
      .populate('friendId', 'username uniqueId avatar isOnline lastSeen publicKey');

    // Map to return the friend's data (not the current user's)
    const friends = friendships.map((f) => {
      const friendData =
        f.userId._id.toString() === userId.toString() ? f.friendId : f.userId;
      return {
        _id: friendData._id,
        username: friendData.username,
        uniqueId: friendData.uniqueId,
        avatar: friendData.avatar,
        isOnline: friendData.isOnline,
        lastSeen: friendData.lastSeen,
        publicKey: friendData.publicKey,
        friendshipId: f._id,
      };
    });

    res.status(200).json({
      success: true,
      count: friends.length,
      data: friends,
    });
  } catch (error) {
    console.error('Get friends error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching friends',
    });
  }
};

/**
 * @desc    Get pending friend requests
 * @route   GET /api/friends/pending
 * @access  Private
 */
const getPendingRequests = async (req, res) => {
  try {
    const userId = req.user._id;

    const pendingRequests = await Friend.find({
      friendId: userId,
      status: 'pending',
    }).populate('userId', 'username uniqueId avatar');

    res.status(200).json({
      success: true,
      count: pendingRequests.length,
      data: pendingRequests,
    });
  } catch (error) {
    console.error('Get pending requests error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching pending requests',
    });
  }
};

/**
 * @desc    Remove a friend (unfriend)
 * @route   DELETE /api/friends/:friendId
 * @access  Private
 */
const removeFriend = async (req, res) => {
  try {
    const userId = req.user._id;
    const { friendId } = req.params;

    // Delete the friendship document
    const result = await Friend.findOneAndDelete({
      $or: [
        { userId, friendId },
        { userId: friendId, friendId: userId },
      ],
    });

    if (!result) {
      return res.status(404).json({
        success: false,
        message: 'Friendship not found',
      });
    }

    // Also delete all messages between them
    const Message = require('../models/Message');
    await Message.deleteMany({
      $or: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
    });

    res.status(200).json({
      success: true,
      message: 'Friend removed and chat history cleared',
    });
  } catch (error) {
    console.error('Remove friend error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while removing friend',
    });
  }
};

module.exports = { addFriend, getFriends, getPendingRequests, removeFriend };
