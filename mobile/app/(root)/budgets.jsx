import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import { View, Text, FlatList, TouchableOpacity, RefreshControl, Alert } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { styles } from "@/assets/styles/home.styles";
import { COLORS } from "@/constants/colors";
import { API_URL } from "@/constants/api";
import PageLoader from "@/components/PageLoader";

export default function BudgetsScreen() {
  const { user } = useUser();
  const router = useRouter();
  const [budgetStatus, setBudgetStatus] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [period, setPeriod] = useState("monthly");

  const loadData = useCallback(async () => {
    try {
      setIsLoading(true);
      const statusRes = await fetch(`${API_URL}/budgets/status/${user.id}?period=${period}`);
      if (!statusRes.ok) {
        throw new Error("Failed to load budgets");
      }
      const statusData = await statusRes.json();
      setBudgetStatus(statusData);
    } catch (error) {
      console.error("Error loading budgets:", error);
      Alert.alert("Error", "Failed to load budgets");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [user?.id, period]);

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id, loadData]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleDelete = (id) => {
    Alert.alert("Delete Budget", "Are you sure you want to delete this budget?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            const response = await fetch(`${API_URL}/budgets/${id}`, {
              method: "DELETE",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ user_id: user.id })
            });
            if (!response.ok) {
              throw new Error("Failed to delete");
            }
            loadData();
          } catch (_error) {
            Alert.alert("Error", "Failed to delete budget");
          }
        },
      },
    ]);
  };

  const renderBudgetItem = ({ item }) => {
    const percentageUsed = parseFloat(item.percentage_used || 0);
    const isOverBudget = percentageUsed > 100;
    const isWarning = percentageUsed > 80 && percentageUsed <= 100;
    const daysTotal = parseFloat(item.days_total || 1);
    const daysElapsed = parseFloat(item.days_elapsed || 0);
    const pacePercent = daysTotal > 0 ? (daysElapsed / daysTotal) * 100 : 100;
    const paceDelta = percentageUsed - pacePercent;
    const pacingLabel = isOverBudget
      ? "Over budget"
      : paceDelta > 5
      ? "Behind pace"
      : paceDelta < -5
      ? "Ahead of pace"
      : "On pace";

    return (
      <TouchableOpacity
        style={[
          styles.transactionCard,
          { borderLeftWidth: 4, borderLeftColor: isOverBudget ? COLORS.expense : isWarning ? "#FFA500" : COLORS.income }
        ]}
        onLongPress={() => handleDelete(item.id)}
      >
        <View style={{ flex: 1 }}>
          <Text style={styles.transactionTitle}>{item.category}</Text>
          <Text style={[styles.transactionDate, { marginTop: 2 }]}>
            {pacingLabel} · {daysElapsed}/{daysTotal} days
          </Text>
          <View style={{ marginTop: 8 }}>
            {/* Spend vs budget bar */}
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${Math.min(percentageUsed, 100)}%`,
                    backgroundColor: isOverBudget ? COLORS.expense : isWarning ? "#FFA500" : COLORS.income,
                  },
                ]}
              />
            </View>
            <View style={styles.budgetInfo}>
              <Text style={styles.budgetText}>
                ₹{parseFloat(item.spent_amount || 0).toFixed(2)} / ₹{parseFloat(item.budget_amount || 0).toFixed(2)}
              </Text>
              <Text
                style={[
                  styles.budgetPercentage,
                  { color: isOverBudget ? COLORS.expense : COLORS.textSecondary },
                ]}
              >
                {percentageUsed.toFixed(0)}%
              </Text>
            </View>

            {/* Pace bar */}
            <View style={[styles.progressBarContainer, { marginTop: 6 }]}>
              <View
                style={[
                  styles.progressBar,
                  { width: `${Math.min(pacePercent, 100)}%`, backgroundColor: COLORS.border },
                ]}
              />
            </View>
            <Text style={[styles.transactionDate, { marginTop: 2 }]}>Pace: {pacePercent.toFixed(0)}% of period elapsed</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return <PageLoader />;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Budgets</Text>
        <TouchableOpacity onPress={() => router.push("/create-budget")}>
          <Ionicons name="add-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {/* Period filter */}
      <View style={styles.filterContainer}>
        {["weekly", "monthly", "yearly"].map((p) => (
          <TouchableOpacity
            key={p}
            style={[styles.filterButton, period === p && styles.filterButtonActive]}
            onPress={() => setPeriod(p)}
          >
            <Text style={[styles.filterText, period === p && styles.filterTextActive]}>
              {p.charAt(0).toUpperCase() + p.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={budgetStatus}
        renderItem={renderBudgetItem}
        keyExtractor={(item) => item.id?.toString() || Math.random().toString()}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="wallet-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No budgets set</Text>
            <Text style={styles.emptySubtext}>Tap + to create your first budget</Text>
          </View>
        }
      />
    </View>
  );
}
