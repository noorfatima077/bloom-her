const mongoose = require('mongoose');
const { PRODUCT_CATEGORIES } = require('../utils/constants');

const productSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true, trim: true, maxlength: 100 },
    category: { type: String, required: true, enum: PRODUCT_CATEGORIES },
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    stock: { type: Number, required: true, min: 0, default: 0 },
    minStockLevel: { type: Number, required: true, min: 0, default: 5 },
  },
  { timestamps: true, toJSON: { virtuals: true }, toObject: { virtuals: true } }
);

// Calculated automatically, never typed in by the user
productSchema.virtual('profitPerUnit').get(function () {
  return Math.round((this.sellingPrice - this.costPrice) * 100) / 100;
});

productSchema.virtual('marginPercent').get(function () {
  if (!this.sellingPrice) return 0;
  return Math.round(((this.sellingPrice - this.costPrice) / this.sellingPrice) * 1000) / 10;
});

productSchema.virtual('isLowStock').get(function () {
  return this.stock <= this.minStockLevel;
});

// Indexes make lookups fast
productSchema.index({ user: 1, createdAt: -1 });
// One product name per user (case-insensitive: "Dress" and "dress" count as the same)
productSchema.index({ user: 1, name: 1 }, { unique: true, collation: { locale: 'en', strength: 2 } });

module.exports = mongoose.model('Product', productSchema);