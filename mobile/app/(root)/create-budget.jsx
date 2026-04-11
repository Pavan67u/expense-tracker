import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import {
    View,
    Text,
    TextInput,
    TouchableOpacity,
    Alert,
    ScrollView,
} from "react-native";
import { useState, useMemo, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
import { handleUserAction } from "@/services/dynamicNotificationService";

const CATEGORIES = [
    { name: "Food & Drinks", icon: "fast-food" },
    { name: "Shopping", icon: "cart" },
    { name: "Transportation", icon: "car" },
    { name: "Entertainment", icon: "film" },
    { name: "Bills", icon: "receipt" },
    { name: "Income", icon: "cash" },
    { name: "Other", icon: "ellipsis-horizontal" },
];

const PERIODS = [
    { label: "Monthly", value: "monthly" },
    { label: "Weekly", value: "weekly" },
    { label: "Yearly", value: "yearly" },
];

export default function CreateBudget() {
    const { user } = useUser();
    const router = useRouter();
    const { isDarkMode } = useTheme();
    const COLORS = getColors(isDarkMode);
    const styles = createCreateStyles(COLORS);

    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("Food & Drinks");
    const [period, setPeriod] = useState("monthly");
    const [isLoading, setIsLoading] = useState(false);
    const [userCurrency, setUserCurrency] = useState('INR');

    // Filter out Income from categories for budgets
    const budgetCategories = useMemo(() => CATEGORIES.filter(c => c.name !== 'Income'), []);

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
        if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
            Alert.alert("Error", "Please enter a valid amount");
            return;
        }

        setIsLoading(true);

        try {
            const response = await authenticatedFetch(`${API_URL}/budgets`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    category,
                    amount: parseFloat(amount),
                    period,
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to create budget");
            }

            // Send dynamic account-aware notification
            await handleUserAction('budget_created', {
              category,
              amount: parseFloat(amount),
              period,
            }, { currency: userCurrency });

            Alert.alert("Success", "Budget created successfully", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (error) {
            console.error("Error creating budget:", error);
            Alert.alert("Error", "Failed to create budget. It might already exist.");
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
                <Text style={styles.headerTitle}>Set Budget</Text>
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
                        <Text style={styles.inputLabel}>Budget Period</Text>
                        <View style={{ flexDirection: 'row', gap: 8, marginTop: 8 }}>
                            {PERIODS.map((p) => (
                                <TouchableOpacity
                                    key={p.value}
                                    style={[
                                        styles.typeButton,
                                        period === p.value && styles.typeButtonActive,
                                        { flex: 1 }
                                    ]}
                                    onPress={() => setPeriod(p.value)}
                                >
                                    <Text
                                        style={[
                                            styles.typeButtonText,
                                            period === p.value && styles.typeButtonTextActive,
                                        ]}
                                    >
                                        {p.label}
                                    </Text>
                                </TouchableOpacity>
                            ))}
                        </View>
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
                        <Text style={styles.inputLabel}>Category</Text>
                        <View style={styles.categoryGrid}>
                            {budgetCategories.map((cat) => (
                                <TouchableOpacity
                                    key={cat.name}
                                    style={[
                                        styles.categoryItem,
                                        category === cat.name && styles.categoryItemActive,
                                    ]}
                                    onPress={() => setCategory(cat.name)}
                                >
                                    <View
                                        style={[
                                            styles.iconCircle,
                                            category === cat.name && styles.iconCircleActive,
                                        ]}
                                    >
                                        <Ionicons
                                            name={cat.icon}
                                            size={24}
                                            color={category === cat.name ? COLORS.white : COLORS.primary}
                                        />
                                    </View>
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

                </View>
            </ScrollView>
        </View>
    );
}
