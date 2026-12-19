const mongoose = require('mongoose');

const chatMessageSchema = new mongoose.Schema(
  {
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatSession', required: true, index: true },
    sender: { type: String, enum: ['user', 'bot', 'admin', 'system'], required: true },
    text: { type: String, default: '' },
    // Product cards attached to a bot reply
    products: [
      {
        _id: mongoose.Schema.Types.ObjectId,
        name: String,
        slug: String,
        price: Number,
        image: String,
        url: String,
      },
    ],
  },
  { timestamps: true }
);

chatMessageSchema.index({ session: 1, createdAt: 1 });

module.exports = mongoose.model('ChatMessage', chatMessageSchema);
