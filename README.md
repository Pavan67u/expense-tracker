Expense Tracker App - v2.0

A comprehensive personal finance management application built with Expo and React Native (Mobile) and Express/PostgreSQL (Backend).

## 🎯 What's New in v2.0

✨ **Major Feature Additions:**
- 💰 **Debt Tracking** - Track money you owe and money owed to you
- 💳 **Budget Management** - Set and monitor category-wise budgets
- 📊 **Analytics & Reports** - 6-month trends and spending breakdown
- 🎯 **Savings Goals** - Create and track savings targets
- ✏️ **Edit Transactions** - Modify existing transactions
- 📝 **Notes & Tags** - Add descriptions and categorize with tags
- 📅 **Recurring Transactions** - Mark transactions as recurring
- 💾 **Export Data** - Export transactions to CSV
- 🔍 **Advanced Search** - Filter by date, category, amount
- 📱 **Enhanced UI** - New screens for all features

## 🚀 Quick Start

### Installation (5 minutes)

```bash
# Backend Setup
cd backend
npm install
npm run migrate  # Creates new database tables

# Mobile Setup
cd mobile
npm install
```

Note: The `@react-native-community/datetimepicker` package should already be listed in `package.json` and will be installed with `npm install`. If you encounter issues with the date picker, verify the dependency is in `package.json` and reinstall with `npm install @react-native-community/datetimepicker` if needed.

### Run Application

```bash
# Terminal 1: Backend
cd backend
npm start
# Server runs on http://0.0.0.0:5000

# Terminal 2: Mobile
cd mobile
npm start
# Scan QR code or press 'w' for web
```

## 📚 Documentation

- **[QUICK_START.md](./QUICK_START.md)** - 5-minute setup guide
- **[FEATURES.md](./FEATURES.md)** - Detailed feature documentation
- **[IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md)** - Technical details

## ✨ Key Features

### Transaction Management
- ✅ Create, read, update, delete transactions
- ✅ Add custom dates to transactions
- ✅ Add notes and tags
- ✅ Mark as recurring (daily/weekly/monthly/yearly)
- ✅ Search and filter transactions
- ✅ Export to CSV

### Budget Management
- ✅ Create category-wise budgets
- ✅ Set budgets for different periods
- ✅ Visual progress indicators
- ✅ Budget vs actual spending comparison
- ✅ Color-coded alerts (green/orange/red)

### Debt Tracking (New!)
- ✅ Record debts you owe
- ✅ Record money owed to you
- ✅ Set due dates with overdue alerts
- ✅ Mark debts as settled
- ✅ View debt summary
- ✅ Filter by debt type

### Savings Goals
- ✅ Create savings targets
- ✅ Track progress visually
- ✅ Add money to goals easily
- ✅ Set target deadlines
- ✅ Auto-complete when target reached

### Analytics & Reports
- ✅ Spending by category breakdown
- ✅ 6-month trend visualization
- ✅ Top 5 expenses identification
- ✅ Multiple time period filters
- ✅ Visual charts and graphs

## 🏗️ Project Structure

```
expense-tracker/
├── backend/                      # Express.js API
│   ├── routes/
│   │   ├── transactions.js      # Enhanced transaction endpoints
│   │   ├── budgets.js          # Budget management
│   │   ├── debts.js            # Debt tracking
│   │   ├── savings.js          # Savings goals
│   │   ├── bills.js            # Bill reminders
│   │   └── preferences.js      # User preferences
│   ├── migrations/
│   │   └── 004_enhanced_features.sql  # New tables
│   └── index.js                # Server entry point
│
├── mobile/                       # React Native/Expo App
│   ├── app/(root)/
│   │   ├── index.jsx           # Home screen (enhanced)
│   │   ├── create.jsx          # Create transaction (enhanced)
│   │   ├── edit.jsx            # Edit transaction (new)
│   │   ├── analytics.jsx       # Analytics screen (new)
│   │   ├── budgets.jsx         # Budget management (new)
│   │   ├── debts.jsx           # Debt tracking (new)
│   │   ├── savings.jsx         # Savings goals (new)
│   │   ├── create-budget.jsx   # Create budget (new)
│   │   ├── create-debt.jsx     # Create debt (new)
│   │   └── create-savings.jsx  # Create savings (new)
│   ├── components/
│   │   ├── TransactionItem.jsx (enhanced)
│   │   └── ... other components
│   └── assets/styles/
│       ├── home.styles.js      (enhanced)
│       └── create.styles.js    (enhanced)
│
└── Documentation Files
    ├── QUICK_START.md           # 5-minute setup guide
    ├── FEATURES.md              # Complete feature guide
    └── IMPLEMENTATION_SUMMARY.md # Technical details
```

## 🛠️ Tech Stack

**Frontend:**
- React Native 19.1.0
- Expo 54.0
- React Navigation 7.x
- @expo/vector-icons
- @react-native-community/datetimepicker

**Backend:**
- Node.js 18+
- Express.js 5.1.0
- PostgreSQL (via Neon)
- Clerk SDK (Authentication)

**Database:**
- PostgreSQL with 5 tables
- Optimized indexes for performance

## 🔄 API Endpoints Summary

### Transactions
- `GET /api/transactions/:userId`
- `POST /api/transactions`
- `PUT /api/transactions/:id`
- `DELETE /api/transactions/:id`
- `GET /api/transactions/search/:userId`
- `GET /api/transactions/analytics/:userId`
- `GET /api/transactions/export/:userId/csv`

### Budgets
- `GET /api/budgets/:userId`
- `GET /api/budgets/status/:userId`
- `POST /api/budgets`
- `PUT /api/budgets/:id`
- `DELETE /api/budgets/:id`

### Debts
- `GET /api/debts/:userId`
- `GET /api/debts/summary/:userId`
- `POST /api/debts`
- `PUT /api/debts/:id`
- `PATCH /api/debts/:id/settle`
- `DELETE /api/debts/:id`

### Savings
- `GET /api/savings/:userId`
- `POST /api/savings`
- `PUT /api/savings/:id`
- `PATCH /api/savings/:id/add`
- `DELETE /api/savings/:id`

### Bills
- `GET /api/bills/:userId`
- `GET /api/bills/upcoming/:userId`
- `POST /api/bills`
- `PUT /api/bills/:id`
- `PATCH /api/bills/:id/pay`
- `DELETE /api/bills/:id`

## 💾 Database Schema

### New Tables in v2.0
1. **budgets** - Category-wise budget limits
2. **debts** - Debt tracking (bidirectional)
3. **savings_goals** - Savings goal management
4. **bill_reminders** - Bill payment reminders
5. **user_preferences** - User settings

### Enhanced Tables
- **transactions** - Added 5 new fields (notes, tags, date, recurring, attachment_url)

See [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for full schema details.

## 📖 How to Use

### Adding a Complete Transaction
1. Tap "Add" button
2. Select Expense or Income
3. Enter amount and title
4. Choose date (defaults to today)
5. Add category, notes, tags (optional)
6. Enable recurring if needed
7. Save

### Tracking Budgets
1. Tap "Budgets" quick action
2. Create budget with category and amount
3. See visual progress as you add transactions
4. Get alerts when approaching limit

### Managing Debts
1. Tap "Debts" quick action
2. Record debt with person and amount
3. Choose "I Owe" or "Owed to Me"
4. Set due date (optional)
5. Mark as settled when paid

### Creating Savings Goals
1. Tap "Savings" quick action
2. Set goal title and target amount
3. Track progress visually
4. Tap goal to add money
5. Goal auto-completes at target

### Viewing Analytics
1. Tap "Analytics" quick action
2. Select time period (Week/Month/Year)
3. View spending breakdown and trends

## 🚨 Important Notes

- **Database Migration Required**: Run `npm run migrate` after first installation
- **Date Picker**: Requires `@react-native-community/datetimepicker` package
- **API Configuration**: Update `mobile/constants/api.js` with correct IP if needed
- **Authentication**: Uses Clerk for user authentication (already integrated)

## 🐛 Troubleshooting

**Backend won't start?**
- Check if port 5000 is available
- Ensure PostgreSQL is running
- Verify database credentials

**Mobile can't connect to backend?**
- Get local IP: `ipconfig` (Windows) or `ifconfig` (Mac/Linux)
- Update `mobile/constants/api.js` with your IP
- Restart Expo server

**Date picker not showing?**
- Run: `npm install @react-native-community/datetimepicker`
- Restart Expo

## 📝 Original Project Structure

The original project structure and features have been preserved and enhanced. All original functionality (add, delete, view transactions with balance tracking) remains intact with additional features.

## 🎓 Development

**To develop new features:**
1. Create new backend route in `backend/routes/`
2. Create new mobile screen in `mobile/app/(root)/`
3. Add styles to appropriate style file
4. Update migrations if database changes needed

See [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for detailed development guidelines.

## 📊 Version History

- **v2.0.0** (Jan 26, 2026) - Major feature release
  - Added debt tracking
  - Added budget management
  - Added analytics
  - Added savings goals
  - Enhanced transactions with notes, tags, dates, recurring
  - 17 new major features

- **v1.0.0** - Original release
  - Basic transaction management
  - Income/expense tracking
  - Balance display

## 🎉 Credits

Built with ❤️ for personal finance management

**Version**: 2.0.0  
**Status**: Production Ready  
**Last Updated**: January 26, 2026

## Dependencies

- **Redis** - For rate limiting
- **Clerk** - For authentication

## Reset Instructions

To reset and start with a fresh app structure (Mobile only):

```bash
npm run reset-project
```

## License

This project is open-source under the MIT License.