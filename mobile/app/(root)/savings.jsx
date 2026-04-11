import { useState, useEffect, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { useRouter } from "expo-router";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Platform,
  StyleSheet,
} from "react-native";
// removed duplicate React import
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createStyles } from "@/assets/styles/home.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
import PageLoader from "@/components/PageLoader";

export default function SavingsScreen() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createStyles(COLORS);
  const localStyles = createLocalStyles(COLORS);
  const [goals, setGoals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    if (user?.id) {
      loadData();
    }
  }, [user?.id, loadData]);

  const loadDataFn = async () => {
    try {
      const response = await authenticatedFetch(`${API_URL}/savings/${user.id}`);

      if (!response.ok) {
        throw new Error("Failed to load savings goals");
      }

      const data = await response.json();
      setGoals(data);
    } catch (error) {
      console.error("Error loading savings goals:", error);
      Alert.alert("Error", "Failed to load savings goals");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  };

  const loadData = useCallback(loadDataFn, [user?.id]);

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const handleAddMoney = (goalId, currentAmount, targetAmount) => {
    if (Platform.OS === 'ios') {
      Alert.prompt(
        "Add Money",
        "Enter amount to add:",
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Add",
            onPress: async (value) => {
              const amount = parseFloat(value);
              if (isNaN(amount) || amount <= 0) {
                Alert.alert("Error", "Please enter a valid amount");
                return;
              }
              try {
                const response = await authenticatedFetch(`${API_URL}/savings/${goalId}/add`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ amount }),
                });

                if (!response.ok) {
                  throw new Error("Failed to add");
                }

                loadData();
              } catch (_error) {
                Alert.alert("Error", "Failed to add money");
              }
            },
          },
        ],
        "plain-text",
        "",
        "numeric"
      );
    } else {
      Alert.alert(
        "Add Money",
        `Current: ₹${parseFloat(currentAmount).toFixed(2)} / Target: ₹${parseFloat(targetAmount).toFixed(2)}`,
        [
          { text: "Cancel", style: "cancel" },
          {
            text: "Add ₹10",
            onPress: async () => {
              try {
                const response = await authenticatedFetch(`${API_URL}/savings/${goalId}/add`, {
                  method: "PATCH",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ amount: 10 }),
                });

                if (!response.ok) {
                  throw new Error("Failed to add");
                }

                loadData();
              } catch (_error) {
                Alert.alert("Error", "Failed to update goal");
              }
            },
          },
        ]
      );
    }
  };

  const renderGoalItem = ({ item }) => {
    const progress = parseFloat(item.progress_percentage || 0);
    const isCompleted = item.is_completed;
    const remaining = parseFloat(item.target_amount) - parseFloat(item.current_amount);

    return (
      <TouchableOpacity
        style={[
          styles.transactionCard,
          localStyles.goalCard,
          { borderLeftWidth: 4, borderLeftColor: isCompleted ? COLORS.income : COLORS.primary }
        ]}
        onPress={() => router.push(`/edit-savings?id=${item.id}`)}
      >
        <View style={{ flex: 1, gap: 6 }}>
          <View style={[styles.transactionHeader, { alignItems: "flex-start" }]}>
            <View style={{ flex: 1, gap: 4 }}>
              <Text style={[styles.transactionTitle, localStyles.title]} numberOfLines={1}>{item.title}</Text>
              {item.description ? (
                <Text style={[styles.transactionCategory, localStyles.description]} numberOfLines={2}>
                  {item.description}
                </Text>
              ) : null}
            </View>
            <View style={localStyles.badgeRow}>
              {isCompleted && (
                <Ionicons name="checkmark-circle" size={22} color={COLORS.income} />
              )}
              <TouchableOpacity
                style={localStyles.addButton}
                onPress={() => handleAddMoney(item.id, item.current_amount, item.target_amount)}
              >
                <Ionicons name="add" size={18} color={COLORS.primary} />
                <Text style={localStyles.addButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>

          <View style={{ marginTop: 4, gap: 6 }}>
            <View style={styles.progressBarContainer}>
              <View
                style={[
                  styles.progressBar,
                  {
                    width: `${Math.min(progress, 100)}%`,
                    backgroundColor: isCompleted ? COLORS.income : COLORS.primary
                  }
                ]}
              />
            </View>
            <View style={styles.budgetInfo}>
              <Text style={styles.budgetText}>
                ₹{parseFloat(item.current_amount).toFixed(2)} / ₹{parseFloat(item.target_amount).toFixed(2)}
              </Text>
              <Text style={styles.budgetPercentage}>
                {progress.toFixed(0)}%
              </Text>
            </View>
            {!isCompleted && remaining > 0 && (
              <Text style={[styles.transactionDate, { marginTop: 2 }]}>
                ₹{remaining.toFixed(2)} remaining
              </Text>
            )}
          </View>
          {item.deadline && (
            <Text style={styles.transactionDate}>
              Deadline: {new Date(item.deadline).toLocaleDateString()}
            </Text>
          )}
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
        <Text style={styles.headerTitle}>Savings Goals</Text>
        <TouchableOpacity onPress={() => router.push("/create-savings")}>
          <Ionicons name="add-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      <FlatList
        data={goals}
        renderItem={renderGoalItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="trending-up-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No savings goals</Text>
            <Text style={styles.emptySubtext}>
              Tap + to create your first savings goal
            </Text>
          </View>
        }
      />
    </View>
  );
}

const createLocalStyles = (COLORS) => StyleSheet.create({
  goalCard: {
    paddingVertical: 16,
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 16,
    fontWeight: "700",
  },
  description: {
    fontSize: 13,
  },
  badgeRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginLeft: 8,
  },
  addButton: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 12,
    backgroundColor: COLORS.background,
    borderWidth: 1,
    borderColor: COLORS.border,
  },
  addButtonText: {
    marginLeft: 6,
    fontWeight: "700",
    color: COLORS.primary,
    fontSize: 13,
  },
});
