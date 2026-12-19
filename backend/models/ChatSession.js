const mongoose = require('mongoose');

const chatSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    status: {
      type: String,
      enum: ['bot', 'waiting_for_agent', 'live_agent', 'closed'],
      default: 'bot',
      index: true,
    },
    visitorName: { type: String, default: '' },
    visitorPhone: { type: String, default: '' },
    lead: { type: mongoose.Schema.Types.ObjectId, ref: 'SupportLead', default: null },
    lastMessageAt: { type: Date, default: Date.now },
    unreadAdmin: { type: Number, default: 0 },
    unreadVisitor: { type: Number, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model('ChatSession', chatSessionSchema);
