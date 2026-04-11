// Dynamic account-based notification service
import { scheduleNotification } from './notificationService';
import { API_URL } from '@/constants/api';

/**
 * Notify user when a transaction is created/confirmed
 */
export async function notifyTransactionCreated(title, amount, category, type, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  const displayTitle = type === 'income' ? `💰 Income Added` : `💸 Expense Recorded`;
  
  return await scheduleNotification(
    displayTitle,
    `${title} (${symbol}${amount.toFixed(2)}) in ${category}`,
    {
      type: 'transaction_created',
      category,
      amount,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user about upcoming bills
 */
export async function notifyBillDueReminder(billTitle, amount, daysUntilDue, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  let message;
  
  if (daysUntilDue === 0) {
    message = `Your bill "${billTitle}" (${symbol}${amount.toFixed(2)}) is DUE TODAY!`;
  } else if (daysUntilDue === 1) {
    message = `Your bill "${billTitle}" (${symbol}${amount.toFixed(2)}) is due tomorrow`;
  } else {
    message = `Your bill "${billTitle}" (${symbol}${amount.toFixed(2)}) is due in ${daysUntilDue} days`;
  }

  return await scheduleNotification(
    '📋 Bill Reminder',
    message,
    {
      type: 'bill_reminder',
      billTitle,
      amount,
      daysUntilDue,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user on savings goal milestone
 */
export async function notifySavingsMilestone(goalTitle, currentAmount, targetAmount, percentComplete, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  
  let emoji = '🎯';
  if (percentComplete >= 100) emoji = '🎉';
  else if (percentComplete >= 75) emoji = '🔥';
  else if (percentComplete >= 50) emoji = '⭐';
  
  return await scheduleNotification(
    `${emoji} Savings Goal Update`,
    `${goalTitle}: ${symbol}${currentAmount.toFixed(2)} of ${symbol}${targetAmount.toFixed(2)} (${percentComplete}%)`,
    {
      type: 'savings_milestone',
      goalTitle,
      currentAmount,
      targetAmount,
      percentComplete,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user about debt tracking
 */
export async function notifyDebtUpdate(personName, amount, type, description, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  const relationText = type === 'i_owe' ? `You owe ${personName}` : `${personName} owes you`;
  
  return await scheduleNotification(
    '📝 Debt Update',
    `${relationText}: ${symbol}${amount.toFixed(2)}${description ? ` (${description})` : ''}`,
    {
      type: 'debt_update',
      personName,
      amount,
      debtType: type,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user about account settings changes
 */
export async function notifySettingsChanged(setting, newValue) {
  const messages = {
    theme: `Theme changed to ${newValue}`,
    currency: `Currency changed to ${newValue}`,
    notifications: `Notifications ${newValue ? 'enabled' : 'disabled'}`,
    biometric: `Biometric lock ${newValue ? 'enabled' : 'disabled'}`,
  };

  return await scheduleNotification(
    '⚙️ Settings Updated',
    messages[setting] || `${setting} updated to ${newValue}`,
    {
      type: 'settings_changed',
      setting,
      newValue,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user about budget creation/update
 */
export async function notifyBudgetCreated(category, amount, period, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  
  return await scheduleNotification(
    '💰 Budget Created',
    `${category}: ${symbol}${amount.toFixed(2)} per ${period}`,
    {
      type: 'budget_created',
      category,
      amount,
      period,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user when spending exceeds a threshold
 */
export async function notifySpendingThreshold(category, spent, limit, percent, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  
  let emoji = '⚠️';
  if (percent >= 100) emoji = '🚨';
  else if (percent >= 90) emoji = '⚡';
  
  return await scheduleNotification(
    `${emoji} Spending Alert`,
    `${category}: ${symbol}${spent.toFixed(2)} of ${symbol}${limit.toFixed(2)} (${percent}%)`,
    {
      type: 'spending_threshold',
      category,
      spent,
      limit,
      percent,
    },
    { seconds: 1 }
  );
}

/**
 * Notify user about recurring transaction
 */
export async function notifyRecurringTransaction(title, amount, frequency, currency = 'INR') {
  const symbol = currency === 'INR' ? '₹' : currency === 'USD' ? '$' : currency;
  
  return await scheduleNotification(
    '🔄 Recurring Transaction',
    `${title}: ${symbol}${amount.toFixed(2)} (${frequency})`,
    {
      type: 'recurring_transaction',
      title,
      amount,
      frequency,
    },
    { seconds: 1 }
  );
}

/**
 * Stream of notifications for user actions - call this when user performs actions
 */
export async function handleUserAction(action, data, userPreferences = {}) {
  const { currency = 'INR' } = userPreferences;

  switch (action) {
    case 'transaction_created':
      return await notifyTransactionCreated(
        data.title,
        data.amount,
        data.category,
        data.type,
        currency
      );

    case 'bill_due':
      return await notifyBillDueReminder(
        data.title,
        data.amount,
        data.daysUntilDue,
        currency
      );

    case 'savings_milestone':
      return await notifySavingsMilestone(
        data.goalTitle,
        data.currentAmount,
        data.targetAmount,
        data.percentComplete,
        currency
      );

    case 'debt_update':
      return await notifyDebtUpdate(
        data.personName,
        data.amount,
        data.type,
        data.description,
        currency
      );

    case 'settings_changed':
      return await notifySettingsChanged(data.setting, data.newValue);

    case 'budget_created':
      return await notifyBudgetCreated(
        data.category,
        data.amount,
        data.period,
        currency
      );

    case 'spending_threshold':
      return await notifySpendingThreshold(
        data.category,
        data.spent,
        data.limit,
        data.percent,
        currency
      );

    case 'recurring_transaction':
      return await notifyRecurringTransaction(
        data.title,
        data.amount,
        data.frequency,
        currency
      );

    default:
      console.warn(`Unknown notification action: ${action}`);
      return null;
  }
}
