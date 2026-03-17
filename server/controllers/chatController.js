const Message = require('../models/Message');

/**
 * @desc    Get chat history between current user and a friend
 * @route   GET /api/chats/:friendId
 * @access  Private
 */
const getChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { friendId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    const messages = await Message.find({
      $or: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
      isGhost: false, // Exclude ghost messages
    })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate('senderId', 'username avatar')
      .populate('receiverId', 'username avatar');

    const total = await Message.countDocuments({
      $or: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
      isGhost: false,
    });

    res.status(200).json({
      success: true,
      data: messages.reverse(), // Return in chronological order
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Get chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching chat history',
    });
  }
};

/**
 * @desc    Delete chat history between current user and a friend
 * @route   DELETE /api/chats/:friendId
 * @access  Private
 */
const deleteChatHistory = async (req, res) => {
  try {
    const userId = req.user._id;
    const { friendId } = req.params;

    await Message.deleteMany({
      $or: [
        { senderId: userId, receiverId: friendId },
        { senderId: friendId, receiverId: userId },
      ],
    });

    res.status(200).json({
      success: true,
      message: 'Chat history deleted',
    });
  } catch (error) {
    console.error('Delete chat history error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting chat history',
    });
  }
};

module.exports = { getChatHistory, deleteChatHistory };
