// context/NotificationContext.js
import React, { createContext, useContext, useState, useEffect } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import {
    registerForPushNotificationsAsync,
    areNotificationsEnabled,
    cancelAllNotifications,
    scheduleDailySummary,
    cancelNotification,
    getAllScheduledNotifications,
} from '@/services/notificationService';

const NotificationContext = createContext();

const NOTIFICATION_PREFS_KEY = '@notification_preferences';

export function NotificationProvider({ children }) {
    const [notificationsEnabled, setNotificationsEnabled] = useState(false);
    const [budgetAlertsEnabled, setBudgetAlertsEnabled] = useState(true);
    const [dailySummaryEnabled, setDailySummaryEnabled] = useState(false);
    const [pushToken, setPushToken] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    // Load preferences from AsyncStorage
    useEffect(() => {
        loadPreferences();
    }, []);

    // Setup notification listeners
    useEffect(() => {
        const notificationListener = Notifications.addNotificationReceivedListener(notification => {
            console.log('Notification received:', notification);
        });

        const responseListener = Notifications.addNotificationResponseReceivedListener(response => {
            console.log('Notification response:', response);
            // Handle notification tap here
            const data = response.notification.request.content.data;
            if (data?.type === 'budget_alert') {
                // Navigate to budgets screen
                console.log('Navigate to budgets');
            } else if (data?.type === 'daily_summary') {
                // Navigate to analytics screen
                console.log('Navigate to analytics');
            }
        });

        return () => {
            notificationListener.remove();
            responseListener.remove();
        };
    }, []);

    const loadPreferences = async () => {
        try {
            const prefs = await AsyncStorage.getItem(NOTIFICATION_PREFS_KEY);
            if (prefs) {
                const parsed = JSON.parse(prefs);
                setNotificationsEnabled(parsed.notificationsEnabled ?? false);
                setBudgetAlertsEnabled(parsed.budgetAlertsEnabled ?? true);
                setDailySummaryEnabled(parsed.dailySummaryEnabled ?? false);
            }

            // Check actual notification permissions
            const enabled = await areNotificationsEnabled();
            if (!enabled) {
                setNotificationsEnabled(false);
            }
        } catch (error) {
            console.error('Error loading notification preferences:', error);
        } finally {
            setIsLoading(false);
        }
    };

    const savePreferences = async (prefs) => {
        try {
            await AsyncStorage.setItem(NOTIFICATION_PREFS_KEY, JSON.stringify(prefs));
        } catch (error) {
            console.error('Error saving notification preferences:', error);
        }
    };

    const toggleNotifications = async () => {
        if (!notificationsEnabled) {
            // Request permissions
            const token = await registerForPushNotificationsAsync();
            if (token) {
                setPushToken(token);
                setNotificationsEnabled(true);
                await savePreferences({
                    notificationsEnabled: true,
                    budgetAlertsEnabled,
                    dailySummaryEnabled,
                });
                return true;
            } else {
                return false;
            }
        } else {
            // Disable notifications
            setNotificationsEnabled(false);
            await cancelAllNotifications();
            await savePreferences({
                notificationsEnabled: false,
                budgetAlertsEnabled,
                dailySummaryEnabled,
            });
            return true;
        }
    };

    const toggleBudgetAlerts = async () => {
        const newValue = !budgetAlertsEnabled;
        setBudgetAlertsEnabled(newValue);
        await savePreferences({
            notificationsEnabled,
            budgetAlertsEnabled: newValue,
            dailySummaryEnabled,
        });
    };

    const toggleDailySummary = async () => {
        const newValue = !dailySummaryEnabled;
        setDailySummaryEnabled(newValue);

        if (newValue) {
            // Schedule notification for 8:00 PM
            await scheduleDailySummary(20, 0);
        } else {
            // Cancel daily summary (we need to find it first or just cancel all if we tracked IDs)
            // For simplicity, we'll cancel all and reschedule others if needed, 
            // but a better approach is to store the ID.
            // Let's iterate and find the one with type 'daily_summary'
            const scheduled = await getAllScheduledNotifications();
            const daily = scheduled.find(n => n.content.data?.type === 'daily_summary');
            if (daily) {
                await cancelNotification(daily.identifier);
            }
        }

        await savePreferences({
            notificationsEnabled,
            budgetAlertsEnabled,
            dailySummaryEnabled: newValue,
        });
    };

    const value = {
        notificationsEnabled,
        budgetAlertsEnabled,
        dailySummaryEnabled,
        pushToken,
        isLoading,
        toggleNotifications,
        toggleBudgetAlerts,
        toggleDailySummary,
    };

    return (
        <NotificationContext.Provider value={value}>
            {children}
        </NotificationContext.Provider>
    );
}

export function useNotifications() {
    const context = useContext(NotificationContext);
    if (!context) {
        throw new Error('useNotifications must be used within NotificationProvider');
    }
    return context;
}
