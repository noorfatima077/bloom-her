// Answers common business questions instantly from the saved data.
// No AI is involved, so these answers are immediate, free and always available.

const fmt = (n) => `PKR ${Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 })}`;
const any = (text, words) => words.some((w) => text.includes(w));

// Lower-case, remove punctuation, and pad with spaces so whole words can be matched
const normalise = (question) =>
  ` ${String(question || '')
    .toLowerCase()
    .replace(/[^a-z0-9%\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()} `;

// Turns a plural into a singular, so "scarves" matches "scarf" and "dresses" matches "dress"
const singular = (word) => {
  if (word.length <= 3) return word;
  if (word.endsWith('ies')) return `${word.slice(0, -3)}y`;
  if (word.endsWith('ves')) return `${word.slice(0, -3)}f`;
  if (/(ss|x|ch|sh)es$/.test(word)) return word.slice(0, -2);
  if (word.endsWith('s') && !word.endsWith('ss')) return word.slice(0, -1);
  return word;
};

const simplify = (text) =>
  String(text || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .split(' ')
    .map(singular)
    .join(' ');

// English and Roman Urdu words for each kind of question
const WORDS = {
  ranking: ['most', 'best', 'top', 'highest', 'biggest', 'which', 'konsa', 'kaunsa', 'konsi', 'kaunsi', 'sab se', 'sabse', 'zyada', 'worst', 'lowest', 'least'],
  profit: ['profit', 'munafa', 'nafa', ' earn', 'kamai', 'kamaya', 'kamayi'],
  product: ['product', 'item', 'cheez', 'maal', 'which one'],
  selling: ['sell', 'sold', 'bikta', 'bikti', 'bechta', 'bechti'],
  spend: ['spend', 'spent', 'expense', 'kharch', 'kharcha', 'kharche'],
  where: ['where', 'kahan', 'kidhar', 'category', 'categories'],
  sales: ['sales', ' sale ', 'revenue', 'bikri', 'becha', 'income', 'turnover'],
  restock: ['restock', 're stock', 'reorder', 're order', 'low stock', 'running low', 'run out', 'running out', 'out of stock', 'stock khatam', 'khatam', 'kam stock', 'stock kam', 'mangwa', 'order more', 'need more stock', 'buy more'],
  loss: [' loss', 'losing', 'lose money', 'nuksan', 'nuqsan', 'negative', 'below cost'],
  orders: ['order', 'pending'],
  compare: ['compare', 'compared', 'comparison', 'versus', ' vs ', 'difference', 'better than', 'improve'],
  summary: ['summary', 'overview', 'how is my business', 'how am i doing', 'business kaisa', 'report'],
  future: ['next year', 'next month', 'next week', 'tomorrow', 'will my', 'will i ', 'will be', 'predict', 'forecast', 'future', 'agle mahine', 'agle saal'],
  periodMention: ['month', 'mahine', 'mahina', 'week', 'today', 'aaj', 'all time', 'overall', 'total', 'ab tak'],
  lastMonth: ['last month', 'previous month', 'pichle mahine', 'pichlay mahine', 'guzishta mahine'],
  thisMonth: ['this month', 'is mahine', 'iss mahine', 'current month'],
  allTime: ['all time', 'overall', 'in total', 'ab tak', 'since the start', 'since i started', 'till now', 'total profit', 'total sales', 'total expense'],
};

const periodOf = (q) => {
  if (any(q, WORDS.lastMonth)) return 'lastMonth';
  if (any(q, WORDS.thisMonth)) return 'thisMonth';
  if (any(q, WORDS.allTime)) return 'allTime';
  return 'thisMonth';
};

const label = (s, period) => (period === 'allTime' ? 'all time' : s[period].label);

/* ---------- Answers ---------- */

const helpAnswer = () =>
  [
    'I can answer questions about your saved data instantly. For example:',
    '- Which product is most profitable?',
    '- Where am I spending the most?',
    '- Which products should I restock?',
    '- How much profit did I make this month?',
    '- Compare this month with last month',
    '- What are my best-selling products?',
    '- Which products lose money?',
    '- How many orders are pending?',
    'You can also type a product name to see its price, stock and profit.',
  ].join('\n');

const profitAnswer = (s, period) => {
  const p = s[period];
  const name = label(s, period);

  if (p.completedOrders === 0 && p.expenses === 0) {
    return `There are no completed sales or expenses recorded for ${name} yet. Record a sale on the Orders page (or with AI Transactions) and I will work out your profit.`;
  }

  const lines = [
    `Net profit for ${name}: ${fmt(p.netProfit)}.`,
    `- Sales: ${fmt(p.sales)} from ${p.completedOrders} completed order${p.completedOrders === 1 ? '' : 's'}`,
    `- Expenses: ${fmt(p.expenses)}`,
    `- Profit on the products you sold, before expenses: ${fmt(p.productProfit)}`,
    'Net profit is sales minus expenses, the same figure your Dashboard shows.',
  ];

  if (period === 'thisMonth') {
    const last = s.lastMonth;
    if (last.completedOrders > 0 || last.expenses > 0) {
      const diff = p.netProfit - last.netProfit;
      lines.push(
        diff === 0
          ? `That is the same as ${last.label} (${fmt(last.netProfit)}).`
          : `That is ${fmt(Math.abs(diff))} ${diff > 0 ? 'higher' : 'lower'} than ${last.label} (${fmt(last.netProfit)}), although this month is not finished yet.`
      );
    }
  }

  if (p.netProfit < 0) {
    const top = [...s.expensesByCategory].sort((a, b) => b[period] - a[period])[0];
    lines.push(
      `You spent more than you earned. ${top && top[period] > 0 ? `Your biggest expense in this period was ${top.category} (${fmt(top[period])}), so that is a good place to look first.` : ''}`.trim()
    );
  }
  return lines.join('\n');
};

const profitableProductAnswer = (s) => {
  if (s.products.length === 0) return 'You have not added any products yet. Add your products and complete a few sales, then I can rank them by profit.';

  const sold = s.products
    .filter((p) => p.unitsSoldAllTime > 0)
    .sort((a, b) => b.profitFromSalesAllTime - a.profitFromSalesAllTime);

  const byMargin = [...s.products].sort((a, b) => b.marginPercent - a.marginPercent);

  if (sold.length === 0) {
    const best = byMargin[0];
    return `You have not completed any sales yet, so I cannot rank your products by profit earned. Going by your prices, ${best.name} has the best margin: ${fmt(best.profitPerUnit)} profit per unit (${best.marginPercent}%).`;
  }

  const top = sold[0];
  const lines = [
    `${top.name} has earned you the most profit so far: ${fmt(top.profitFromSalesAllTime)} from ${top.unitsSoldAllTime} sold.`,
  ];
  if (sold.length > 1) {
    lines.push('Top products by profit earned:');
    sold.slice(0, 3).forEach((p, i) =>
      lines.push(`- ${i + 1}. ${p.name}: ${fmt(p.profitFromSalesAllTime)} (${p.unitsSoldAllTime} sold)`)
    );
  }
  if (byMargin[0].name !== top.name && byMargin[0].marginPercent > top.marginPercent) {
    lines.push(
      `By margin, ${byMargin[0].name} is highest (${byMargin[0].marginPercent}% vs ${top.marginPercent}% for ${top.name}), so selling more of it could lift your profit.`
    );
  }
  return lines.join('\n');
};

const bestSellingAnswer = (s) => {
  const sold = s.products.filter((p) => p.unitsSoldAllTime > 0).sort((a, b) => b.unitsSoldAllTime - a.unitsSoldAllTime);
  if (sold.length === 0) return 'No completed sales yet, so there is nothing to rank. Complete an order and your best sellers will show up here.';

  const lines = [`${sold[0].name} is your best seller: ${sold[0].unitsSoldAllTime} units sold so far.`];
  if (sold.length > 1) {
    lines.push('Best sellers by units:');
    sold.slice(0, 3).forEach((p, i) => lines.push(`- ${i + 1}. ${p.name}: ${p.unitsSoldAllTime} sold (${p.unitsSoldLast30Days} in the last 30 days)`));
  }
  return lines.join('\n');
};

const spendingRankingAnswer = (s) => {
  const rows = s.expensesByCategory.filter((e) => e.allTime > 0);
  if (rows.length === 0) return 'You have not recorded any expenses yet. Add them on the Expenses page and I will show you where your money goes.';

  const top = rows[0];
  const lines = [`Your biggest expense is ${top.category}: ${fmt(top.allTime)}, which is ${top.shareOfAllTimeSpendingPercent}% of everything you have spent.`];
  if (rows.length > 1) {
    lines.push('Spending by category:');
    rows.slice(0, 4).forEach((e) => lines.push(`- ${e.category}: ${fmt(e.allTime)} (${e.shareOfAllTimeSpendingPercent}%)`));
  }
  const thisTop = [...rows].sort((a, b) => b.thisMonth - a.thisMonth)[0];
  if (thisTop && thisTop.thisMonth > 0) {
    lines.push(`This month you have spent the most on ${thisTop.category} (${fmt(thisTop.thisMonth)}).`);
  }
  return lines.join('\n');
};

const spendingTotalAnswer = (s, period) => {
  const p = s[period];
  const name = label(s, period);
  if (p.expenses === 0) return `You have not recorded any expenses for ${name}.`;
  const top = [...s.expensesByCategory].sort((a, b) => b[period] - a[period])[0];
  return `You spent ${fmt(p.expenses)} ${period === 'allTime' ? 'in total so far' : `in ${name}`}.${top && top[period] > 0 ? ` The largest part went to ${top.category} (${fmt(top[period])}).` : ''}`;
};

const salesAnswer = (s, period) => {
  const p = s[period];
  const name = label(s, period);
  if (p.completedOrders === 0) {
    return `There are no completed sales for ${name} yet.${s.orders.pending ? ` You have ${s.orders.pending} pending order${s.orders.pending === 1 ? '' : 's'}, which count once you mark them completed.` : ' Record a sale on the Orders page.'}`;
  }
  const avg = p.sales / p.completedOrders;
  return `Sales for ${name}: ${fmt(p.sales)} from ${p.completedOrders} completed order${p.completedOrders === 1 ? '' : 's'}, about ${fmt(avg)} per order.${s.orders.pending ? ` ${s.orders.pending} more ${s.orders.pending === 1 ? 'order is' : 'orders are'} still pending and not counted.` : ''}`;
};

const ordersAnswer = (s) => {
  const o = s.orders;
  if (o.completed + o.pending + o.cancelled === 0) return 'You have not recorded any orders yet. Add one on the Orders page.';
  const lines = [
    `Completed: ${o.completed}`,
    `Pending: ${o.pending}`,
    `Cancelled: ${o.cancelled}`,
  ].map((l) => `- ${l}`);
  const tip = o.pending > 0
    ? `You have ${o.pending} pending order${o.pending === 1 ? '' : 's'}. Open the Orders page to complete or cancel ${o.pending === 1 ? 'it' : 'them'}.`
    : 'Nothing is waiting on you.';
  return `Here is your order count:\n${lines.join('\n')}\n${tip}`;
};

const restockAnswer = (s) => {
  if (s.products.length === 0) return 'You have not added any products yet. Add your products first, then I can tell you what to restock.';

  const urgency = (p) => (p.stock === 0 ? -1 : p.daysOfStockLeft ?? Infinity);
  const list = s.products.filter((p) => p.needsRestock).sort((a, b) => urgency(a) - urgency(b) || a.stock - b.stock);

  if (list.length === 0) {
    return 'Nothing needs restocking right now. Every product is above its minimum stock, and none is likely to run out within about a week at your recent pace.';
  }

  const lines = list.slice(0, 6).map((p) => {
    const parts = [p.stock === 0 ? 'out of stock' : `${p.stock} left`];
    if (p.stock > 0 && p.stock <= p.minStockLevel) parts.push(`at or below your minimum of ${p.minStockLevel}`);
    if (p.stock > 0 && p.daysOfStockLeft !== null) parts.push(`about ${p.daysOfStockLeft} days left at your recent pace`);
    return `- ${p.name}: ${parts.join(', ')}`;
  });

  return [
    `${list.length === 1 ? '1 product needs' : `${list.length} products need`} restocking:`,
    ...lines,
    ...(list.length > 6 ? [`...and ${list.length - 6} more.`] : []),
    'The first one on the list will run out soonest.',
  ].join('\n');
};

const lossAnswer = (s) => {
  if (s.products.length === 0) return 'You have not added any products yet.';
  const losing = s.products.filter((p) => p.profitPerUnit < 0);
  const thin = s.products.filter((p) => p.profitPerUnit >= 0 && p.marginPercent < 15).sort((a, b) => a.marginPercent - b.marginPercent);

  if (losing.length > 0) {
    return [
      `${losing.length === 1 ? '1 product sells' : `${losing.length} products sell`} below its cost price:`,
      ...losing.map((p) => `- ${p.name}: costs ${fmt(p.costPrice)}, sells for ${fmt(p.sellingPrice)}, so you lose ${fmt(-p.profitPerUnit)} on every sale`),
      'Consider raising the price or lowering the cost. This is based on the prices on your Products page.',
    ].join('\n');
  }
  if (thin.length > 0) {
    return [
      'None of your products sell below cost, but these have thin margins (under 15%):',
      ...thin.slice(0, 5).map((p) => `- ${p.name}: ${p.marginPercent}% margin, ${fmt(p.profitPerUnit)} per unit`),
    ].join('\n');
  }
  const lowest = [...s.products].sort((a, b) => a.marginPercent - b.marginPercent)[0];
  return `All your products make a healthy profit per unit. The lowest margin is ${lowest.name} at ${lowest.marginPercent}%.`;
};

const marginAnswer = (s) => {
  if (s.products.length === 0) return 'You have not added any products yet.';
  const sorted = [...s.products].sort((a, b) => b.marginPercent - a.marginPercent);
  const lines = ['Your margins, from highest to lowest:'];
  sorted.slice(0, 5).forEach((p) => lines.push(`- ${p.name}: ${p.marginPercent}% (${fmt(p.profitPerUnit)} per unit)`));
  if (sorted.length > 5) {
    const worst = sorted[sorted.length - 1];
    lines.push(`Lowest: ${worst.name} at ${worst.marginPercent}%.`);
  }
  return lines.join('\n');
};

const compareAnswer = (s) => {
  const t = s.thisMonth;
  const l = s.lastMonth;
  if (l.completedOrders === 0 && l.expenses === 0) {
    return `I have no data for ${l.label} to compare with yet. So far in ${t.label}: sales ${fmt(t.sales)}, expenses ${fmt(t.expenses)}, net profit ${fmt(t.netProfit)}.`;
  }
  const row = (name, a, b) => {
    const d = a - b;
    return `- ${name}: ${fmt(a)} vs ${fmt(b)} (${d === 0 ? 'no change' : `${fmt(Math.abs(d))} ${d > 0 ? 'higher' : 'lower'}`})`;
  };
  return [
    `${t.label} compared with ${l.label}:`,
    row('Sales', t.sales, l.sales),
    row('Expenses', t.expenses, l.expenses),
    row('Net profit', t.netProfit, l.netProfit),
    'This month is not finished yet, so it is normal for it to look lower than a full month.',
  ].join('\n');
};

const productAnswer = (p) => {
  const lines = [
    `About ${p.name}:`,
    `- Sells for ${fmt(p.sellingPrice)}, costs ${fmt(p.costPrice)}: ${fmt(p.profitPerUnit)} profit per unit (${p.marginPercent}% margin)`,
    `- In stock: ${p.stock} (minimum ${p.minStockLevel})${p.needsRestock ? ', time to restock' : ''}`,
    p.unitsSoldAllTime > 0
      ? `- Sold so far: ${p.unitsSoldAllTime} units, earning ${fmt(p.profitFromSalesAllTime)} profit (${p.unitsSoldLast30Days} in the last 30 days)`
      : '- No completed sales yet',
  ];
  if (p.daysOfStockLeft !== null && p.stock > 0) lines.push(`- At your recent pace the stock lasts about ${p.daysOfStockLeft} days`);
  return lines.join('\n');
};

const summaryAnswer = (s) => {
  const t = s.thisMonth;
  if (s.orders.completed === 0 && s.allTime.expenses === 0) {
    return 'You have not recorded any sales or expenses yet. Start with the Orders and Expenses pages and I will summarise your business here.';
  }
  const lines = [
    `${t.label} so far:`,
    `- Sales: ${fmt(t.sales)} from ${t.completedOrders} completed order${t.completedOrders === 1 ? '' : 's'}`,
    `- Expenses: ${fmt(t.expenses)}`,
    `- Net profit: ${fmt(t.netProfit)}`,
  ];
  const top = [...s.products].filter((p) => p.unitsSoldAllTime > 0).sort((a, b) => b.profitFromSalesAllTime - a.profitFromSalesAllTime)[0];
  if (top) lines.push(`Most profitable product: ${top.name} (${fmt(top.profitFromSalesAllTime)} profit so far).`);
  const restock = s.products.filter((p) => p.needsRestock).length;
  if (restock > 0) lines.push(`${restock} product${restock === 1 ? ' needs' : 's need'} restocking.`);
  if (s.orders.pending > 0) lines.push(`${s.orders.pending} order${s.orders.pending === 1 ? ' is' : 's are'} still pending.`);
  return lines.join('\n');
};

const findNamedProduct = (q, products) => {
  const question = simplify(q);
  const matches = products.filter((p) => {
    const name = simplify(p.name);
    return name.length >= 3 && ` ${question} `.includes(` ${name} `);
  });
  return matches.sort((a, b) => b.name.length - a.name.length)[0] || null;
};

/* ---------- Pick the right answer ---------- */

// Returns an answer, or null if the question is not one we know
const answerFromRules = (question, s) => {
  const q = normalise(question);
  if (q.trim().length < 2) return null;

  // A short greeting
  if (q.trim().split(' ').length <= 3 && any(q, [' hi ', ' hello ', ' hey ', ' salam ', 'assalam', ' aoa '])) {
    return `Hello! ${helpAnswer()}`;
  }

  const ranking = any(q, WORDS.ranking);
  const named = findNamedProduct(q, s.products);
  if (named && !ranking) return productAnswer(named);

  if (any(q, WORDS.restock)) return restockAnswer(s);
  if (any(q, WORDS.loss)) return lossAnswer(s);
  if (q.includes('margin')) return marginAnswer(s);

  // We only know what already happened, so we do not guess about the future
  if (any(q, WORDS.future)) return null;

  const wantsProfit = any(q, WORDS.profit);
  if (wantsProfit && ranking && (any(q, WORDS.product) || !any(q, WORDS.periodMention))) {
    return profitableProductAnswer(s);
  }

  if (any(q, WORDS.selling) && ranking) return bestSellingAnswer(s);

  if (any(q, WORDS.spend)) {
    return ranking || any(q, WORDS.where) ? spendingRankingAnswer(s) : spendingTotalAnswer(s, periodOf(q));
  }

  if (any(q, WORDS.compare)) return compareAnswer(s);
  if (wantsProfit) return profitAnswer(s, periodOf(q));
  if (any(q, WORDS.sales) || any(q, WORDS.selling)) return salesAnswer(s, periodOf(q));
  if (any(q, WORDS.orders)) return ordersAnswer(s);
  if (any(q, WORDS.summary)) return summaryAnswer(s);
  if (any(q, [' help ', 'what can you do', 'what can i ask', 'madad'])) return helpAnswer();

  return null;
};

module.exports = { answerFromRules, helpAnswer };