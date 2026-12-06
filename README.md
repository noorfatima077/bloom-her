# Bloom Her 🌸

**Grow your business, smarter.** An AI-powered business management assistant for women entrepreneurs.

Built for the **Women Innovate Across Borders 2026** hackathon (WTM Lahore × GDGoC COMSATS Lahore × WTM Sri Lanka), track: *Empowering Women-led Businesses*.

🔗 **Live prototype:** https://bloom-her-alpha.vercel.app/

## The problem

Women who run small, home-based, boutique and handmade businesses in Pakistan and South Asia often manage everything in notebooks, WhatsApp chats and memory. They struggle to answer basic questions: How much profit did I really make this month? Which product earns money? When do I restock? Where is my money going? Existing accounting software is expensive or built for accountants.

## The solution

Bloom Her turns everyday business activity into clear numbers and plain-language advice.

- **Secure personal accounts:** each owner has her own login, and her data is private.
- **Product management:** cost price, selling price and stock, with automatic profit per unit, margin and low-stock warnings.
- **Orders with automatic stock updates:** multi-product sales; completed orders reduce stock, and overselling is blocked.
- **Expense tracking:** by category (raw materials, packaging, delivery, marketing).
- **Live dashboard:** sales, expenses, net profit, orders, best sellers, low stock and charts for today, this week or this month.
- **AI Transaction Manager:** type "Sold 3 dresses for 4500" in English or Roman Urdu. The AI fills a form, and nothing is saved until the owner reviews and confirms.
- **AI Business Advisor:** ask "Which product is most profitable?" or "What should I restock?" and get answers calculated from her saved data.

## Responsible and reliable AI

- The AI never saves anything by itself. The owner always reviews and confirms.
- All numbers are calculated by the server from the database. The AI only reads and explains them, so it cannot invent figures.
- If the AI service is slow or unavailable, built-in rule-based fallbacks keep core features working.
- API keys stay on the server and are never exposed in the browser.

## Tech stack

| Layer | Technologies |
|---|---|
| Frontend | React (Vite), React Router, Tailwind CSS, Recharts, Axios |
| Backend | Node.js, Express.js (REST APIs) |
| Database | MongoDB with Mongoose |
| Security | JWT authentication, bcrypt, Helmet, rate limiting, server-side validation |
| AI | Groq API (LLM) with rule-based fallbacks |
| Deployment | Vercel |

## Getting started

### Prerequisites
- Node.js 18+
- A MongoDB database (local or MongoDB Atlas)
- A Groq API key

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd <repo-folder>
```

### 2. Set up the server
```bash
cd server
npm install
cp .env.example .env
```
Fill in `.env`:
```env
MONGODB_URI=<your MongoDB connection string>
JWT_SECRET=<a long random string>
GROQ_API_KEY=<your Groq API key>
PORT=5000
```
Start it:
```bash
npm run dev
```

### 3. Set up the client
```bash
cd client
npm install
cp .env.example .env
```
Set the API URL in `.env` (for example `VITE_API_URL=http://localhost:5000`), then:
```bash
npm run dev
```
Open the URL Vite prints (usually http://localhost:5173).

## Try it in 5 minutes

1. Open the live prototype and create a free account.
2. Add two or three products with cost and selling prices.
3. Record an order on the Orders page and watch the stock update.
4. Open **AI Transactions** and type "Sold 2 scarves for 1800", using one of your products.
5. Open the **Dashboard**, then ask the **AI Advisor** "Which product is most profitable?"

## Expected impact

Financial clarity, fewer lost sales, better spending control, digital inclusion (no accounting knowledge, English or Roman Urdu input) and stronger business records. The approach fits home-based sellers across South Asia.

## Future scope

- Multi-currency support (for example Sri Lanka)
- Urdu and Sinhala interface languages
- Downloadable sales and expense reports

## Team

Noor Fatima · Nabiha Zia · Bareera Usman · Ayesha Saleem

## AI disclosure

Claude Code was used to assist development.