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
  Platform,
} from "react-native";
import { useMemo, useState, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
import { useNotifications } from "@/context/NotificationContext";
import { checkBudgetAlerts } from "@/services/budgetAlertService";
import { handleUserAction } from "@/services/dynamicNotificationService";

// Dynamic import to avoid lint errors if the module is missing during bundling
const DateTimePicker = Platform.OS === "ios"
  ? (() => {
    try {
      return require("@react-native-community/datetimepicker").default;
    } catch {
      return null;
    }
  })()
  : null;

const CATEGORIES = [
  { name: "Food & Drinks", icon: "fast-food" },
  { name: "Shopping", icon: "cart" },
  { name: "Transportation", icon: "car" },
  { name: "Entertainment", icon: "film" },
  { name: "Bills", icon: "receipt" },
  { name: "Income", icon: "cash" },
  { name: "Other", icon: "ellipsis-horizontal" },
];

const FREQUENCIES = ["daily", "weekly", "monthly", "yearly"];

export default function CreateTransaction() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createCreateStyles(COLORS);
  const { budgetAlertsEnabled } = useNotifications();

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
  const [isSuggesting, setIsSuggesting] = useState(false);
  const [suggestedTags, setSuggestedTags] = useState([]);
  const [suggestedSplits, setSuggestedSplits] = useState([]);
  const [userCurrency, setUserCurrency] = useState('INR');

  const isExpenseType = type === "expense";
  const nonIncomeCats = useMemo(() => CATEGORIES.filter((c) => c.name !== "Income"), []);
  const quickCategories = useMemo(() => nonIncomeCats.slice(0, 5), [nonIncomeCats]);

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
      const tagsArray = tags.trim() ? tags.split(",").map((t) => t.trim()) : [];
      const response = await authenticatedFetch(`${API_URL}/transactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          amount: Math.abs(parseFloat(amount)),
          category: type === "income" ? "Income" : category,
          type,
          notes: notes.trim() || null,
          tags: tagsArray.length > 0 ? tagsArray : null,
          transaction_date: new Date(
            transactionDate.getFullYear(),
            transactionDate.getMonth(),
            transactionDate.getDate()
          )
            .toISOString()
            .split("T")[0],
          is_recurring: isRecurring,
          recurring_frequency: isRecurring ? recurringFrequency : null,
        }),
      });

      if (!response.ok) {
        throw new Error("Failed to create transaction");
      }

      // Send dynamic account-aware notification
      await handleUserAction('transaction_created', {
        title: title.trim(),
        amount: parseFloat(amount),
        category: type === 'income' ? 'Income' : category,
        type,
      }, { currency: userCurrency });

      // Check budget alerts after successful transaction
      if (type === 'expense') {
        await checkBudgetAlerts(
          user?.id,
          category,
          parseFloat(amount),
          type,
          budgetAlertsEnabled
        );
      }

      Alert.alert("Success", "Transaction added successfully", [
        { text: "OK", onPress: () => router.back() },
      ]);
    } catch (error) {
      console.error("Error creating transaction:", error);
      Alert.alert("Error", "Failed to add transaction. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const showPicker = showDatePicker && DateTimePicker;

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

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Add Transaction</Text>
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
        <View style={styles.heroCard}>
          <View style={styles.typePills}>
            <TouchableOpacity
              style={[styles.typePill, type === "expense" && styles.typePillActive]}
              onPress={() => setType("expense")}
            >
              <Ionicons
                name="arrow-down-circle"
                size={18}
                color={type === "expense" ? COLORS.white : COLORS.expense}
                style={styles.typeIcon}
              />
              <Text style={[styles.typePillText, type === "expense" && styles.typePillTextActive]}>
                Expense
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.typePill, type === "income" && styles.typePillActive]}
              onPress={() => setType("income")}
            >
              <Ionicons
                name="arrow-up-circle"
                size={18}
                color={type === "income" ? COLORS.white : COLORS.income}
                style={styles.typeIcon}
              />
              <Text style={[styles.typePillText, type === "income" && styles.typePillTextActive]}>
                Income
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.heroLabel}>Amount</Text>
          <View style={styles.amountRow}>
            <Text style={styles.currencySymbolLarge}>₹</Text>
            <TextInput
              style={styles.amountInputLarge}
              placeholder="0.00"
              placeholderTextColor={COLORS.textLight}
              keyboardType="decimal-pad"
              value={amount}
              onChangeText={setAmount}
            />
          </View>

          <View style={styles.quickActions}>
            <TouchableOpacity style={styles.quickPill} onPress={() => setTransactionDate(new Date())}>
              <Ionicons name="today-outline" size={16} color={COLORS.primary} />
              <Text style={styles.quickPillText}>Today</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.quickPill, isRecurring && styles.quickPillActive]}
              onPress={() => setIsRecurring(!isRecurring)}
            >
              <Ionicons name="repeat" size={16} color={isRecurring ? COLORS.white : COLORS.primary} />
              <Text style={[styles.quickPillText, isRecurring && styles.quickPillTextActive]}>
                Recurring
              </Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.quickPill} onPress={() => setShowDatePicker(true)}>
              <Ionicons name="calendar-outline" size={16} color={COLORS.primary} />
              <Text style={styles.quickPillText}>{transactionDate.toLocaleDateString()}</Text>
            </TouchableOpacity>
          </View>
        </View>

        {showPicker && (
          <DateTimePicker
            value={transactionDate}
            mode="date"
            display={Platform.OS === "ios" ? "spinner" : "default"}
            onChange={(event, selectedDate) => {
              setShowDatePicker(Platform.OS === "ios");
              if (selectedDate) {
                setTransactionDate(selectedDate);
              }
            }}
          />
        )}

        <View style={styles.sectionCard}>
          <View style={styles.sectionHeader}>
            <Text style={styles.sectionTitle}>Details</Text>
            <Text style={styles.sectionSub}>Title, category, and notes</Text>
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Title</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., Grocery run, Freelance invoice"
              placeholderTextColor={COLORS.textLight}
              value={title}
              onChangeText={setTitle}
            />
          </View>

          {isExpenseType && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Category</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroller}>
                {quickCategories.map((cat) => (
                  <TouchableOpacity
                    key={cat.name}
                    style={[styles.chip, category === cat.name && styles.chipActive]}
                    onPress={() => setCategory(cat.name)}
                  >
                    <Ionicons
                      name={cat.icon}
                      size={16}
                      color={category === cat.name ? COLORS.white : COLORS.text}
                    />
                    <Text style={[styles.chipText, category === cat.name && styles.chipTextActive]}>
                      {cat.name}
                    </Text>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Notes</Text>
            <TextInput
              style={[styles.input, styles.textArea]}
              placeholder="Add context or reference"
              placeholderTextColor={COLORS.textLight}
              value={notes}
              onChangeText={setNotes}
              multiline
              numberOfLines={3}
            />
          </View>

          <View style={styles.inputContainer}>
            <Text style={styles.inputLabel}>Tags</Text>
            <TextInput
              style={styles.input}
              placeholder="e.g., work, personal, recurring"
              placeholderTextColor={COLORS.textLight}
              value={tags}
              onChangeText={setTags}
            />
            <View style={styles.quickActions}>
              <TouchableOpacity style={styles.quickPill} onPress={fetchSuggestions} disabled={isSuggesting}>
                {isSuggesting ? (
                  <ActivityIndicator size="small" color={COLORS.primary} />
                ) : (
                  <>
                    <Ionicons name="sparkles-outline" size={16} color={COLORS.primary} />
                    <Text style={styles.quickPillText}>Get Suggestions</Text>
                  </>
                )}
              </TouchableOpacity>
              {!!suggestedTags.length && (
                <TouchableOpacity style={[styles.quickPill, styles.quickPillActive]} onPress={applySuggestedTags}>
                  <Ionicons name="pricetag" size={16} color={COLORS.white} />
                  <Text style={[styles.quickPillText, styles.quickPillTextActive]}>Apply Tags</Text>
                </TouchableOpacity>
              )}
            </View>
            {!!suggestedTags.length && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.sectionSub}>Suggested Tags:</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroller}>
                  {suggestedTags.map((t) => (
                    <View key={t} style={styles.chip}>
                      <Ionicons name="pricetag-outline" size={16} color={COLORS.text} />
                      <Text style={styles.chipText}>{t}</Text>
                    </View>
                  ))}
                </ScrollView>
              </View>
            )}
            {!!suggestedSplits.length && (
              <View style={{ marginTop: 8 }}>
                <Text style={styles.sectionSub}>Suggested Splits:</Text>
                {suggestedSplits.map((s, idx) => (
                  <View key={idx} style={{ flexDirection: 'row', alignItems: 'center', marginTop: 6 }}>
                    <Ionicons name="pie-chart-outline" size={16} color={COLORS.primary} />
                    <Text style={{ marginLeft: 8, color: COLORS.text }}>
                      ₹{s.amount} → {s.category || 'Uncategorized'} {s.note ? `(${s.note})` : ''}
                    </Text>
                  </View>
                ))}
                <Text style={[styles.sectionSub, { marginTop: 4 }]}>Splits are suggestions only; applying in save is upcoming.</Text>
              </View>
            )}
          </View>

          {isRecurring && (
            <View style={styles.inputContainer}>
              <Text style={styles.inputLabel}>Frequency</Text>
              <View style={styles.frequencyRow}>
                {FREQUENCIES.map((freq) => (
                  <TouchableOpacity
                    key={freq}
                    style={[styles.frequencyChip, recurringFrequency === freq && styles.frequencyChipActive]}
                    onPress={() => setRecurringFrequency(freq)}
                  >
                    <Text style={[styles.frequencyChipText, recurringFrequency === freq && styles.frequencyChipTextActive]}>
                      {freq.charAt(0).toUpperCase() + freq.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
