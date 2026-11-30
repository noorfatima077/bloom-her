const mongoose = require('mongoose');

// One row inside an order. Price and cost are saved at the time of sale.
const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
    name: { type: String, required: true },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true, min: 0 },
    unitCost: { type: Number, required: true, min: 0 },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    customerName: { type: String, required: true, trim: true, maxlength: 100 },
    items: {
      type: [orderItemSchema],
      validate: [(items) => items.length > 0, 'An order needs at least one product'],
    },
    total: { type: Number, required: true, min: 0 },
    totalCost: { type: Number, required: true, min: 0 },
    status: { type: String, enum: ['Pending', 'Completed', 'Cancelled'], default: 'Pending' },
    orderDate: { type: Date, default: Date.now },
    stockDeducted: { type: Boolean, default: false }, // extra safety: stock can only be deducted once
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

orderSchema.virtual('profit').get(function () {
  return Math.round((this.total - this.totalCost) * 100) / 100;
});

// Fast lists and dashboard queries
orderSchema.index({ user: 1, orderDate: -1 });
orderSchema.index({ user: 1, status: 1, orderDate: -1 });

module.exports = mongoose.model('Order', orderSchema);