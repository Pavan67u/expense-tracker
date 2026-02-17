// services/notificationService.js
import * as Notifications from 'expo-notifications';
import * as Device from 'expo-device';
import { Platform } from 'react-native';
import Constants from 'expo-constants';

// Configure notification behavior
Notifications.setNotificationHandler({
    handleNotification: async () => ({
        shouldShowAlert: true,
        shouldPlaySound: true,
        shouldSetBadge: true,
    }),
});

/**
 * Request notification permissions from the user
 */
export async function registerForPushNotificationsAsync() {
    let token;

    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    if (Device.isDevice) {
        const { status: existingStatus } = await Notifications.getPermissionsAsync();
        let finalStatus = existingStatus;

        if (existingStatus !== 'granted') {
            const { status } = await Notifications.requestPermissionsAsync();
            finalStatus = status;
        }

        if (finalStatus !== 'granted') {
            console.log('Failed to get push token for push notification!');
            return null;
        }

        try {
            const projectId = Constants?.expoConfig?.extra?.eas?.projectId ?? Constants?.easConfig?.projectId;
            if (!projectId) {
                console.warn('Project ID not found');
            }
            token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
            console.log('Push token:', token);
        } catch (e) {
            console.error('Error getting push token:', e);
            token = null;
        }
    } else {
        console.log('Must use physical device for Push Notifications');
    }

    return token;
}

/**
 * Schedule a local notification
 */
export async function scheduleNotification(title, body, data = {}, trigger = null) {
    try {
        const id = await Notifications.scheduleNotificationAsync({
            content: {
                title,
                body,
                data,
                sound: true,
            },
            trigger: trigger || { seconds: 1 },
        });
        return id;
    } catch (error) {
        console.error('Error scheduling notification:', error);
        return null;
    }
}

/**
 * Schedule a budget alert notification
 */
export async function scheduleBudgetAlert(budgetName, percentUsed, amountSpent, budgetLimit) {
    const title = percentUsed >= 100
        ? '🚨 Budget Exceeded!'
        : '⚠️ Budget Alert';

    const body = percentUsed >= 100
        ? `You've exceeded your ${budgetName} budget! Spent ₹${amountSpent.toFixed(2)} of ₹${budgetLimit.toFixed(2)}`
        : `You've used ${percentUsed}% of your ${budgetName} budget (₹${amountSpent.toFixed(2)} of ₹${budgetLimit.toFixed(2)})`;

    return await scheduleNotification(title, body, {
        type: 'budget_alert',
        budgetName,
        percentUsed,
    });
}

/**
 * Schedule a daily summary notification
 */
export async function scheduleDailySummary(hour = 20, minute = 0) {
    const trigger = {
        type: Notifications.SchedulableTriggerInputTypes.CALENDAR,
        hour,
        minute,
        repeats: true,
    };

    // Ensure we have a channel for Android
    if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync('default', {
            name: 'default',
            importance: Notifications.AndroidImportance.MAX,
            vibrationPattern: [0, 250, 250, 250],
            lightColor: '#FF231F7C',
        });
    }

    return await scheduleNotification(
        '📊 Daily Spending Summary',
        'Tap to view your spending for today',
        { type: 'daily_summary' },
        trigger
    );
}

/**
 * Cancel a scheduled notification
 */
export async function cancelNotification(notificationId) {
    try {
        await Notifications.cancelScheduledNotificationAsync(notificationId);
        return true;
    } catch (error) {
        console.error('Error canceling notification:', error);
        return false;
    }
}

/**
 * Cancel all scheduled notifications
 */
export async function cancelAllNotifications() {
    try {
        await Notifications.cancelAllScheduledNotificationsAsync();
        return true;
    } catch (error) {
        console.error('Error canceling all notifications:', error);
        return false;
    }
}

/**
 * Get all scheduled notifications
 */
export async function getAllScheduledNotifications() {
    try {
        return await Notifications.getAllScheduledNotificationsAsync();
    } catch (error) {
        console.error('Error getting scheduled notifications:', error);
        return [];
    }
}

/**
 * Check if notifications are enabled
 */
export async function areNotificationsEnabled() {
    const { status } = await Notifications.getPermissionsAsync();
    return status === 'granted';
}
