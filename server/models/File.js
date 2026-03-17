const mongoose = require('mongoose');

const fileSchema = new mongoose.Schema({
  data: { type: Buffer, required: true },
  mimetype: { type: String, required: true },
  originalName: { type: String, required: true },
  size: { type: Number, required: true },
  uploadedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  createdAt: { type: Date, default: Date.now },
});

// Auto-delete files after 10 minutes (600 seconds)
fileSchema.index({ createdAt: 1 }, { expireAfterSeconds: 600 });

const File = mongoose.model('File', fileSchema);

module.exports = File;
