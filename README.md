# 🛍️ KapdaGhar

**KapdaGhar** is a modern offline-first Garment Shop Management System built for small and medium clothing businesses. It simplifies day-to-day operations like inventory management, sales, purchases, returns, cashbook, customer & supplier management, and business reporting through a clean and intuitive interface.

> Designed with simplicity, speed, and real shop workflows in mind.

---

## 🚀 Live Demo

### 🌐 Frontend
https://kapda-ghar-lf4a-orpin.vercel.app/

### ⚙️ Backend API
https://kapdaghar-backend.onrender.com

---

## ✨ Features

### 📊 Dashboard
- Business overview
- Today's sales & profit
- Cash balance
- Low stock alerts
- Recent sales
- Quick actions

### 📦 Inventory
- Add/Edit/Delete products
- Barcode support
- Brand, size & color management
- Stock tracking
- Selling price protection

### 🛒 Sales
- Fast POS interface
- Walk-in & registered customers
- Multiple payment methods (`CASH`, `UPI`, and `Udhari / Pay Later` with partial payment for registered customers)
- Sale history with instant search, gap-free sequential bill numbering, and detailed payment/bakaya view modal

### 🚚 Purchases
- Purchase management
- Supplier selection
- Automatic stock increase
- Purchase history with instant search, gap-free sequential numbering, and detailed view modal

### 🔄 Returns
- Customer Returns
- Supplier Returns
- Exchange workflow
- Automatic inventory adjustment

### 🏠 Self Consumption (Ghar ka Use)
- Record shop stock taken for personal/family/shop use (not treated as a sale)
- Revenue recorded as `₹0` with business cost tracked at purchase price
- Automatic stock deduction and `SELF_CONSUMPTION` inventory movement entry
- Quick-fill reason chips, recent entries preview, full history with search, and summary stats

### 📒 Credit Accounts (Udhari / Bakaya Khata)
- Track customer credit balances created automatically during `Udhari (Pay Later)` sales
- Partial payment support at checkout (records only upfront received amount in Cash Book)
- Walk-in customers blocked from credit sales (with quick inline customer creation)
- Collect repayments (`CASH` / `UPI`) with automatic Cash Book `INCOME` entries
- Add opening balances (*Purana Bakaya*) without affecting inventory or Cash Book
- Full per-customer transaction ledger (*Khata*) with live balance tracking

### 👥 Customer Management
- Customer records
- Purchase history
- Customer search

### 🤝 Supplier Management
- Supplier records
- Purchase history

### 💰 Cash Book
- Income & Expense tracking (including sales, returns, purchases, and Udhari repayments)
- Running cash balance
- Financial summary

### 📈 Reports
- Sales analytics
- Revenue vs Purchase
- Top selling products
- Dead stock
- Low stock
- Business summary

---

# 🛠️ Tech Stack

## Frontend

- React
- TypeScript
- Vite
- Tailwind CSS
- React Router
- Axios
- Recharts
- Lucide React

## Backend

- Node.js
- Express.js
- SQLite

---

# 📂 Project Structure

```
apps/
 ├── desktop-ui/      # React + TypeScript Frontend (Vite, Tailwind CSS)
 │    └── src/
 │         ├── components/   # Reusable layout, shared selectors, and UI components
 │         ├── config/       # API client and navigation configuration
 │         ├── features/     # Feature modules (sales, purchases, inventory,
 │         │                 #   self-consumption, credit-accounts, returns, etc.)
 │         └── router/       # Application routes
 └── server/          # Express + SQLite Backend
      └── src/
           ├── controllers/  # HTTP request handlers
           ├── db/           # SQLite connection, helpers, and schema init
           ├── routes/       # Express route modules
           └── services/     # Business logic and transactional DB operations
database/             # Local SQLite database (development)
docs/                 # Project documentation, schema reference, and changelog
```

---

# ⚡ Installation

Clone the repository

```bash
git clone https://github.com/Yashkhatri01/KapdaGhar.git
```

Move into the project

```bash
cd KapdaGhar
```

---

## Frontend

```bash
cd apps/desktop-ui

npm install

npm run dev
```

---

## Backend

```bash
cd apps/server

npm install

npm start
```

---

# 📸 Screenshots

> Screenshots will be added soon.

---

# 🎯 Motivation

Since childhood, I have grown up watching my father run a readymade garments business. Over the years, I closely observed the real day-to-day workflows of a clothing shop — from managing sizes, colors, and seasonal stock to handling quick sales, customer exchanges, supplier returns, *udhari / bakaya* (credit accounts), daily cash tallies, and even keeping track of clothes taken from the shop for family use (*self consumption*).

Many small garment shops still manage all of this in paper registers or through clunky, outdated software that doesn't reflect how they actually work.

**KapdaGhar** is my effort to bring everything I observed together into one clean, modern, and practical management system tailored for real garment shop owners.

---

# 👨‍💻 Developer

**Yash Khatri**

Electronics Engineering  
Indian Institute of Technology (BHU), Varanasi

GitHub:
https://github.com/Yashkhatri01

---

# 📄 License

This project is developed for educational and hackathon purposes.