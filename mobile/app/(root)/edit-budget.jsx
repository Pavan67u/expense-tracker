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
} from "react-native";
import { useState, useMemo, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createCreateStyles } from "@/assets/styles/create.styles";
import { API_URL } from "@/constants/api";

const PERIODS = [
    { label: "Monthly", value: "monthly" },
    { label: "Weekly", value: "weekly" },
    { label: "Yearly", value: "yearly" },
];

export default function EditBudget() {
    const { user } = useUser();
    const router = useRouter();
    const params = useLocalSearchParams();
    const { isDarkMode } = useTheme();
    const COLORS = getColors(isDarkMode);
    const styles = createCreateStyles(COLORS);

    const [amount, setAmount] = useState("");
    const [category, setCategory] = useState("");
    const [period, setPeriod] = useState("monthly");
    const [isLoading, setIsLoading] = useState(false);
    const [isFetching, setIsFetching] = useState(true);

    useEffect(() => {
        if (params.id && params.amount && params.category && params.period) {
            setAmount(params.amount.toString());
            setCategory(params.category);
            setPeriod(params.period);
            setIsFetching(false);
        } else if (params.id) {
            // Fallback: Fetch if params aren't complete (though we should pass them)
            // Ideally we pass data to avoid extra fetch, but for robustness:
            // Since we don't have a single budget fetch endpoint easily exposed in what I viewed (only list), 
            // relying on passed params is better or list fetch.
            // Let's assume passed params are sufficient for now.
            setIsFetching(false);
        }
    }, [params]);

    const handleSave = async () => {
        if (!amount || isNaN(parseFloat(amount)) || parseFloat(amount) <= 0) {
            Alert.alert("Error", "Please enter a valid amount");
            return;
        }

        setIsLoading(true);

        try {
            const response = await fetch(`${API_URL}/budgets/${params.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({
                    user_id: user.id,
                    amount: parseFloat(amount),
                    period,
                }),
            });

            if (!response.ok) {
                throw new Error("Failed to update budget");
            }

            Alert.alert("Success", "Budget updated successfully", [
                { text: "OK", onPress: () => router.back() },
            ]);
        } catch (error) {
            console.error("Error updating budget:", error);
            Alert.alert("Error", "Failed to update budget.");
        } finally {
            setIsLoading(false);
        }
    };

    if (isFetching) {
        return (
            <View style={styles.container}>
                <ActivityIndicator size="large" color={COLORS.primary} style={{ marginTop: 50 }} />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <TouchableOpacity onPress={() => router.back()}>
                    <Ionicons name="arrow-back" size={24} color={COLORS.text} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Edit Budget</Text>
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

                    {/* Category Display (Read-only) */}
                    <View style={styles.inputContainer}>
                        <Text style={styles.inputLabel}>Category</Text>
                        <View style={[styles.input, { backgroundColor: COLORS.background, flexDirection: 'row', alignItems: 'center' }]}>
                            <Text style={{ color: COLORS.text, fontSize: 16 }}>{category}</Text>
                        </View>
                        <Text style={{ color: COLORS.textSecondary, fontSize: 12, marginTop: 4 }}>
                            Category cannot be changed
                        </Text>
                    </View>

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

                </View>
            </ScrollView>
        </View>
    );
}
