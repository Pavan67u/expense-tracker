import { useState, useEffect } from "react";
import { useUser } from "@clerk/clerk-expo";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Switch,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { createCreateStyles } from "@/assets/styles/create.styles";
import { getColors } from "@/constants/colors";
import { API_URL, authenticatedFetch } from "@/constants/api";
import { useTheme } from "@/context/ThemeContext";
import { useNotifications } from "@/context/NotificationContext";
import { useBiometrics } from "@/context/BiometricContext";
import { handleUserAction } from "@/services/dynamicNotificationService";

export default function SettingsScreen() {
  const CURRENCIES = ["INR", "USD", "EUR", "GBP", "JPY", "AUD"];
  const { user, isLoaded } = useUser();
  const { isDarkMode, toggleTheme } = useTheme();
  const {
    notificationsEnabled,
    budgetAlertsEnabled,
    dailySummaryEnabled,
    toggleNotifications,
    toggleBudgetAlerts,
    toggleDailySummary,
  } = useNotifications();

  const { isBiometricEnabled, toggleBiometric, isSupported } = useBiometrics();

  // Get dynamic colors and styles based on theme
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [currency, setCurrency] = useState("INR");
  const [, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingName, setEditingName] = useState(false);

  const savePreferences = async (themeValue, currencyValue) => {
    if (!user?.id) return;
    try {
      await authenticatedFetch(`${API_URL}/preferences/${user.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          theme: themeValue ? "dark" : "light",
          currency: currencyValue,
        }),
      });
    } catch (error) {
      console.error("Error saving preferences:", error);
    }
  };

  useEffect(() => {
    if (isLoaded && user) {
      setDisplayName(user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "User");
      setEmail(user?.emailAddresses?.[0]?.emailAddress || "");
      setPhoneNumber(user?.phoneNumbers?.[0]?.phoneNumber || "");
    }
  }, [user, isLoaded]);

  useEffect(() => {
    const loadPreferences = async () => {
      if (!user?.id) return;
      try {
        const response = await authenticatedFetch(`${API_URL}/preferences/${user.id}`);
        if (!response.ok) return;
        const prefs = await response.json();
        if (prefs?.currency) {
          setCurrency(prefs.currency);
        }
      } catch (error) {
        console.error("Error loading preferences:", error);
      }
    };

    loadPreferences();
  }, [user?.id]);

  const handleUpdateProfile = async () => {
    console.log('handleUpdateProfile called');
    if (!displayName.trim()) {
      Alert.alert("Error", "Display name cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      // Update user's first name via Clerk
      await user.update({
        firstName: displayName.trim(),
      });
      Alert.alert("Success", "Profile updated successfully");
      setEditingName(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile. Please try again.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportData = async () => {
    try {
      Alert.alert(
        "Export Data",
        "Choose export format:",
        [
          {
            text: "Cancel",
            style: "cancel"
          },
          {
            text: "CSV",
            onPress: () => exportFile("csv")
          },
          {
            text: "JSON",
            onPress: () => exportFile("json")
          }
        ]
      );
    } catch (error) {
      console.error("Error:", error);
    }
  };

  const exportFile = async (format) => {
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert("Error", "Sharing is not available on this device");
        return;
      }

      setIsLoading(true);
      const fileUri = FileSystem.documentDirectory + `transactions.${format}`;
      const url = `${API_URL}/transactions/export/${user.id}?format=${format}`;

      console.log(`Downloading ${format} from ${url}`);

      // Use authenticatedFetch to include auth token, then save to file
      const response = await authenticatedFetch(url);

      if (!response.ok) {
        throw new Error(`Failed to download file: ${response.status}`);
      }

      const content = await response.text();
      await FileSystem.writeAsStringAsync(fileUri, content);

      // Share/Save the file
      await Sharing.shareAsync(fileUri, {
        mimeType: format === 'csv' ? 'text/csv' : 'application/json',
        dialogTitle: 'Export Transactions'
      });

    } catch (error) {
      console.error("Export error:", error);
      Alert.alert("Error", `Failed to export: ${error.message}`);
    } finally {
      setIsLoading(false);
    }
  };

  const handleCurrencyChange = () => {
    Alert.alert(
      "Select Currency",
      "Choose your preferred currency",
      [
        ...CURRENCIES.map((c) => ({
          text: c,
          onPress: async () => {
            setCurrency(c);
            await savePreferences(isDarkMode, c);
            // Send notification about currency change
            await handleUserAction('settings_changed', {
              setting: 'currency',
              newValue: c,
            });
          },
        })),
        { text: "Cancel", style: "cancel" },
      ]
    );
  };

  const handleToggleNotifications = async () => {
    await toggleNotifications();
    await handleUserAction('settings_changed', {
      setting: 'notifications',
      newValue: !notificationsEnabled,
    });
  };

  const handleToggleBiometric = async () => {
    const success = await toggleBiometric();
    if (success) {
      await handleUserAction('settings_changed', {
        setting: 'biometric',
        newValue: !isBiometricEnabled,
      });
    }
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      "Delete Account",
      "Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted.",
      [
        {
          text: "Cancel",
          style: "cancel"
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              // Delete user account via Clerk
              await user.delete();
              Alert.alert("Account Deleted", "Your account has been successfully deleted.");
            } catch (error) {
              console.error("Error deleting account:", error);
              Alert.alert("Error", "Failed to delete account. Please contact support.");
            }
          }
        }
      ]
    );
  };

  if (!isLoaded) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 0, paddingBottom: 32 }}>
      {/* Profile Section */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <Text style={styles.sectionSub}>Manage your account information</Text>
        </View>

        <View style={styles.inputContainer}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={styles.inputLabel}>Display Name</Text>
            {!editingName && (
              <TouchableOpacity onPress={() => setEditingName(true)}>
                <Ionicons name="create-outline" size={18} color={COLORS.primary} />
              </TouchableOpacity>
            )}
          </View>
          {editingName ? (
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
              <TextInput
                style={[styles.input, { flex: 1 }]}
                value={displayName}
                onChangeText={setDisplayName}
                placeholder="Enter display name"
                placeholderTextColor={COLORS.textLight}
              />
              <TouchableOpacity
                style={[styles.quickPill, styles.quickPillActive]}
                onPress={handleUpdateProfile}
                disabled={isSaving}
              >
                {isSaving ? (
                  <ActivityIndicator size="small" color={COLORS.white} />
                ) : (
                  <>
                    <Ionicons name="checkmark" size={14} color={COLORS.white} />
                    <Text style={[styles.quickPillText, styles.quickPillTextActive]}>Save</Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          ) : (
            <Text style={{ color: COLORS.text, marginTop: 8, fontSize: 16 }}>{displayName}</Text>
          )}
        </View>

        <View style={styles.inputContainer}>
          <Text style={styles.inputLabel}>Email</Text>
          <Text style={{ color: COLORS.textSecondary, marginTop: 8, fontSize: 16 }}>{email}</Text>
          <Text style={[styles.sectionSub, { marginTop: 4 }]}>Email cannot be changed</Text>
        </View>

        {phoneNumber && (
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Phone</Text>
            <Text style={{ color: COLORS.text, marginTop: 8, fontSize: 16 }}>{phoneNumber}</Text>
          </View>
        )}
      </View>

      {/* Theme & Appearance */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Appearance</Text>
          <Text style={styles.sectionSub}>Customize how the app looks</Text>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name={isDarkMode ? "moon" : "sunny"} size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Dark Mode</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                {isDarkMode ? 'Enabled' : 'Disabled'}
              </Text>
            </View>
          </View>
          <Switch
            value={isDarkMode}
            onValueChange={async (value) => {
              console.log('Toggle pressed - Current isDarkMode:', isDarkMode, 'New value:', value);
              toggleTheme();
              savePreferences(!isDarkMode, currency);
              // Send notification about theme change
              await handleUserAction('settings_changed', {
                setting: 'theme',
                newValue: !isDarkMode ? 'dark' : 'light',
              });
              console.log('After toggleTheme called');
            }}
            trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <TouchableOpacity
          style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border }}
          onPress={handleCurrencyChange}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="globe-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Currency</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                {currency}
              </Text>
            </View>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* Notifications */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Notifications</Text>
          <Text style={styles.sectionSub}>Control how you receive updates</Text>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="notifications-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Push Notifications</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                {notificationsEnabled ? 'Enabled' : 'Disabled'}
              </Text>
            </View>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={handleToggleNotifications}
            trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="shield-checkmark-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Budget Alerts</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                Notify when budget is exceeded
              </Text>
            </View>
          </View>
          <Switch
            value={budgetAlertsEnabled}
            onValueChange={toggleBudgetAlerts}
            trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="time-outline" size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Daily Summary</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                Receive a spending summary at 8 PM
              </Text>
            </View>
          </View>
          <Switch
            value={dailySummaryEnabled}
            onValueChange={toggleDailySummary}
            trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Security */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Security</Text>
          <Text style={styles.sectionSub}>Keep your account secure</Text>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="finger-print" size={20} color={COLORS.primary} />
            <View>
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Biometric Auth</Text>
              <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 2 }}>
                {isSupported ? (isBiometricEnabled ? 'Enabled' : 'Disabled') : 'Not Supported'}
              </Text>
            </View>
          </View>
          <Switch
            value={isBiometricEnabled}
            onValueChange={handleToggleBiometric}
            disabled={!isSupported}
            trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
            thumbColor={COLORS.white}
          />
        </View>
      </View>

      {/* Data & Privacy */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Data & Privacy</Text>
          <Text style={styles.sectionSub}>Manage your data</Text>
        </View>

        <TouchableOpacity
          style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
          onPress={handleExportData}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="download-outline" size={20} color={COLORS.primary} />
            <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Export Data</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border }}
          onPress={handleDeleteAccount}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <Ionicons name="trash-outline" size={20} color={COLORS.expense} />
            <Text style={{ color: COLORS.expense, fontSize: 16, fontWeight: '600' }}>Delete Account</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      {/* About */}
      <View style={styles.sectionCard}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>About</Text>
        </View>

        <View style={{ paddingHorizontal: 16, paddingVertical: 12 }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: COLORS.textSecondary }}>App Version</Text>
            <Text style={{ color: COLORS.text, fontWeight: '600' }}>1.0.0</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 12 }}>
            <Text style={{ color: COLORS.textSecondary }}>Build</Text>
            <Text style={{ color: COLORS.text, fontWeight: '600' }}>2026.01</Text>
          </View>
          <TouchableOpacity style={{ marginTop: 12 }}>
            <Text style={{ color: COLORS.primary, textAlign: 'center', fontSize: 14 }}>View Terms & Conditions</Text>
          </TouchableOpacity>
        </View>
      </View>

    </ScrollView>
  );
}
