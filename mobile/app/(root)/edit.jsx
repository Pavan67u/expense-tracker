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
import { useState, useEffect, useCallback } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
// Use dynamic import to avoid lint error if module isn't installed
const DateTimePicker = Platform.OS === 'ios' ? (() => { try { return require('@react-native-community/datetimepicker').default; } catch { return null; } })() : null;

const CATEGORIES = [
  { name: "Food & Drinks", icon: "fast-food" },
  { name: "Shopping", icon: "cart" },
  { name: "Transportation", icon: "car" },
  { name: "Entertainment", icon: "film" },
  { name: "Bills", icon: "receipt" },
  { name: "Income", icon: "cash" },
  { name: "Other", icon: "ellipsis-horizontal" },
];

export default function EditTransaction() {
  const { user } = useUser();
  const router = useRouter();
  const params = useLocalSearchParams();
  const transactionId = params.id;
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);

  const [title, setTitle] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState("Other");
  const [type, setType] = useState("expense");
  const [notes, setNotes] = useState("");
  const [tags, setTags] = useState("");
  const [transactionDate, setTransactionDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState("monthly");
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [suggestedSplits, setSuggestedSplits] = useState([]);

  // Precompute constants to avoid inline string literals in JSX
  const isExpenseType = type === 'expense';
  const nonIncomeCats = CATEGORIES.filter(cat => cat.name !== 'Income');
  const FREQUENCIES = ['daily', 'weekly', 'monthly', 'yearly'];

  const fetchTransaction = useCallback(async () => {
    if (!user?.id || !transactionId) {
      setIsFetching(false);
      return;
    }

    try {
      const response = await authenticatedFetch(`${API_URL}/transactions/${user?.id}/${transactionId}`);

      if (!response.ok) {
        throw new Error("Transaction not found");
      }

      const transaction = await response.json();

      const tagsValue = Array.isArray(transaction.tags)
        ? transaction.tags.join(", ")
        : typeof transaction.tags === "string"
          ? transaction.tags
          : "";

      setTitle(transaction.title);
      setAmount(transaction.amount.toString());
      setCategory(transaction.category);
      setType(transaction.type);
      setNotes(transaction.notes || "");
      setTags(tagsValue);
      setTransactionDate(new Date(transaction.transaction_date || transaction.created_at));
      setIsRecurring(transaction.is_recurring || false);
      setRecurringFrequency(transaction.recurring_frequency || "monthly");
    } catch (error) {
      console.error("Error fetching transaction:", error);
      Alert.alert("Error", "Failed to load transaction");
    } finally {
      setIsFetching(false);
    }
  }, [user?.id, transactionId]);

  useEffect(() => {
    if (transactionId && user?.id) {
      fetchTransaction();
    }
  }, [transactionId, user?.id, fetchTransaction]);

  const handleSave = async () => {
    if (!user?.id) {
      Alert.alert("Error", "User not available. Please sign in again.");
      return;
    }
    if (!transactionId) {
      Alert.alert("Error", "Transaction not found. Please go back and retry.");
      return;
    }
    if (!title.trim()) {
      Alert.alert("Error", "Please enter a title");
      return;
    }
    if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
      Alert.alert("Error", "Please enter a valid amount");
      return;
    }

    setIsLoading(true);

    try {
      const tagsArray = tags.trim() ? tags.split(',').map(t => t.trim()) : [];

      const response = await authenticatedFetch(`${API_URL}/transactions/${transactionId}`, {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          title: title.trim(),
          amount: Math.abs(parseFloat(amount)),
          category: type === "income" ? "Income" : category,
          type: type,
          notes: notes.trim() || null,
          tags: tagsArray.length > 0 ? tagsArray : null,
          transaction_date: transactionDate.toISOString().split('T')[0],
          is_recurring: isRecurring,
          recurring_frequency: isRecurring ? recurringFrequency : null,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to update transaction");
      }

      Alert.alert("Success", "Transaction updated successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error updating transaction:", error);
      Alert.alert("Error", "Failed to update transaction. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchSuggestions = async () => {
    if (!user?.id) {
      Alert.alert("Error", "Sign in to get suggestions.");
      return;
    }
    if (!title.trim() || !amount || isNaN(parseFloat(amount))) {
      Alert.alert("Info", "Enter title and valid amount first.");
      return;
    }
    try {
      setIsSuggesting(true);
      const res = await authenticatedFetch(`${API_URL}/rules/apply`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: title.trim(),
          amount: Math.abs(parseFloat(amount)),
          category: type === 'income' ? 'Income' : category,
          notes: notes.trim() || null,
        }),
      });
      if (!res.ok) throw new Error('Failed to fetch suggestions');
      const data = await res.json();
      setSuggestedTags(Array.isArray(data.tags) ? data.tags : []);
      setSuggestedSplits(Array.isArray(data.splits) ? data.splits : []);
    } catch (e) {
      console.error('Suggestion error:', e);
      Alert.alert('Error', 'Could not fetch suggestions.');
    } finally {
      setIsSuggesting(false);
    }
  };

  const applySuggestedTags = () => {
    if (!suggestedTags.length) return;
    const existing = tags.trim() ? tags.split(',').map(t => t.trim()).filter(Boolean) : [];
    const merged = Array.from(new Set([...existing, ...suggestedTags]));
    setTags(merged.join(', '));
    Alert.alert('Applied', 'Suggested tags added.');
  };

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
        <Text style={styles.headerTitle}>Edit Transaction</Text>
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

      <ScrollView style={styles.form} showsVerticalScrollIndicator={false}>
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, type === "expense" && styles.typeButtonActive]}
            onPress={() => setType("expense")}
          >
            <Ionicons
              name="arrow-up"
              size={20}
              color={type === "expense" ? COLORS.white : COLORS.expense}
            />
            <Text style={[styles.typeButtonText, type === "expense" && styles.typeButtonTextActive]}>
              Expense
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, type === "income" && styles.typeButtonActiveIncome]}
            onPress={() => setType("income")}
          >
            <Ionicons
              name="arrow-down"
              size={20}
              color={type === "income" ? COLORS.white : COLORS.income}
            />
            <Text style={[styles.typeButtonText, type === "income" && styles.typeButtonTextActive]}>
              Income
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Title</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., Grocery shopping"
            placeholderTextColor={COLORS.textSecondary}
            value={title}
            onChangeText={setTitle}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Amount</Text>
          <TextInput
            style={styles.input}
            placeholder="0.00"
            placeholderTextColor={COLORS.textSecondary}
            value={amount}
            onChangeText={setAmount}
            keyboardType="decimal-pad"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <Ionicons name="calendar-outline" size={20} color={COLORS.primary} />
            <Text style={styles.dateText}>
              {transactionDate.toLocaleDateString()}
            </Text>
          </TouchableOpacity>
        </View>

        {showDatePicker && (
          <DateTimePicker
            value={transactionDate}
            mode="date"
            display={Platform.OS === 'ios' ? 'spinner' : 'default'}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === 'ios');
              if (selectedDate) {
                setTransactionDate(selectedDate);
              }
            }}
          />
        )}

        {isExpenseType && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Category</Text>
            <View style={styles.categoriesGrid}>
              {nonIncomeCats.map((cat) => (
                <TouchableOpacity
                  key={cat.name}
                  style={[
                    styles.categoryItem,
                    category === cat.name && styles.categoryItemActive,
                  ]}
                  onPress={() => setCategory(cat.name)}
                >
                  <Ionicons
                    name={cat.icon}
                    size={24}
                    color={category === cat.name ? COLORS.white : COLORS.primary}
                  />
                  <Text
                    style={[
                      styles.categoryText,
                      category === cat.name && styles.categoryTextActive,
                    ]}
                  >
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Notes (Optional)</Text>
          <TextInput
            style={[styles.input, styles.textArea]}
            placeholder="Add notes..."
            placeholderTextColor={COLORS.textSecondary}
            value={notes}
            onChangeText={setNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={styles.label}>Tags (Optional)</Text>
          <TextInput
            style={styles.input}
            placeholder="e.g., work, personal, urgent (comma separated)"
            placeholderTextColor={COLORS.textSecondary}
            value={tags}
            onChangeText={setTags}
          />
          <View style={styles.frequencyContainer}>
            <TouchableOpacity style={styles.frequencyButton} onPress={fetchSuggestions} disabled={isSuggesting}>
              {isSuggesting ? (
                <ActivityIndicator size="small" color={COLORS.primary} />
              ) : (
                <Text style={styles.frequencyButtonText}>Get Suggestions</Text>
              )}
            </TouchableOpacity>
            {!!suggestedTags.length && (
              <TouchableOpacity style={[styles.frequencyButton, styles.frequencyButtonActive]} onPress={applySuggestedTags}>
                <Text style={[styles.frequencyButtonText, styles.frequencyButtonTextActive]}>Apply Tags</Text>
              </TouchableOpacity>
            )}
          </View>
          {!!suggestedTags.length && (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.label}>Suggested Tags</Text>
              <View style={styles.categoriesGrid}>
                {suggestedTags.map((t) => (
                  <View key={t} style={styles.categoryItem}>
                    <Ionicons name="pricetag-outline" size={20} color={COLORS.primary} />
                    <Text style={styles.categoryText}>{t}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          {!!suggestedSplits.length && (
            <View style={{ marginTop: 8 }}>
              <Text style={styles.label}>Suggested Splits</Text>
              {suggestedSplits.map((s, idx) => (
                <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                  <Ionicons name="pie-chart-outline" size={16} color={COLORS.primary} />
                  <Text style={{ marginLeft: 8, color: COLORS.text }}>
                    ₹{s.amount} → {s.category || 'Uncategorized'} {s.note ? `(${s.note})` : ''}
                  </Text>
                </View>
              ))}
              <Text style={[styles.label, { marginTop: 4 }]}>Splits are suggestions only; applying in save is upcoming.</Text>
            </View>
          )}
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.checkboxContainer}>
            <TouchableOpacity
              style={styles.checkbox}
              onPress={() => setIsRecurring(!isRecurring)}
            >
              <Ionicons
                name={isRecurring ? "checkbox" : "square-outline"}
                size={24}
                color={COLORS.primary}
              />
              <Text style={styles.checkboxLabel}>Recurring Transaction</Text>
            </TouchableOpacity>
          </View>
        </View>

        {isRecurring && (
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Frequency</Text>
            <View style={styles.frequencyContainer}>
              {FREQUENCIES.map((freq) => (
                <TouchableOpacity
                  key={freq}
                  style={[
                    styles.frequencyButton,
                    recurringFrequency === freq && styles.frequencyButtonActive,
                  ]}
                  onPress={() => setRecurringFrequency(freq)}
                >
                  <Text
                    style={[
                      styles.frequencyButtonText,
                      recurringFrequency === freq && styles.frequencyButtonTextActive,
                    ]}
                  >
                    {freq.charAt(0).toUpperCase() + freq.slice(1)}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}
