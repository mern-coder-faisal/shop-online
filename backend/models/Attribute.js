const mongoose = require('mongoose');

const attributeSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    values: [
      {
        name: { type: String, required: true, trim: true },
        image: { type: String, default: '' },
      },
    ],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Attribute', attributeSchema);
