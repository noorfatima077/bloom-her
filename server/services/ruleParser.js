// A basic pattern reader used ONLY when the AI is unavailable.
// It understands simple English / Roman Urdu messages like "Sold 3 dresses for 4500"
// or "Spent 500 on packaging". Anything it cannot read returns null.

const { EXPENSE_CATEGORIES } = require('../utils/constants');

const SALE_WORDS = /\b(sold|sell|sale|becha|bech|bika|bikay|sell ki|sell kiye|bik gaye)\b/;
const EXPENSE_WORDS = /\b(spent|spend|paid|pay|kharch|kharcha|kharche|expense|bill)\b/;
const STOP = new Set(['rs', 'pkr', 'rupees', 'rupee', 'rupay', 'rupe', 'today', 'aaj', 'for', 'at', 'ka', 'ki', 'ke', 'mein', 'me', 'each', 'to', 'on', 'par', 'pe', 'kal', 'yesterday']);

const CATEGORY_WORDS = [
  ['Packaging', /packag|box|bag|wrap|tape|poly/],
  ['Delivery', /deliver|courier|rider|shipping|postage|tcs|leopard/],
  ['Electricity', /electric|bijli|wapda|k-?electric/],
  ['Marketing', /\bads?\b|advert|marketing|promot|facebook|instagram|boost|flyer/],
  ['Rent', /\brent\b|kiraya|kiraye/],
  ['Raw Materials', /fabric|cloth|material|wool|thread|bead|flour|sugar|ingredient|dye|raw/],
];

// "4.5k" -> 4500, "4,500" -> 4500
const numbers = (text) =>
  [...text.matchAll(/(\d+(?:[.,]\d+)*)\s*(k\b)?/g)].map((m) => {
    const value = Number(m[1].replace(/,/g, ''));
    return { value: m[2] ? value * 1000 : value, index: m.index, end: m.index + m[0].length };
  });

const parseWithRules = (original) => {
  const text = String(original || '').toLowerCase();
  const nums = numbers(text).filter((n) => Number.isFinite(n.value) && n.value > 0);
  if (nums.length === 0) return null;

  const daysAgo = /\b(kal|yesterday)\b/.test(text) ? 1 : 0;
  const isSale = SALE_WORDS.test(text);
  const isExpense = EXPENSE_WORDS.test(text);
  if (isSale === isExpense) return null; // unclear, or both

  if (isExpense) {
    const amount = nums[0].value;
    const description = text
      .replace(/(\d+(?:[.,]\d+)*)\s*k?\b/g, ' ')
      .replace(/\b(spent|spend|paid|pay|kharch|kharcha|kharche|kiye|kiya|expense|rs|pkr|rupees|rupee|rupay|on|par|pe|for|today|aaj|kal|yesterday|ka|ki|ke|mein|me)\b/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 100);
    const category = (CATEGORY_WORDS.find(([, re]) => re.test(text)) || [])[0];
    return {
      type: 'expense',
      items: [],
      totalAmount: amount,
      customerName: null,
      description: description || null,
      category: EXPENSE_CATEGORIES.includes(category) ? category : null,
      daysAgo,
    };
  }

  // Sale: "<qty> <product words>" and a total price
  let quantity = null;
  let product = null;
  let qtyNum = null;
  for (const n of nums) {
    const after = text.slice(n.end).trim().split(/\s+/);
    const word = after[0] || '';
    if (Number.isInteger(n.value) && /^[a-z]{3,}$/.test(word) && !STOP.has(word)) {
      quantity = n.value;
      qtyNum = n;
      const second = after[1];
      product = second && /^[a-z]{3,}$/.test(second) && !STOP.has(second) && !SALE_WORDS.test(second) ? `${word} ${second}` : word;
      break;
    }
  }
  if (!qtyNum) return null;

  const others = nums.filter((n) => n !== qtyNum);
  const total = others.length ? others[others.length - 1].value : null;

  return {
    type: 'sale',
    items: [{ productMention: product, productName: null, quantity, unitPrice: /\b(each|ka ek|per piece)\b/.test(text) ? total : null }],
    totalAmount: /\b(each|ka ek|per piece)\b/.test(text) ? null : total,
    customerName: null,
    description: null,
    category: null,
    daysAgo,
  };
};

module.exports = { parseWithRules };