// services/budgetAlertService.js
import { scheduleBudgetAlert } from './notificationService';
import { API_URL, authenticatedFetch } from '@/constants/api';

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
        // Fetch budget status which includes actual spent amounts
        const response = await authenticatedFetch(`${API_URL}/budgets/status/${userId}?period=monthly`);
        if (!response.ok) {
            console.log('No budgets found or error fetching budget status');
            return;
        }

        const budgetStatuses = await response.json();

        // Find relevant budget for this category
        const relevantBudgets = budgetStatuses.filter(budget =>
            budget.category === category
        );

        for (const budget of relevantBudgets) {
            const spent = parseFloat(budget.spent_amount || 0);
            const newSpent = spent + parseFloat(amount);
            const limit = parseFloat(budget.budget_amount);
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
