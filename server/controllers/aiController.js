const Product = require('../models/product');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { extractTransaction, describeAiError } = require('../services/aiService');
const { EXPENSE_CATEGORIES } = require('../utils/constants');
const { parseWithRules } = require('../services/ruleParser');

const round2 = (n) => Math.round(n * 100) / 100;
const positive = (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

// "Dresses" and "dress" should look the same when comparing names
const simplify = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map((w) => (w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w))
    .join(' ');

const findProduct = (item, products) => {
  // 1. The AI picked an exact name from the catalog
  if (item.productName) {
    const exact = products.find((p) => p.name.toLowerCase() === String(item.productName).toLowerCase());
    if (exact) return exact;
  }
  // 2. Otherwise accept a match only if exactly one product fits
  const mention = simplify(item.productMention || item.productName);
  if (mention.length < 3) return null;
  const candidates = products.filter((p) => {
    const name = simplify(p.name);
    return name.length >= 3 && (name.includes(mention) || mention.includes(name));
  });
  return candidates.length === 1 ? candidates[0] : null;
};

const parseToday = (value) =>
  /^\d{4}-\d{2}-\d{2}$/.test(String(value)) && !Number.isNaN(new Date(`${value}T12:00:00Z`).getTime())
    ? value
    : new Date().toISOString().slice(0, 10);

const dateFor = (today, daysAgo) => {
  const days = Number.isInteger(daysAgo) ? Math.min(Math.max(daysAgo, 0), 60) : 0;
  const d = new Date(`${today}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
};

const buildSale = (ai, products, today) => {
  const warnings = [];
  const total = positive(ai.totalAmount);
  const rawItems = Array.isArray(ai.items) ? ai.items.slice(0, 10) : [];

  if (rawItems.length === 0) {
    return {
      type: 'unknown',
      message: 'This looks like a sale, but I could not tell which product you sold. Please include the product name.',
    };
  }

  const items = rawItems.map((raw) => {
    const product = findProduct(raw, products);
    const name = product ? product.name : String(raw.productMention || raw.productName || 'item').slice(0, 60);
    const quantity = Number.isInteger(raw.quantity) && raw.quantity >= 1 ? raw.quantity : null;
    let unitPrice = positive(raw.unitPrice);

    if (!product) warnings.push(`I could not match "${name}" to one of your products. Please choose the right one below.`);
    if (!quantity) warnings.push(`I could not find the quantity for "${name}". Please enter it.`);

    // One product and a total: the price of one piece is calculated here, not by the AI
    if (!unitPrice && total && rawItems.length === 1 && quantity) {
      unitPrice = round2(total / quantity);
    }
    // No price at all: fall back to the product's normal selling price
    if (!unitPrice && product) {
      unitPrice = product.sellingPrice;
      warnings.push(`The price of "${product.name}" comes from your product list. Change it if you charged differently.`);
    }
    if (!unitPrice) warnings.push(`I could not find a price for "${name}". Please enter it.`);

    return {
      productId: product ? String(product._id) : '',
      quantity: quantity ?? '',
      unitPrice: unitPrice ?? '',
    };
  });

  if (total && items.every((i) => i.quantity !== '' && i.unitPrice !== '')) {
    const sum = round2(items.reduce((s, i) => s + i.quantity * i.unitPrice, 0));
    if (Math.abs(sum - total) > 0.5) {
      warnings.push(`The items add up to PKR ${sum}, but you said PKR ${total}. Please check the prices.`);
    }
  }

  return {
    type: 'sale',
    warnings,
    draft: {
      customerName: typeof ai.customerName === 'string' ? ai.customerName.trim().slice(0, 100) : '',
      orderDate: dateFor(today, ai.daysAgo),
      status: 'Completed',
      items,
    },
  };
};

const buildExpense = (ai, today) => {
  const warnings = [];
  const amount = positive(ai.totalAmount);
  if (!amount) warnings.push('I could not find the amount. Please enter it.');

  let category = ai.category;
  if (!EXPENSE_CATEGORIES.includes(category)) {
    category = 'Other';
    warnings.push('I was not sure about the category. Please check it.');
  }

  const description = typeof ai.description === 'string' ? ai.description.trim().slice(0, 100) : '';
  if (!description) warnings.push('Please add a short description of what the money was spent on.');

  return {
    type: 'expense',
    warnings,
    draft: {
      description,
      category,
      amount: amount ? String(round2(amount)) : '',
      date: dateFor(today, ai.daysAgo),
    },
  };
};

// POST /api/ai/parse   body: { text, today: 'YYYY-MM-DD' }
const parseTransaction = asyncHandler(async (req, res) => {
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  if (text.length < 3) {
    throw httpError(400, 'Please type what happened, for example "Sold 3 dresses for 4500".');
  }
  if (text.length > 500) throw httpError(400, 'Please keep your message under 500 characters.');

  const today = parseToday(req.body.today);

  // Same order and limit as the Orders form, so both see the same products
  const products = await Product.find({ user: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select('name stock sellingPrice');

      let ai;
  try {
    ai = await extractTransaction(
      text,
      products.map((p) => p.name)
    );
  } catch (error) {
    console.error('AI error:', error.message);
    // The AI is unavailable: try the basic pattern reader before giving up
    ai = parseWithRules(text);
    if (!ai) {
      throw httpError(
        503,
        describeAiError(error, 'The AI assistant is not available right now. You can still add this manually.')
      );
    }
  }

  if (ai.type === 'sale') return res.json(buildSale(ai, products, today));
  if (ai.type === 'expense') return res.json(buildExpense(ai, today));

  res.json({
    type: 'unknown',
    message:
      'I could not tell whether this is a sale or an expense. Try something like "Sold 3 dresses for 4500" or "Spent 500 on packaging".',
  });
});

module.exports = { parseTransaction };