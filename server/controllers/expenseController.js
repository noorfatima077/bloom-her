const mongoose = require('mongoose');
const Expense = require('../models/Expense');
const asyncHandler = require('../utils/asyncHandler');
const httpError = require('../utils/httpError');
const { getPagination, paginatedResponse } = require('../utils/pagination');
const { EXPENSE_CATEGORIES } = require('../utils/constants');

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const round2 = (n) => Math.round(n * 100) / 100;

// Checks and cleans the request body. Throws a friendly error if anything is wrong.
const readExpenseBody = (body) => {
  const description = typeof body.description === 'string' ? body.description.trim() : '';
  if (!description) throw httpError(400, 'Please describe what the expense was for');
  if (description.length > 100) throw httpError(400, 'Description must be 100 characters or fewer');

  if (!EXPENSE_CATEGORIES.includes(body.category)) throw httpError(400, 'Please choose a category');

  const amount = Number(body.amount);
  if (body.amount === '' || !Number.isFinite(amount) || amount <= 0) {
    throw httpError(400, 'Amount must be greater than 0');
  }
  if (amount > 1000000000) throw httpError(400, 'Amount is too large');

  let date = new Date();
  if (body.date) {
    // The browser sends "YYYY-MM-DD". We store it at noon UTC so the day never shifts.
    if (typeof body.date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(body.date)) {
      throw httpError(400, 'Please enter a valid date');
    }
    date = new Date(`${body.date}T12:00:00.000Z`);
    if (Number.isNaN(date.getTime())) throw httpError(400, 'Please enter a valid date');
    if (date.getTime() > Date.now() + 24 * 60 * 60 * 1000) {
      throw httpError(400, 'Date cannot be in the future');
    }
  }

  return { description, category: body.category, amount: round2(amount), date };
};

// GET /api/expenses?search=&category=&page=1&limit=10
const getExpenses = asyncHandler(async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const filter = { user: req.user._id };

  const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
  if (search) filter.description = { $regex: escapeRegex(search), $options: 'i' };
  if (EXPENSE_CATEGORIES.includes(req.query.category)) filter.category = req.query.category;

  const [items, total, totals] = await Promise.all([
    Expense.find(filter).sort({ date: -1, createdAt: -1 }).skip(skip).limit(limit),
    Expense.countDocuments(filter),
    Expense.aggregate([{ $match: filter }, { $group: { _id: null, totalAmount: { $sum: '$amount' } } }]),
  ]);

  res.json({
    ...paginatedResponse(items, total, page, limit),
    summary: { totalAmount: round2(totals[0]?.totalAmount || 0) },
  });
});

// POST /api/expenses
const createExpense = asyncHandler(async (req, res) => {
  const data = readExpenseBody(req.body);
  const expense = await Expense.create({ ...data, user: req.user._id });
  res.status(201).json({ expense });
});

// PUT /api/expenses/:id
const updateExpense = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid expense');

  const expense = await Expense.findOne({ _id: req.params.id, user: req.user._id });
  if (!expense) throw httpError(404, 'Expense not found');

  Object.assign(expense, readExpenseBody(req.body));
  await expense.save();
  res.json({ expense });
});

// DELETE /api/expenses/:id
const deleteExpense = asyncHandler(async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw httpError(400, 'Invalid expense');

  const expense = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!expense) throw httpError(404, 'Expense not found');
  res.json({ message: 'Expense deleted' });
});

module.exports = { getExpenses, createExpense, updateExpense, deleteExpense };