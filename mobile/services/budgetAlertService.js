// services/budgetAlertService.js
import { scheduleBudgetAlert } from './notificationService';
import { API_URL } from '@/constants/api';

/**
 * Check if a transaction triggers any budget alerts
 * @param {string} userId - User ID
 * @param {string} category - Transaction category
 * @param {number} amount - Transaction amount
 * @param {string} type - Transaction type (expense/income)
 * @param {boolean} budgetAlertsEnabled - Whether budget alerts are enabled
 */
export async function checkBudgetAlerts(userId, category, amount, type, budgetAlertsEnabled) {
    // Only check for expenses
    if (type !== 'expense' || !budgetAlertsEnabled) {
        return;
    }

    try {
        // Fetch user's budgets
        const response = await fetch(`${API_URL}/budgets/${userId}`);
        if (!response.ok) {
            console.log('No budgets found or error fetching budgets');
            return;
        }

        const budgets = await response.json();

        // Find relevant budgets for this category
        const relevantBudgets = budgets.filter(budget =>
            budget.category === category && budget.is_active
        );

        for (const budget of relevantBudgets) {
            const spent = parseFloat(budget.spent || 0);
            const newSpent = spent + parseFloat(amount);
            const limit = parseFloat(budget.amount);
            const percentUsed = Math.round((newSpent / limit) * 100);
            const previousPercent = Math.round((spent / limit) * 100);

            // Trigger alert at 80% threshold (only once)
            if (percentUsed >= 80 && previousPercent < 80) {
                await scheduleBudgetAlert(
                    budget.category,
                    percentUsed,
                    newSpent,
                    limit
                );
                console.log(`Budget alert triggered: ${budget.category} at ${percentUsed}%`);
            }

            // Trigger alert at 100% threshold (only once)
            if (percentUsed >= 100 && previousPercent < 100) {
                await scheduleBudgetAlert(
                    budget.category,
                    percentUsed,
                    newSpent,
                    limit
                );
                console.log(`Budget exceeded alert triggered: ${budget.category} at ${percentUsed}%`);
            }
        }
    } catch (error) {
        console.error('Error checking budget alerts:', error);
    }
}
