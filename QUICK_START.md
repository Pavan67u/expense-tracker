# Quick Start Guide - Expense Tracker 2.0

## 🚀 Installation & Setup (5 minutes)

### Step 1: Install Dependencies
```bash
# Backend
cd backend
npm install

# Mobile
cd mobile
npm install
npm install @react-native-community/datetimepicker
```

### Step 2: Run Database Migrations
```bash
cd backend
npm run migrate
```

### Step 3: Start the Application
```bash
# Terminal 1: Backend
cd backend
npm start
# Should show: ✅ Server running on http://0.0.0.0:5000

# Terminal 2: Mobile
cd mobile
npm start
# Scan QR code with Expo Go app or press 'w' for web
```

---

## 📱 Using New Features

### 1. **Add a Complete Transaction** (with details)
```
Home → Tap "Add" → 
  • Select Type (Expense/Income)
  • Enter Amount
  • Enter Title
  • Pick Date
  • Add Notes
  • Add Tags (comma separated)
  • Enable Recurring (optional)
  • Save
```

### 2. **Edit a Transaction**
```
Home → Tap on any transaction → 
  • Modify any field
  • Save
```

### 3. **Track Budgets**
```
Home → Tap "Budgets" →
  • Tap + to create budget
  • Select Category & Amount
  • View progress bars
  • 🟢 Green = Safe
  • 🟠 Orange = Warning (80%+)
  • 🔴 Red = Over budget
```

### 4. **Track Debts** (New!)
```
Home → Tap "Debts" →
  • Tap + to add debt
  • Choose: "I Owe" or "Owed to Me"
  • Enter person name & amount
  • Set due date (optional)
  • Track total owed vs owing
  • Tap debt to mark as settled
```

### 5. **Create Savings Goals**
```
Home → Tap "Savings" →
  • Create goal with target
  • Current amount
  • Set deadline
  • Tap goal to add money
  • Goal auto-completes at target
```

### 6. **View Analytics**
```
Home → Tap "Analytics" →
  • Select period (Week/Month/Year)
  • View spending breakdown
  • See 6-month trends
  • Find top 5 expenses
```

---

## 🎯 Key New Features at a Glance

| Feature | Location | Access |
|---------|----------|--------|
| **Edit Transaction** | Home Screen | Tap any transaction |
| **Budgets** | Quick Action | Home → Budgets button |
| **Debts** | Quick Action | Home → Debts button |
| **Savings** | Quick Action | Home → Savings button |
| **Analytics** | Quick Action | Home → Analytics button |
| **Search/Filter** | Backend Ready | (UI coming soon) |
| **Export CSV** | Backend Ready | (UI coming soon) |
| **Recurring Trans** | Create Screen | Toggle on add/edit |
| **Notes & Tags** | Create Screen | Optional fields |

---

## 🔧 Configuration

### Update API URL (if needed)
```javascript
// mobile/constants/api.js
export const API_URL = 'http://YOUR_LOCAL_IP:5000/api';
```

Replace `YOUR_LOCAL_IP` with your computer's local IP (e.g., 192.168.1.100)

---

## ✨ Feature Highlights

### Debt Tracking
- Track money you **owe** to others
- Track money **owed to you**
- Set **due dates** with overdue indicators
- Mark as **settled** with settlement date
- See **summary totals** at a glance

### Budget Management
- Set per-category budgets
- Choose period (weekly/monthly/yearly)
- Visual progress indicators
- Color-coded alerts
- Compare spending vs limit

### Analytics
- Spending by category
- 6-month trends
- Top 5 expenses
- Multiple time periods
- Visual charts

### Enhanced Transactions
- Custom date selection
- Add notes to transactions
- Tag transactions (e.g., #work, #personal)
- Mark as recurring
- Choose frequency (daily/weekly/monthly/yearly)

---

## 📊 Database Changes

New tables created:
- ✅ `budgets` - Budget tracking
- ✅ `debts` - Debt management
- ✅ `savings_goals` - Savings tracking
- ✅ `bill_reminders` - Bill reminders
- ✅ `user_preferences` - User settings

Enhanced `transactions` table:
- ✅ `notes` - Add descriptions
- ✅ `tags` - Categorize with tags
- ✅ `transaction_date` - Set custom date
- ✅ `is_recurring` - Mark as recurring
- ✅ `recurring_frequency` - Daily/Weekly/Monthly/Yearly

---

## 🐛 Troubleshooting

### Backend won't start
```bash
# Check if port 5000 is in use
# Try: npm start --port 5001
```

### Mobile can't connect to backend
```bash
# Get your local IP
# Windows: ipconfig | findstr "IPv4"
# Mac/Linux: ifconfig | grep inet

# Update api.js with your IP
export const API_URL = 'http://192.168.x.x:5000/api';
```

### Date Picker not working
```bash
# Reinstall the package
npm install @react-native-community/datetimepicker
```

### Database migration error
```bash
# Ensure PostgreSQL is running
# Check database connection in .env
npm run migrate
```

---

## 📝 Example Use Cases

### Managing a Loan
1. Go to Debts
2. Add debt: "I Owe John $500 (Due: 2/26/2026)"
3. Each month, tap "Mark as Settled" for partial payment
4. View total owed in summary

### Tracking Monthly Budget
1. Go to Budgets
2. Create budgets for each category
3. As you add transactions, see progress bars
4. Orange alert at 80%, red when over
5. Next month, budgets reset

### Saving for Vacation
1. Go to Savings
2. Create goal: "$5000 - Europe Trip (Due: 12/31/2026)"
3. Each time you save, tap the goal
4. Enter amount to add
5. Goal auto-completes when target reached

### Analyzing Spending
1. Go to Analytics
2. Select month view
3. See which categories you spend most on
4. View 6-month trends
5. Identify areas to cut

---

## 🎓 API Examples

### Create a Debt
```bash
curl -X POST http://localhost:5000/api/debts \
  -H "Content-Type: application/json" \
  -d '{
    "user_id": "user_123",
    "person_name": "John Doe",
    "amount": 100,
    "type": "i_owe",
    "due_date": "2026-02-26"
  }'
```

### Get Budget Status
```bash
curl http://localhost:5000/api/budgets/status/user_123?period=monthly
```

### Get Analytics
```bash
curl http://localhost:5000/api/transactions/analytics/user_123?period=month
```

---

## 🔄 Workflow Example

```
Day 1: Create Transaction
  Home → Add → "Dinner" → $25 → Food & Drinks → Save

Day 2: Add Budget
  Budgets → Create → Food & Drinks → $300/month

Day 3: Track Progress
  Budgets → See progress bar → 8% of $300 used

Day 7: Log Debt
  Debts → Add → "Borrowed from John" → $50 → I Owe → Save

Day 21: View Analytics
  Analytics → Month view → Spending by category breakdown

Day 28: Pay Debt
  Debts → Tap "Owed to John" → Mark Settled

Month End: Summary
  Home → Check balance → See budget usage → Plan next month
```

---

## 📚 Documentation Files

1. **FEATURES.md** - Complete feature guide
2. **IMPLEMENTATION_SUMMARY.md** - Technical implementation details
3. **README.md** - Original project documentation
4. **This File** - Quick start guide

---

## ✅ Verification Checklist

After setup, verify:
- [ ] Backend running (check port 5000)
- [ ] Mobile app starts with Expo
- [ ] Home screen shows balance card
- [ ] Can add a transaction
- [ ] Budgets quick action works
- [ ] Debts quick action works
- [ ] Savings quick action works
- [ ] Analytics quick action works
- [ ] Can edit existing transaction
- [ ] Can create debt record
- [ ] Can view debt summary

---

## 🎉 You're Ready!

You now have a fully-featured expense tracker with:
- ✅ Transaction management (create, read, update, delete)
- ✅ Budget tracking with visual indicators
- ✅ Debt management (bidirectional)
- ✅ Savings goal tracking
- ✅ Analytics and reports
- ✅ Transaction search and filtering
- ✅ Data export capability
- ✅ Notes, tags, and recurring transactions

**Happy tracking!** 💰

---

## 📞 Need Help?

Check the [FEATURES.md](./FEATURES.md) for detailed feature documentation.
Check the [IMPLEMENTATION_SUMMARY.md](./IMPLEMENTATION_SUMMARY.md) for technical details.

---

**Last Updated**: January 26, 2026  
**Version**: 2.0.0
