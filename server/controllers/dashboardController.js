const Order = require('../models/order');
const Expense = require('../models/Expense');
const Product = require('../models/product');
const asyncHandler = require('../utils/asyncHandler');
const { RANGES, getRange, toOffsetString } = require('../utils/dateRange');

const round2 = (n) => Math.round((n || 0) * 100) / 100;

const clampInt = (value, min, max, fallback) => {
  const n = parseInt(value, 10);
  return Number.isFinite(n) ? Math.min(Math.max(n, min), max) : fallback;
};

// GET /api/dashboard?range=today|week|month&tzOffset=-300
const getDashboard = asyncHandler(async (req, res) => {
  const range = RANGES.includes(req.query.range) ? req.query.range : 'month';
  const tzOffset = clampInt(req.query.tzOffset, -840, 840, 0);
  const userId = req.user._id;

  const { start, end, chartStart, chartEnd, days } = getRange(range, tzOffset);
  const timezone = toOffsetString(tzOffset);

  const inRange = { $gte: start, $lt: end };
  const chartRange = { $gte: chartStart, $lt: chartEnd };
  const completedInRange = { user: userId, status: 'Completed', orderDate: inRange };
  const lowStockFilter = { user: userId, $expr: { $lte: ['$stock', '$minStockLevel'] } };

  const [
    salesAgg,
    pendingOrders,
    expenseAgg,
    salesByDay,
    expensesByDay,
    productAgg,
    lowStockItems,
    lowStockCount,
    recentOrders,
    recentExpenses,
  ] = await Promise.all([
    // Cards: completed sales only
    Order.aggregate([
      { $match: completedInRange },
      { $group: { _id: null, revenue: { $sum: '$total' }, orders: { $sum: 1 } } },
    ]),
    Order.countDocuments({ user: userId, status: 'Pending', orderDate: inRange }),
    Expense.aggregate([
      { $match: { user: userId, date: inRange } },
      { $group: { _id: null, total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),

    // Chart: totals per day
    Order.aggregate([
      { $match: { user: userId, status: 'Completed', orderDate: chartRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$orderDate', timezone } },
          revenue: { $sum: '$total' },
        },
      },
    ]),
    Expense.aggregate([
      { $match: { user: userId, date: chartRange } },
      {
        $group: {
          _id: { $dateToString: { format: '%Y-%m-%d', date: '$date', timezone } },
          expenses: { $sum: '$amount' },
        },
      },
    ]),

    // Best sellers and product performance
    Order.aggregate([
      { $match: completedInRange },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          name: { $first: '$items.name' },
          units: { $sum: '$items.quantity' },
          revenue: { $sum: { $multiply: ['$items.quantity', '$items.unitPrice'] } },
          profit: {
            $sum: {
              $multiply: ['$items.quantity', { $subtract: ['$items.unitPrice', '$items.unitCost'] }],
            },
          },
        },
      },
      { $sort: { units: -1, revenue: -1 } },
      { $limit: 6 },
    ]),

    // Low stock (current inventory, not tied to the date filter)
    Product.find(lowStockFilter).sort({ stock: 1 }).limit(5).select('name stock minStockLevel'),
    Product.countDocuments(lowStockFilter),

    // Recent activity (not tied to the date filter)
    Order.find({ user: userId, status: { $ne: 'Cancelled' } })
      .sort({ orderDate: -1, createdAt: -1 })
      .limit(8)
      .select('customerName total status orderDate items'),
    Expense.find({ user: userId })
      .sort({ date: -1, createdAt: -1 })
      .limit(8)
      .select('description category amount date'),
  ]);

  const sales = salesAgg[0] || { revenue: 0, orders: 0 };
  const expenses = expenseAgg[0] || { total: 0, count: 0 };

  // Fill days that had no activity with zeros so the chart has no gaps
  const revenueByDay = new Map(salesByDay.map((r) => [r._id, r.revenue]));
  const expenseByDay = new Map(expensesByDay.map((r) => [r._id, r.expenses]));
  const chart = days.map((day) => ({
    date: day,
    revenue: round2(revenueByDay.get(day)),
    expenses: round2(expenseByDay.get(day)),
  }));

  const recent = [
    ...recentOrders.map((o) => ({
      id: String(o._id),
      type: 'sale',
      title: o.customerName,
      subtitle: o.items.map((i) => `${i.quantity} × ${i.name}`).join(', '),
      amount: o.total,
      status: o.status,
      date: o.orderDate,
    })),
    ...recentExpenses.map((e) => ({
      id: String(e._id),
      type: 'expense',
      title: e.description,
      subtitle: e.category,
      amount: e.amount,
      date: e.date,
    })),
  ]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 8);

  res.json({
    range,
    stats: {
      sales: round2(sales.revenue),
      expenses: round2(expenses.total),
      netProfit: round2(sales.revenue - expenses.total),
      orders: sales.orders,
      pendingOrders,
      expenseCount: expenses.count,
    },
    chart,
    products: productAgg.map((p) => ({
      productId: p._id,
      name: p.name,
      units: p.units,
      revenue: round2(p.revenue),
      profit: round2(p.profit),
    })),
    lowStock: {
      count: lowStockCount,
      items: lowStockItems.map((p) => ({
        id: String(p._id),
        name: p.name,
        stock: p.stock,
        minStockLevel: p.minStockLevel,
      })),
    },
    recent,
  });
});

module.exports = { getDashboard };