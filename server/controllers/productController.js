const Product = require('../models/product');
const asyncHandler = require('../utils/asyncHandler');
const { getPagination, paginatedResponse } = require('../utils/pagination');
const { PRODUCT_CATEGORIES } = require('../utils/constants');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const toNumber = (value) =>
  value === '' || value === null || value === undefined ? NaN : Number(value);

// Checks the request body. Throws a friendly error if anything is wrong.
const readProductBody = (body, res) => {
  const errors = [];

  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const { category } = body;
  const costPrice = toNumber(body.costPrice);
  const sellingPrice = toNumber(body.sellingPrice);
  const stock = toNumber(body.stock);
  const minStockLevel = toNumber(body.minStockLevel);

  if (!name) errors.push('Product name is required');
  else if (name.length > 100) errors.push('Product name must be 100 characters or fewer');
  if (!PRODUCT_CATEGORIES.includes(category)) errors.push('Please choose a category');
  if (!Number.isFinite(costPrice) || costPrice < 0) errors.push('Cost price must be 0 or more');
  if (!Number.isFinite(sellingPrice) || sellingPrice <= 0) errors.push('Selling price must be greater than 0');
  if (!Number.isInteger(stock) || stock < 0) errors.push('Stock must be a whole number (0 or more)');
  if (!Number.isInteger(minStockLevel) || minStockLevel < 0) {
    errors.push('Minimum stock must be a whole number (0 or more)');
  }

  if (errors.length) {
    res.status(400);
    throw new Error(errors.join('. '));
  }

  return { name, category, costPrice, sellingPrice, stock, minStockLevel };
};

const nameTaken = (userId, name, excludeId) => {
  const filter = { user: userId, name };
  if (excludeId) filter._id = { $ne: excludeId };
  return Product.exists(filter).collation({ locale: 'en', strength: 2 });
};

// GET /api/products?search=&category=&lowStock=true&page=1&limit=10
const getProducts = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const filter = { user: req.user._id };

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.name = { $regex: escapeRegex(search), $options: 'i' };
  if (PRODUCT_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;
  if (req.query.lowStock === 'true') filter.$expr = { $lte: ['$stock', '$minStockLevel'] };

  const [items, total] = await Promise.all([
    Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Product.countDocuments(filter),
  ]);

  res.json(paginatedResponse(items, total, page, limit));
});

// POST /api/products
const createProduct = asyncHandler(async (req, res) => {
  const data = readProductBody(req.body, res);

  if (await nameTaken(req.user._id, data.name)) {
    res.status(409);
    throw new Error('You already have a product with this name');
  }

  const product = await Product.create({ ...data, user: req.user._id });
  res.status(201).json({ product });
});

// PUT /api/products/:id
const updateProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOne({ _id: req.params.id, user: req.user._id });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }

  const data = readProductBody(req.body, res);

  if (await nameTaken(req.user._id, data.name, product._id)) {
    res.status(409);
    throw new Error('You already have a product with this name');
  }

  Object.assign(product, data);
  await product.save();
  res.json({ product });
});

// DELETE /api/products/:id
const deleteProduct = asyncHandler(async (req, res) => {
  const product = await Product.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!product) {
    res.status(404);
    throw new Error('Product not found');
  }
  res.json({ message: 'Product deleted' });
});

module.exports = { getProducts, createProduct, updateProduct, deleteProduct };