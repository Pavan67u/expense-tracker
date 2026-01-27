# Expense Tracker - Complete Feature Guide

## 🎉 New Features Added

This expense tracker application now includes comprehensive financial management features:

### 1. **Transaction Management**
- ✅ Create transactions (income/expense)
- ✅ Edit existing transactions
- ✅ Delete transactions
- ✅ Add custom date for each transaction
- ✅ Add notes and tags to transactions
- ✅ Mark transactions as recurring (daily/weekly/monthly/yearly)
- ✅ Search and filter transactions by:
  - Date range
  - Category
  - Transaction type
  - Amount range
  - Search text (title/notes)

### 2. **Budget Management**
- ✅ Create category-wise budgets
- ✅ Set budget for different periods (weekly/monthly/yearly)
- ✅ Visual progress indicators
- ✅ Budget alerts when exceeding 80% of limit
- ✅ View spending vs budget comparison
- ✅ Edit and delete budgets

### 3. **Debt Tracking** (New!)
- ✅ Record debts you owe to others
- ✅ Record money others owe you
- ✅ Set due dates for debts
- ✅ Add descriptions for each debt
- ✅ Mark debts as settled
- ✅ View debt summary (total owed vs owing)
- ✅ Filter by debt type (owed to me / I owe)

### 4. **Savings Goals**
- ✅ Create savings goals with target amounts
- ✅ Track progress toward goals
- ✅ Add target deadlines
- ✅ Add money to goals with one tap
- ✅ Visual progress indicators
- ✅ Mark goals as completed

### 5. **Analytics & Reports**
- ✅ View spending by category
- ✅ 6-month spending trends
- ✅ Top 5 expenses breakdown
- ✅ Filter analytics by period (week/month/year)
- ✅ Visual charts and graphs
- ✅ Category-wise breakdowns

### 6. **Bill Reminders**
- ✅ Create bill reminders with due dates
- ✅ Mark recurring bills
- ✅ Get notified for upcoming bills
- ✅ Mark bills as paid
- ✅ View upcoming bills (next 7 days)

### 7. **Export Data**
- ✅ Export transactions as CSV
- ✅ Backup your financial data

### 8. **User Preferences**
- ✅ Dark/Light theme support (ready for implementation)
- ✅ Currency selection

---

## 📱 How to Use New Features

### Adding a Transaction with Full Details
1. Tap "Add" button on home screen
2. Select Expense or Income
3. Enter amount and title
4. Choose date (defaults to today)
5. Select category (for expenses)
6. Add optional notes and tags
7. Enable recurring if needed
8. Select frequency (daily/weekly/monthly/yearly)
9. Tap Save

### Editing a Transaction
1. Tap on any transaction in the list
2. Modify any field
3. Tap Save to update

### Managing Budgets
1. Tap "Budgets" quick action
2. Set budget limits per category
3. View visual indicators:
   - 🟢 Green: Under budget
   - 🟠 Orange: 80-100% of budget
   - 🔴 Red: Over budget

### Tracking Debts
1. Tap "Debts" quick action
2. Add debt with person name and amount
3. Choose "I Owe" or "Owed to Me"
4. Set due date (optional)
5. Mark as settled when paid

### Managing Savings Goals
1. Tap "Savings" quick action
2. Create goal with target amount
3. Track progress visually
4. Add money by tapping on goal
5. Goal auto-completes when target reached

### Viewing Analytics
1. Tap "Analytics" quick action
2. Select time period (Week/Month/Year)
3. View:
   - Spending by category
   - 6-month trend chart
   - Top 5 expenses

---

## 🏗️ Backend API Endpoints

### Transactions
- `GET /api/transactions/:userId` - Get all transactions
- `GET /api/transactions/summary/:userId` - Get summary (income/expenses/balance)
- `GET /api/transactions/analytics/:userId` - Get analytics data
- `GET /api/transactions/search/:userId` - Search/filter transactions
- `POST /api/transactions` - Create transaction
- `PUT /api/transactions/:id` - Edit transaction
- `DELETE /api/transactions/:id` - Delete transaction
- `GET /api/transactions/export/:userId/csv` - Export as CSV

### Budgets
- `GET /api/budgets/:userId` - Get all budgets
- `GET /api/budgets/status/:userId` - Get budget vs spending status
- `POST /api/budgets` - Create budget
- `PUT /api/budgets/:id` - Update budget
- `DELETE /api/budgets/:id` - Delete budget

### Debts
- `GET /api/debts/:userId` - Get all debts
- `GET /api/debts/summary/:userId` - Get debt summary
- `POST /api/debts` - Create debt record
- `PUT /api/debts/:id` - Update debt
- `PATCH /api/debts/:id/settle` - Mark debt as settled
- `DELETE /api/debts/:id` - Delete debt

### Savings Goals
- `GET /api/savings/:userId` - Get all savings goals
- `POST /api/savings` - Create savings goal
- `PUT /api/savings/:id` - Update goal
- `PATCH /api/savings/:id/add` - Add money to goal
- `DELETE /api/savings/:id` - Delete goal

### Bill Reminders
- `GET /api/bills/:userId` - Get all bills
- `GET /api/bills/upcoming/:userId` - Get upcoming bills
- `POST /api/bills` - Create bill reminder
- `PUT /api/bills/:id` - Update bill
- `PATCH /api/bills/:id/pay` - Mark bill as paid
- `DELETE /api/bills/:id` - Delete bill

### User Preferences
- `GET /api/preferences/:userId` - Get user preferences
- `PUT /api/preferences/:userId` - Update preferences

---

## 🗄️ Database Schema

New tables created:
- `budgets` - Budget limits by category
- `debts` - Debt records (owed to me / I owe)
- `savings_goals` - Savings goal tracking
- `bill_reminders` - Upcoming bill reminders
- `user_preferences` - User settings (theme, currency)

Enhanced `transactions` table with:
- `notes` - Transaction notes
- `tags` - Custom tags array
- `transaction_date` - Transaction date (not just creation date)
- `is_recurring` - Is transaction recurring
- `recurring_frequency` - Frequency if recurring
- `attachment_url` - For future attachment support

---

## 🚀 Getting Started

### Installation
```bash
# Install backend dependencies
cd backend
npm install

# Install mobile dependencies
cd ../mobile
npm install
npm install @react-native-community/datetimepicker
```

### Database Setup
```bash
# Run migrations to create new tables
cd backend
npm run migrate
```

### Start Development
```bash
# Terminal 1: Backend
cd backend
npm start

# Terminal 2: Mobile
cd mobile
npm start
```

---

## 📊 Data Structure Examples

### Create Transaction with Full Details
```json
{
  "user_id": "user_123",
  "title": "Grocery Shopping",
  "amount": 50.00,
  "category": "Food & Drinks",
  "type": "expense",
  "notes": "Weekly grocery run",
  "tags": ["shopping", "grocery"],
  "transaction_date": "2026-01-26",
  "is_recurring": false
}
```

### Create Debt Record
```json
{
  "user_id": "user_123",
  "person_name": "John Doe",
  "amount": 100.00,
  "type": "i_owe",
  "description": "Borrowed for dinner",
  "due_date": "2026-02-26"
}
```

### Create Savings Goal
```json
{
  "user_id": "user_123",
  "title": "Vacation Fund",
  "target_amount": 5000.00,
  "current_amount": 1000.00,
  "deadline": "2026-12-31",
  "description": "Europe trip"
}
```

---

## 💡 Future Enhancements

Potential features for future versions:
- 🌙 Dark mode toggle
- 💱 Multi-currency support with exchange rates
- 📊 Advanced charts (pie, bar, line graphs)
- 📲 Push notifications for bills & reminders
- 👥 Expense splitting with friends
- 🏦 Bank account sync
- 🤖 AI-powered spending insights
- 📧 Email report generation
- 🎯 Financial goal predictions

---

## ⚙️ Configuration

### Environment Variables
```
# backend/.env
PORT=5000
DATABASE_URL=your_database_url
CLERK_SECRET_KEY=your_clerk_key
```

### API URL Configuration
```javascript
// mobile/constants/api.js
export const API_URL = 'http://YOUR_BACKEND_IP:5000/api';
```

---

## 📝 Notes

- All amounts are in base currency (USD) - multi-currency support coming soon
- Recurring transactions need manual creation (auto-creation coming soon)
- Dark mode styling is prepared, toggle coming soon
- Push notifications infrastructure ready for bill reminders

---

## 🤝 Support

For issues or feature requests, please refer to the GitHub repository.

---

**Version**: 2.0.0  
**Last Updated**: January 26, 2026
