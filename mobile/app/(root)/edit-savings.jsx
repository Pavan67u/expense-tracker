import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { useRouter, useLocalSearchParams } from "expo-router";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  ScrollView,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";

const DateTimePicker = Platform.OS === "ios"
  ? (() => { try { return require("@react-native-community/datetimepicker").default; } catch { return null; } })()
  : null;

export default function EditSavingsGoal() {
  const { user } = useUser();
  const router = useRouter();
  const params = useLocalSearchParams();
  const goalId = params.id;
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
  const [isFetching, setIsFetching] = useState(true);

  const loadGoal = useCallback(async () => {
    if (!user?.id || !goalId) {
      setIsFetching(false);
      return;
    }
    try {
      const response = await authenticatedFetch(`${API_URL}/savings/${user.id}/${goalId}`);
      if (!response.ok) throw new Error("Goal not found");
      const data = await response.json();
      setTitle(data.title || "");
      setTargetAmount(data.target_amount?.toString() || "");
      setCurrentAmount(data.current_amount?.toString() || "");
      setDeadline(data.deadline ? new Date(data.deadline) : new Date());
      setDescription(data.description || "");
    } catch (error) {
      console.error("Error loading savings goal:", error);
      Alert.alert("Error", "Failed to load savings goal");
    } finally {
      setIsFetching(false);
    }
  }, [user?.id, goalId]);

  useEffect(() => {
    loadGoal();
  }, [loadGoal]);

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert("Error", "User not authenticated");
      return;
    }
    if (!goalId) {
      Alert.alert("Error", "Savings goal not found");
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
      const response = await authenticatedFetch(`${API_URL}/savings/${goalId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          target_amount: parseFloat(targetAmount),
          current_amount: amount,
          deadline: new Date(
            deadline.getFullYear(),
            deadline.getMonth(),
            deadline.getDate()
          ).toISOString().split("T")[0],
          description: description || null,
          is_completed: amount >= parseFloat(targetAmount),
        }),
      });
      if (!response.ok) throw new Error("Failed to update savings goal");
      Alert.alert("Success", "Savings goal updated", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      Alert.alert("Error", error.message || "Failed to save");
    } finally {
      setIsLoading(false);
    }
  };

  const showPicker = showDatePicker && DateTimePicker;

  if (isFetching) {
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
        <Text style={styles.headerTitle}>Edit Savings Goal</Text>
        <TouchableOpacity
          style={[styles.saveButtonContainer, isLoading && styles.saveButtonDisabled]}
          onPress={handleSave}
          disabled={isLoading}
        >
          {isLoading ? (
            <ActivityIndicator size="small" color={COLORS.primary} />
          ) : (
            <>
              <Ionicons name="checkmark" size={20} color={COLORS.primary} />
              <Text style={styles.saveButton}>Save</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false}>
        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Savings Details</Text>
            <Text style={styles.sectionSub}>Title, target, and deadline</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Title</Text>
            <TextInput
              style={styles.input}
              placeholder="Goal name"
              placeholderTextColor={COLORS.textLight}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Target Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
              value={targetAmount}
              onChangeText={setTargetAmount}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Current Amount</Text>
            <TextInput
              style={styles.input}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
              value={currentAmount}
              onChangeText={setCurrentAmount}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Deadline</Text>
            <TouchableOpacity style={styles.quickPill} onPress={() => setShowDatePicker(true)}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
              <Text style={styles.quickPillText}>{deadline.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>

          {showPicker && (
            <DateTimePicker
              value={deadline}
              mode="date"
              display={Platform.OS === 'ios' ? 'spinner' : 'default'}
              onChange={(event, selectedDate) => {
                setShowDatePicker(Platform.OS === 'ios');
                if (selectedDate) {
                  setDeadline(selectedDate);
                }
              }}
            />
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Description</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="e.g., Save for vacation"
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
