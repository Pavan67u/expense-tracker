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
import DateTimePicker from "@react-native-community/datetimepicker";
import { handleUserAction } from "@/services/dynamicNotificationService";

export default function CreateSavingsGoal() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);

  const [title, setTitle] = useState("");
  const [targetAmount, setTargetAmount] = useState("");
  const [currentAmount, setCurrentAmount] = useState("");
  const [deadline, setDeadline] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [description, setDescription] = useState("");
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
      } catch (_e) {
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
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a goal title");
      return;
    }
    if (!targetAmount || isNaN(parseFloat(targetAmount)) || parseFloat(targetAmount) <= 0) {
      Alert.alert("Error", "Please enter a valid target amount");
      return;
    }

    const amount = currentAmount ? parseFloat(currentAmount) : 0;
    if (isNaN(amount) || amount < 0) {
      Alert.alert("Error", "Invalid current amount");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authenticatedFetch(`${API_URL}/savings`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          target_amount: parseFloat(targetAmount),
          current_amount: amount,
          deadline: deadline.toISOString().split('T')[0],
          description: description || null,
        }),
      });

      if (!response.ok) throw new Error("Failed to create savings goal");

      // Send dynamic account-aware notification
      await handleUserAction('savings_milestone', {
        goalTitle: title.trim(),
        currentAmount: amount,
        targetAmount: parseFloat(targetAmount),
        percentComplete: Math.round((amount / parseFloat(targetAmount)) * 100),
      }, { currency: userCurrency });

      Alert.alert("Success", "Savings goal created successfully", [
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
        <Text style={styles.headerTitle}>Create Savings Goal</Text>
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
          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Goal Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Vacation, New Phone"
              placeholderTextColor={COLORS.textLight}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Target Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              value={targetAmount}
              onChangeText={setTargetAmount}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Current Saved Amount (₹)</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              value={currentAmount}
              onChangeText={setCurrentAmount}
              keyboardType="decimal-pad"
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Target Deadline</Text>
            <TouchableOpacity
              style={styles.dateButton}
              onPress={() => setShowDatePicker(true)}
            >
              <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
              <Text style={styles.dateText}>{deadline.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>

          {showDatePicker && (
            <DateTimePicker
              value={deadline}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) setDeadline(selectedDate);
              }}
            />
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description (Optional)</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Why are you saving for this?"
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
