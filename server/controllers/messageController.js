const Message = require('../models/Message');

/**
 * @desc    Send a message
 * @route   POST /api/messages/send
 * @access  Private
 */
const sendMessage = async (req, res) => {
  try {
    const senderId = req.user._id;
    const { receiverId, groupId, messageText, messageType, fileUrl, isGhost, ephemeralIV, authTag } =
      req.body;

    // Validate that either receiverId or groupId is provided
    if (!receiverId && !groupId) {
      return res.status(400).json({
        success: false,
        message: 'Either receiverId or groupId is required',
      });
    }

    // Don't persist ghost messages
    if (isGhost) {
      return res.status(200).json({
        success: true,
        message: 'Ghost message relayed (not stored)',
        data: {
          senderId,
          receiverId,
          messageText,
          messageType: messageType || 'text',
          isGhost: true,
          timestamp: new Date(),
        },
      });
    }

    const message = await Message.create({
      senderId,
      receiverId: receiverId || null,
      groupId: groupId || null,
      messageText,
      fileUrl: fileUrl || '',
      messageType: messageType || 'text',
      status: 'sent',
      isGhost: false,
      ephemeralIV: ephemeralIV || '',
      authTag: authTag || '',
    });

    const populatedMessage = await message.populate([
      { path: 'senderId', select: 'username avatar' },
      { path: 'receiverId', select: 'username avatar' },
    ]);

    res.status(201).json({
      success: true,
      message: 'Message sent',
      data: populatedMessage,
    });
  } catch (error) {
    console.error('Send message error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while sending message',
    });
  }
};

/**
 * @desc    Update message delivery/read status
 * @route   PATCH /api/messages/status
 * @access  Private
 */
const updateStatus = async (req, res) => {
  try {
    const { messageId, status } = req.body;

    if (!['delivered', 'read'].includes(status)) {
      return res.status(400).json({
        success: false,
        message: 'Status must be "delivered" or "read"',
      });
    }

    const message = await Message.findById(messageId);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: 'Message not found',
      });
    }

    // Only the receiver can update status
    if (message.receiverId.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Only the recipient can update message status',
      });
    }

    // Prevent downgrading status (read → delivered)
    const statusOrder = { sent: 0, delivered: 1, read: 2 };
    if (statusOrder[status] <= statusOrder[message.status]) {
      return res.status(400).json({
        success: false,
        message: `Cannot change status from "${message.status}" to "${status}"`,
      });
    }

    message.status = status;
    await message.save();

    res.status(200).json({
      success: true,
      message: `Message marked as ${status}`,
      data: { messageId: message._id, status: message.status },
    });
  } catch (error) {
    console.error('Update message status error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating message status',
    });
  }
};

module.exports = { sendMessage, updateStatus };
