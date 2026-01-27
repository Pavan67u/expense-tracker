import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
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
import { styles } from "@/assets/styles/create.styles";
import { COLORS } from "@/constants/colors";
import { API_URL } from "@/constants/api";
import { useTheme } from "@/context/ThemeContext";

export default function SettingsScreen() {
  const { user, isLoaded } = useUser();
  const router = useRouter();
  const { isDarkMode, toggleTheme } = useTheme();

  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);

  useEffect(() => {
    if (isLoaded && user) {
      setDisplayName(user?.firstName || user?.emailAddresses?.[0]?.emailAddress?.split("@")[0] || "User");
      setEmail(user?.emailAddresses?.[0]?.emailAddress || "");
      setPhoneNumber(user?.phoneNumbers?.[0]?.phoneNumber || "");
    }
  }, [user, isLoaded]);

  const handleUpdateProfile = async () => {
    if (!displayName.trim()) {
      Alert.alert("Error", "Display name cannot be empty");
      return;
    }

    setIsSaving(true);
    try {
      // In a real app, you'd update user profile via Clerk API
      // For now, we'll just show success
      Alert.alert("Success", "Profile updated successfully");
      setEditingName(false);
    } catch (error) {
      console.error("Error updating profile:", error);
      Alert.alert("Error", "Failed to update profile");
    } finally {
      setIsSaving(false);
    }
  };

  if (!isLoaded) {
    return (
      <View style={[styles.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator size="large" color={COLORS.primary} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Settings & Profile</Text>
        <View style={styles.saveButtonContainer} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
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
              onValueChange={toggleTheme}
              trackColor={{ false: '#E0E0E0', true: COLORS.primary }}
              thumbColor={COLORS.white}
            />
          </View>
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
              onValueChange={setNotificationsEnabled}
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
              value={notificationsEnabled}
              onValueChange={setNotificationsEnabled}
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
                  {biometricEnabled ? 'Enabled' : 'Disabled'}
                </Text>
              </View>
            </View>
            <Switch
              value={biometricEnabled}
              onValueChange={setBiometricEnabled}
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

          <TouchableOpacity style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="download-outline" size={20} color={COLORS.primary} />
              <Text style={{ color: COLORS.text, fontSize: 16, fontWeight: '600' }}>Export Data</Text>
            </View>
            <Ionicons name="chevron-forward" size={20} color={COLORS.textSecondary} />
          </TouchableOpacity>

          <TouchableOpacity style={{ paddingHorizontal: 16, paddingVertical: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', borderTopWidth: 1, borderTopColor: COLORS.border }}>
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

        <View style={{ height: 32 }} />
      </ScrollView>
    </View>
  );
}
