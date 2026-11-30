const mongoose = require('mongoose');
const Order = require('../models/order');
const Product = require('../models/product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getPagination, paginatedResponse } = require('../utils/pagination');

const ORDER_STATUSES = ['Pending', 'Completed', 'Cancelled'];
const MAX_ITEMS = 30;

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const round2 = (n) => Math.round(n * 100) / 100;

// Checks and cleans the request body. Throws a friendly error if anything is wrong.
const readOrderBody = (body) => {
  const customerName =
    typeof body.customerName === 'string' && body.customerName.trim()
      ? body.customerName.trim()
      : 'Walk-in customer';
  if (customerName.length > 100) throw httpError(400, 'Customer name must be 100 characters or fewer');

  const status = body.status === undefined ? 'Pending' : body.status;
  if (!['Pending', 'Completed'].includes(status)) {
    throw httpError(400, 'A new order can only be Pending or Completed');
  }
  let orderDate = new Date();
  if (body.orderDate) {
    // The browser sends "YYYY-MM-DD". Store it at noon UTC so the day never shifts between time zones.
    if (typeof body.orderDate !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.orderDate)) {
      throw httpError(400, 'Please enter a valid order date');
    }
    orderDate = new Date(`${body.orderDate}T12:00:00.000Z`);
    if (Number.isNaN(orderDate.getTime())) throw httpError(400, 'Please enter a valid order date');
    if (orderDate.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      throw httpError(400, 'Order date cannot be in the future');
    }
  }

  if (!Array.isArray(body.items) || body.items.length === 0) {
    throw httpError(400, 'Add at least one product to the order');
  }
  if (body.items.length > MAX_ITEMS) throw httpError(400, `An order can have at most ${MAX_ITEMS} products`);

  // If the same product appears on two rows, add the quantities together
  const merged = new Map();
  for (const item of body.items) {
    const productId = String(item?.productId || '');
    if (!mongoose.isValidObjectId(productId)) throw httpError(400, 'Please choose a product for every row');

    const quantity = Number(item.quantity);
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 100000) {
      throw httpError(400, 'Quantity must be a whole number of 1 or more');
    }

    let unitPrice;
    if (item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '') {
      unitPrice = Number(item.unitPrice);
      if (!Number.isFinite(unitPrice) || unitPrice < 0) throw httpError(400, 'Price must be 0 or more');
    }

    const existing = merged.get(productId);
    if (existing) existing.quantity += quantity;
    else merged.set(productId, { productId, quantity, unitPrice });
  }

  return { customerName, status, orderDate, rawItems: [...merged.values()] };
};

// Runs several database steps as one all-or-nothing unit
const inTransaction = async (work) => {
  const session = await mongoose.startSession();
  try {
    await session.withTransaction(() => work(session));
  } finally {
    await session.endSession();
  }
};

// Reduces stock. The condition "stock >= quantity" makes overselling impossible,
// even if two requests arrive at the same moment.
const deductStock = async (items, userId, session) => {
  for (const item of items) {
    const result = await Product.updateOne(
      { _id: item.product, user: userId, stock: { $gte: item.quantity } },
      { $inc: { stock: -item.quantity } },
      { session }
    );
    if (result.modifiedCount !== 1) {
      throw httpError(409, `Not enough stock for "${item.name}"`);
    }
  }
};

// GET /api/orders?status=&search=&page=1&limit=10
const getOrders = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const filter = { user: req.user._id };

  if (ORDER_STATUSES.includes(req.query.status)) filter.status = req.query.status;

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.customerName = { $regex: escapeRegex(search), $options: 'i' };

  const [items, total] = await Promise.all([
    Order.find(filter).sort({ orderDate: -1, createdAt: -1 }).skip(skip).limit(limit),
    Order.countDocuments(filter),
  ]);

  res.json(paginatedResponse(items, total, page, limit));
});

// POST /api/orders
const createOrder = asyncHandler(async (req, res) => {
  const { customerName, status, orderDate, rawItems } = readOrderBody(req.body);
  const userId = req.user._id;

  const products = await Product.find({
    _id: { $in: rawItems.map((i) => i.productId) },
    user: userId,
  });
  const byId = new Map(products.map((p) => [String(p._id), p]));

  const items = rawItems.map((raw) => {
    const product = byId.get(raw.productId);
    if (!product) throw httpError(400, 'One of the selected products no longer exists');
    if (raw.quantity > product.stock) {
      throw httpError(409, `Only ${product.stock} of "${product.name}" in stock`);
    }
    return {
      product: product._id,
      name: product.name,
      quantity: raw.quantity,
      unitPrice: raw.unitPrice ?? product.sellingPrice,
      unitCost: product.costPrice,
    };
  });

  // The server calculates the totals, never the browser
  const total = round2(items.reduce((sum, i) => sum + i.quantity * i.unitPrice, 0));
  const totalCost = round2(items.reduce((sum, i) => sum + i.quantity * i.unitCost, 0));

  const data = {
    user: userId,
    customerName,
    items,
    total,
    totalCost,
    status,
    orderDate,
    stockDeducted: status === 'Completed',
  };

  let order;
  if (status === 'Completed') {
    await inTransaction(async (session) => {
      await deductStock(items, userId, session);
      [order] = await Order.create([data], { session });
    });
  } else {
    order = await Order.create(data);
  }

  res.status(201).json({ order });
});

// PATCH /api/orders/:id/status   body: { status: 'Completed' | 'Cancelled' }
const updateOrderStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status } = req.body;
  const userId = req.user._id;

  if (!mongoose.isValidObjectId(id)) throw httpError(400, 'Invalid order');
  if (!['Completed', 'Cancelled'].includes(status)) {
    throw httpError(400, 'Status must be Completed or Cancelled');
  }

  const order = await Order.findOne({ _id: id, user: userId });
  if (!order) throw httpError(404, 'Order not found');
  if (order.status !== 'Pending') {
    throw httpError(409, `This order is already ${order.status.toLowerCase()} and cannot be changed`);
  }

  let updated;

  if (status === 'Cancelled') {
    updated = await Order.findOneAndUpdate(
      { _id: id, user: userId, status: 'Pending' },
      { status: 'Cancelled' },
      { new: true }
    );
    if (!updated) throw httpError(409, 'This order was already updated. Please refresh the page.');
  } else {
    await inTransaction(async (session) => {
      // Only one request can win this step, so stock can never be deducted twice
      updated = await Order.findOneAndUpdate(
        { _id: id, user: userId, status: 'Pending', stockDeducted: false },
        { status: 'Completed', stockDeducted: true },
        { new: true, session }
      );
      if (!updated) throw httpError(409, 'This order was already updated. Please refresh the page.');
      await deductStock(updated.items, userId, session);
    });
  }

  res.json({ order: updated });
});

module.exports = { getOrders, createOrder, updateOrderStatus };