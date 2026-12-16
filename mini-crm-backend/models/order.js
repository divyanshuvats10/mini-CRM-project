const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    // Linked to the customer by email for simplicity.
    customerEmail: { type: String, required: true, lowercase: true, trim: true, index: true },
    amount: { type: Number, required: true, min: 0 },
    date: { type: Date, default: Date.now },
    items: [{ type: String, trim: true }],
  },
  { timestamps: true }
);

module.exports = mongoose.model('Order', orderSchema);
