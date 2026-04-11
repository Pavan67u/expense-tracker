import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  Platform,
} from "react-native";
import { useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
import { handleUserAction } from "@/services/dynamicNotificationService";

// Dynamic import to avoid crash if module is missing (e.g. on web)
const DateTimePicker = Platform.OS === "ios"
  ? (() => { try { return require("@react-native-community/datetimepicker").default; } catch { return null; } })()
  : null;

export default function CreateDebt() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);

  const [personName, setPersonName] = useState("");
  const [amount, setAmount] = useState("");
  const [type, setType] = useState("i_owe");
  const [description, setDescription] = useState("");
  const [dueDate, setDueDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [userCurrency, setUserCurrency] = useState('INR');

  // Load user currency preference on mount
  useEffect(() => {
    const loadCurrency = async () => {
      if (!user?.id) return;
      try {
        const res = await authenticatedFetch(`${API_URL}/preferences/${user.id}`);
        if (res.ok) {
          const prefs = await res.json();
          if (prefs?.currency) setUserCurrency(prefs.currency);
        }
      } catch (e) {
        console.log('Currency preference load skipped');
      }
    };
    loadCurrency();
  }, [user?.id]);

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert("Error", "User not authenticated");
      return;
    }
    if (!personName.trim()) {
      Alert.alert("Error", "Please enter person's name");
      return;
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authenticatedFetch(`${API_URL}/debts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          person_name: personName,
          amount: parseFloat(amount),
          type,
          description: description || null,
          due_date: new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate()).toISOString().split('T')[0],
        }),
      });

      if (!response.ok) throw new Error("Failed to create debt");

      // Send dynamic account-aware notification
      await handleUserAction('debt_update', {
        personName,
        amount: parseFloat(amount),
        type,
        description: description || '',
      }, { currency: userCurrency });

      Alert.alert("Success", "Debt recorded successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Record Debt</Text>
        <TouchableOpacity disabled={isLoading} onPress={handleSave}>
          <Ionicons
            name="checkmark"
            size={24}
            color={isLoading ? COLORS.textSecondary : COLORS.primary}
          />
        </TouchableOpacity>
      </View>

      <ScrollView style={{ flex: 1 }}>
        <View style={styles.card}>
          <View style={styles.typeSelector}>
            <TouchableOpacity
              style={[styles.typeButton, type === "i_owe" && styles.typeButtonActive]}
              onPress={() => setType("i_owe")}
            >
              <Ionicons
                name="arrow-up-circle"
                size={20}
                color={type === "i_owe" ? COLORS.white : COLORS.expense}
              />
              <Text
                style={[
                  styles.typeButtonText,
                  type === "i_owe" && styles.typeButtonTextActive,
                ]}
              >
                I Owe
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.typeButton,
                type === "owed_to_me" && styles.typeButtonActive,
              ]}
              onPress={() => setType("owed_to_me")}
            >
              <Ionicons
                name="arrow-down-circle"
                size={20}
                color={type === "owed_to_me" ? COLORS.white : COLORS.income}
              />
              <Text
                style={[
                  styles.typeButtonText,
                  type === "owed_to_me" && styles.typeButtonTextActive,
                ]}
              >
                Owed to Me
              </Text>
            </TouchableOpacity>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Person Name</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter person's name"
              placeholderTextColor={COLORS.textLight}
              value={personName}
              onChangeText={setPersonName}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Due Date (Optional)</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <Text style={styles.dateText}>{dueDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && DateTimePicker && (
            <DateTimePicker
              value={dueDate}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) setDueDate(selectedDate);
              }}
            />
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add notes..."
              placeholderTextColor={COLORS.textLight}
              value={description}
              onChangeText={setDescription}
              multiline
              numberOfLines={3}
            />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
