import { useState, useCallback } from "react";
import { useUser } from "@clerk/clerk-expo";
import { useRouter, useFocusEffect } from "expo-router";
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createStyles } from "@/assets/styles/home.styles";
import { API_URL, authenticatedFetch } from "@/constants/api";
import PageLoader from "@/components/PageLoader";

export default function DebtsScreen() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createStyles(COLORS);
  const [debts, setDebts] = useState([]);
  const [summary, setSummary] = useState(null);
  const [filterType, setFilterType] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadData = useCallback(async () => {
    if (!user?.id) return;
    try {
      const queryParams = filterType !== 'all' ? `?type=${filterType}&is_settled=false` : '?is_settled=false';
      const [debtsRes, summaryRes] = await Promise.all([
        authenticatedFetch(`${API_URL}/debts/${user.id}${queryParams}`),
        authenticatedFetch(`${API_URL}/debts/summary/${user.id}`),
      ]);

      if (!debtsRes.ok || !summaryRes.ok) {
        throw new Error("Failed to load debts");
      }

      const debtsData = await debtsRes.json();
      const summaryData = await summaryRes.json();

      setDebts(debtsData);
      setSummary(summaryData);
    } catch (error) {
      console.error("Error loading debts:", error);
      Alert.alert("Error", "Failed to load debts");
    } finally {
      setIsLoading(false);
      setRefreshing(false);
    }
  }, [filterType, user?.id]);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        loadData();
      }
    }, [user?.id, loadData])
  );

  const onRefresh = () => {
    setRefreshing(true);
    loadData();
  };

  const DEBT_FILTERS = ['all', 'owed_to_me', 'i_owe'];

  const handleSettle = async (id) => {
    Alert.alert(
      "Settle Debt",
      "Mark this debt as settled?",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Settle",
          onPress: async () => {
            try {
              const response = await authenticatedFetch(`${API_URL}/debts/${id}/settle`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
              });

              if (!response.ok) {
                throw new Error("Failed to settle");
              }

              loadData();
            } catch (_error) {
              Alert.alert("Error", "Failed to settle debt");
            }
          },
        },
      ]
    );
  };

  const renderDebtItem = ({ item }) => {
    const isOwedToMe = item.type === 'owed_to_me';
    const dueDate = item.due_date ? new Date(item.due_date) : null;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const isOverdue = dueDate && dueDate < today;

    return (
      <TouchableOpacity
        style={[
          styles.transactionCard,
          { borderLeftWidth: 4, borderLeftColor: isOwedToMe ? COLORS.income : COLORS.expense }
        ]}
        onPress={() => handleSettle(item.id)}
      >
        <View style={{ flex: 1 }}>
          <View style={styles.transactionHeader}>
            <Text style={styles.transactionTitle}>{item.person_name}</Text>
            <Text style={[styles.transactionAmount, { color: isOwedToMe ? COLORS.income : COLORS.expense }]}>
              ₹{parseFloat(item.amount).toFixed(2)}
            </Text>
          </View>
          {item.description && (
            <Text style={styles.transactionCategory}>{item.description}</Text>
          )}
          {item.due_date && (
            <Text style={[styles.transactionDate, isOverdue && { color: COLORS.expense }]}>
              Due: {new Date(item.due_date).toLocaleDateString()}
              {isOverdue && ' (Overdue)'}
            </Text>
          )}
        </View>
        <Ionicons
          name={isOwedToMe ? "arrow-down-circle" : "arrow-up-circle"}
          size={24}
          color={isOwedToMe ? COLORS.income : COLORS.expense}
        />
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
        <Text style={styles.headerTitle}>Debts</Text>
        <TouchableOpacity onPress={() => router.push("/create-debt")}>
          <Ionicons name="add-circle" size={28} color={COLORS.primary} />
        </TouchableOpacity>
      </View>

      {summary && (
        <View style={styles.summaryContainer}>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>Owed to Me</Text>
            <Text style={[styles.summaryAmount, { color: COLORS.income }]}>
              ₹{parseFloat(summary.total_owed_to_me || 0).toFixed(2)}
            </Text>
          </View>
          <View style={styles.summaryCard}>
            <Text style={styles.summaryLabel}>I Owe</Text>
            <Text style={[styles.summaryAmount, { color: COLORS.expense }]}>
              ₹{parseFloat(summary.total_i_owe || 0).toFixed(2)}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.filterContainer}>
        {DEBT_FILTERS.map((filter) => (
          <TouchableOpacity
            key={filter}
            style={[styles.filterButton, filterType === filter && styles.filterButtonActive]}
            onPress={() => setFilterType(filter)}
          >
            <Text style={[styles.filterText, filterType === filter && styles.filterTextActive]}>
              {filter === 'all' ? 'All' : filter === 'owed_to_me' ? 'Owed to Me' : 'I Owe'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={debts}
        renderItem={renderDebtItem}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="card-outline" size={64} color={COLORS.textSecondary} />
            <Text style={styles.emptyText}>No debts tracked</Text>
            <Text style={styles.emptySubtext}>
              Tap + to add a debt record
            </Text>
          </View>
        }
      />
    </View>
  );
}
