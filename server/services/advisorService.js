const Order = require('../models/order');
const Expense = require('../models/Expense');
const Product = require('../models/product');
const { getRange, getLastMonth } = require('../utils/dateRange');

const DAY = 24 * 60 * 60 * 1000;
const round1 = (n) => Math.round((n || 0) * 10) / 10;
const round2 = (n) => Math.round((n || 0) * 100) / 100;
const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });

// A label like "November 2026" for a month that starts at this UTC date
const monthLabel = (utcDate) =>
  utcDate.toLocaleDateString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });

const salesPipeline = (match) => [
  { $match: match },
  { $group: { _id: null, sales: { $sum: '$total' }, cost: { $sum: '$totalCost' }, orders: { $sum: 1 } } },
];

const buildBusinessSnapshot = async (userId, tzOffset) => {
  const now = new Date();
  const offsetMs = tzOffset * 60 * 1000;
  const month = getRange('month', tzOffset, now);
  const last = getLastMonth(tzOffset, now);
  const since30 = new Date(now.getTime() - 30 * DAY);

  const inMonth = { $gte: month.start, $lt: month.end };
  const inLast = { $gte: last.start, $lt: last.end };
  const within = (field, range) => ({
    $and: [{ $gte: [field, range.start] }, { $lt: [field, range.end] }],
  });

  const qty = '$items.quantity';
  const price = '$items.unitPrice';
  const profitPerLine = { $multiply: [qty, { $subtract: [price, '$items.unitCost'] }] };

  const [orderFacet, statusCounts, expenseRows, productStats, products] = await Promise.all([
    // Completed sales per period
    Order.aggregate([
      { $match: { user: userId, status: 'Completed' } },
      {
        $facet: {
          allTime: salesPipeline({}),
          thisMonth: salesPipeline({ orderDate: inMonth }),
          lastMonth: salesPipeline({ orderDate: inLast }),
          first: [{ $group: { _id: null, firstDate: { $min: '$orderDate' } } }],
        },
      },
    ]),
    Order.aggregate([{ $match: { user: userId } }, { $group: { _id: '$status', count: { $sum: 1 } } }]),

    // Spending per category
    Expense.aggregate([
      { $match: { user: userId } },
      {
        $group: {
          _id: '$category',
          allTime: { $sum: '$amount' },
          thisMonth: { $sum: { $cond: [within('$date', month), '$amount', 0] } },
          lastMonth: { $sum: { $cond: [within('$date', last), '$amount', 0] } },
        },
      },
    ]),

    // Sales per product
    Order.aggregate([
      { $match: { user: userId, status: 'Completed' } },
      { $unwind: '$items' },
      {
        $group: {
          _id: '$items.product',
          unitsAll: { $sum: qty },
          profitAll: { $sum: profitPerLine },
          units30: { $sum: { $cond: [{ $gte: ['$orderDate', since30] }, qty, 0] } },
          profit30: { $sum: { $cond: [{ $gte: ['$orderDate', since30] }, profitPerLine, 0] } },
        },
      },
    ]),

    Product.find({ user: userId }).sort({ createdAt: -1 }).limit(60).lean(),
  ]);

  const facet = orderFacet[0] || {};
  const firstDate = facet.first?.[0]?.firstDate || null;
  // Sales rates use the days since the first sale (at most 30), so a new shop is not under-counted
  const windowDays = firstDate ? Math.min(30, Math.max(1, Math.ceil((now - firstDate) / DAY))) : 30;

  const expenseTotals = expenseRows.reduce(
    (sum, e) => ({
      allTime: sum.allTime + e.allTime,
      thisMonth: sum.thisMonth + e.thisMonth,
      lastMonth: sum.lastMonth + e.lastMonth,
    }),
    { allTime: 0, thisMonth: 0, lastMonth: 0 }
  );

  const period = (rows, expenses) => {
    const r = rows?.[0] || { sales: 0, cost: 0, orders: 0 };
    return {
      sales: round2(r.sales),
      expenses: round2(expenses),
      netProfit: round2(r.sales - expenses), // same as the Dashboard
      productProfit: round2(r.sales - r.cost), // sales minus the cost price of what was sold
      completedOrders: r.orders,
    };
  };

  const statsById = new Map(productStats.map((s) => [String(s._id), s]));
  const productRows = products.map((p) => {
    const s = statsById.get(String(p._id)) || {};
    const units30 = s.units30 || 0;
    const perDay = units30 / windowDays;
    const daysLeft = perDay > 0 ? round1(p.stock / perDay) : null;
    const lowStock = p.stock <= p.minStockLevel;
    return {
      name: p.name,
      category: p.category,
      costPrice: p.costPrice,
      sellingPrice: p.sellingPrice,
      profitPerUnit: round2(p.sellingPrice - p.costPrice),
      marginPercent: p.sellingPrice ? round1(((p.sellingPrice - p.costPrice) / p.sellingPrice) * 100) : 0,
      stock: p.stock,
      minStockLevel: p.minStockLevel,
      unitsSoldAllTime: s.unitsAll || 0,
      profitFromSalesAllTime: round2(s.profitAll),
      unitsSoldLast30Days: units30,
      profitFromSalesLast30Days: round2(s.profit30),
      avgUnitsSoldPerDay: round2(perDay),
      daysOfStockLeft: daysLeft, // null means there are no recent sales to base it on
      needsRestock: lowStock || (daysLeft !== null && daysLeft <= 7),
    };
  });

  const counts = Object.fromEntries(statusCounts.map((s) => [s._id, s.count]));

  return {
    currency: 'PKR',
    todayIs: new Date(now.getTime() - offsetMs).toISOString().slice(0, 10),
    firstCompletedSaleOn: firstDate ? new Date(firstDate.getTime() - offsetMs).toISOString().slice(0, 10) : null,
    daysOfSalesHistoryUsedForRates: windowDays,
    thisMonth: {
      label: monthLabel(new Date(month.start.getTime() - offsetMs)),
      ...period(facet.thisMonth, expenseTotals.thisMonth),
    },
    lastMonth: {
      label: monthLabel(new Date(last.start.getTime() - offsetMs)),
      ...period(facet.lastMonth, expenseTotals.lastMonth),
    },
    allTime: period(facet.allTime, expenseTotals.allTime),
    orders: {
      completed: counts.Completed || 0,
      pending: counts.Pending || 0,
      cancelled: counts.Cancelled || 0,
    },
    products: productRows,
    expensesByCategory: expenseRows
      .map((e) => ({
        category: e._id,
        thisMonth: round2(e.thisMonth),
        lastMonth: round2(e.lastMonth),
        allTime: round2(e.allTime),
        shareOfAllTimeSpendingPercent: expenseTotals.allTime ? round1((e.allTime / expenseTotals.allTime) * 100) : 0,
      }))
      .sort((a, b) => b.allTime - a.allTime),
  };
};

// A few plain facts worked out in code, shown when the AI is unavailable
const quickFacts = (s) => {
  const facts = [];

  if (s.orders.completed === 0) {
    facts.push('You have not completed any sales yet.');
  } else {
    facts.push(
      `${s.thisMonth.label}: sales PKR ${fmt(s.thisMonth.sales)}, expenses PKR ${fmt(s.thisMonth.expenses)}, net profit PKR ${fmt(s.thisMonth.netProfit)}.`
    );
    const best = [...s.products].sort((a, b) => b.profitFromSalesAllTime - a.profitFromSalesAllTime)[0];
    if (best && best.unitsSoldAllTime > 0) {
      facts.push(`Most profitable product so far: ${best.name} (PKR ${fmt(best.profitFromSalesAllTime)} profit).`);
    }
  }

  const topExpense = s.expensesByCategory[0];
  if (topExpense) facts.push(`Biggest spending category: ${topExpense.category} (PKR ${fmt(topExpense.allTime)}).`);

  const restock = s.products.filter((p) => p.needsRestock);
  if (restock.length > 0) {
    const names = restock.slice(0, 3).map((p) => p.name).join(', ');
    facts.push(`Needs restocking: ${names}${restock.length > 3 ? ' and more' : ''}.`);
  }

  return facts;
};

module.exports = { buildBusinessSnapshot, quickFacts };