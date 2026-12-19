const mongoose = require('mongoose');

const supportLeadSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true, index: true },
    query: { type: String, default: '' },
    session: { type: mongoose.Schema.Types.ObjectId, ref: 'ChatSession', default: null },
    status: { type: String, enum: ['new', 'contacted', 'resolved'], default: 'new', index: true },
  },
  { timestamps: true }
);

module.exports = mongoose.model('SupportLead', supportLeadSchema);
