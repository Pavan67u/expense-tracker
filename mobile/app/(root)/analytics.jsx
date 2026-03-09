import { useUser } from "@clerk/clerk-expo";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Alert,
} from "react-native";
import { useState, useCallback, useRef, useEffect } from "react";
import { Ionicons } from "@expo/vector-icons";
import { useRouter, useFocusEffect } from "expo-router";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createStyles } from "@/assets/styles/home.styles";
import { API_URL } from "@/constants/api";
import PageLoader from "@/components/PageLoader";

export default function AnalyticsScreen() {
  const { user } = useUser();
  const router = useRouter();
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createStyles(COLORS);

  const [analytics, setAnalytics] = useState(null);
  const [period, setPeriod] = useState('month');
  const [isLoading, setIsLoading] = useState(true);

  const isFirstLoad = useRef(true);

  const loadData = useCallback(async () => {
    try {
      if (isFirstLoad.current) {
        setIsLoading(true);
      }

      const response = await fetch(`${API_URL}/transactions/analytics/${user.id}?period=${period}`);

      if (!response.ok) {
        throw new Error("Failed to load analytics");
      }

      const data = await response.json();
      setAnalytics(data);
    } catch (error) {
      console.error("Error loading analytics:", error);
      Alert.alert("Error", "Failed to load analytics");
    } finally {
      setIsLoading(false);
      isFirstLoad.current = false;
    }
  }, [user?.id, period]);

  useFocusEffect(
    useCallback(() => {
      if (user?.id) {
        loadData();
      }
    }, [loadData, user?.id])
  );

  // Reload analytics whenever the selected period (week/month/year) changes
  useEffect(() => {
    if (user?.id) {
      setIsLoading(true);
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, user?.id]);

  if (isLoading) {
    return <PageLoader />;
  }

  const categoryBreakdown = analytics?.categoryBreakdown || [];
  const expensesByCategory = categoryBreakdown.filter(item => item.type === 'expense');
  const PERIODS = ['week', 'month', 'year'];
  const monthlyTrend = analytics?.monthlyTrend || [];
  const topExpenses = analytics?.topExpenses || [];

  const totalExpenses = categoryBreakdown
    .filter(item => item.type === 'expense')
    .reduce((sum, item) => sum + parseFloat(item.total || 0), 0);

  const totalIncome = categoryBreakdown
    .filter(item => item.type === 'income')
    .reduce((sum, item) => sum + parseFloat(item.total || 0), 0);

  const net = totalIncome - totalExpenses;

  const maxTrendValue = monthlyTrend.length
    ? Math.max(
      ...monthlyTrend.map((item) =>
        Math.max(parseFloat(item.income || 0), parseFloat(item.expenses || 0))
      )
    )
    : 1;

  const renderTrendChart = () => {
    if (!monthlyTrend.length) {
      return <Text style={styles.emptySubtext}>No trend data for this period.</Text>;
    }

    return (
      <View style={styles.analyticsChartRow}>
        {monthlyTrend.map((item, index) => {
          const incomeVal = parseFloat(item.income || 0);
          const expenseVal = parseFloat(item.expenses || 0);
          const incomeHeight = Math.max(8, (incomeVal / maxTrendValue) * 120);
          const expenseHeight = Math.max(8, (expenseVal / maxTrendValue) * 120);

          return (
            <View key={index} style={styles.chartBarGroup}>
              <View style={styles.chartBars}>
                <View
                  style={[
                    styles.chartBar,
                    { height: expenseHeight, backgroundColor: COLORS.expense }
                  ]}
                />
                <View
                  style={[
                    styles.chartBar,
                    { height: incomeHeight, backgroundColor: COLORS.income }
                  ]}
                />
              </View>
              <Text style={styles.chartBarLabel} numberOfLines={1}>{item.month}</Text>
            </View>
          );
        })}
        <View style={styles.chartLegendRow}>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: COLORS.expense }]} />
            <Text style={styles.legendText}>Expense</Text>
          </View>
          <View style={styles.legendItem}>
            <View style={[styles.legendSwatch, { backgroundColor: COLORS.income }]} />
            <Text style={styles.legendText}>Income</Text>
          </View>
        </View>
      </View>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color={COLORS.text} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Analytics</Text>
        <View style={{ width: 24 }} />
      </View>

      <View style={styles.filterContainer}>
        {PERIODS.map((p) => (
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

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16 }}>
        {/* Cashflow snapshot */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Cashflow</Text>
          <View style={styles.summaryContainer}>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Income</Text>
              <Text style={[styles.summaryAmount, { color: COLORS.income }]}>₹{totalIncome.toFixed(0)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Expenses</Text>
              <Text style={[styles.summaryAmount, { color: COLORS.expense }]}>₹{totalExpenses.toFixed(0)}</Text>
            </View>
            <View style={styles.summaryCard}>
              <Text style={styles.summaryLabel}>Net</Text>
              <Text style={[styles.summaryAmount, { color: net >= 0 ? COLORS.income : COLORS.expense }]}>
                ₹{net.toFixed(0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Category Breakdown */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Spending by Category</Text>
          {expensesByCategory.map((item, index) => {
            const percentage = totalExpenses > 0 ? (parseFloat(item.total) / totalExpenses * 100) : 0;
            return (
              <View key={index} style={styles.categoryBreakdownItem}>
                <View style={{ flex: 1 }}>
                  <View style={styles.categoryBreakdownHeader}>
                    <Text style={styles.categoryBreakdownName}>{item.category}</Text>
                    <Text style={styles.categoryBreakdownAmount}>
                      ₹{parseFloat(item.total).toFixed(2)}
                    </Text>
                  </View>
                  <View style={styles.progressBarContainer}>
                    <View
                      style={[
                        styles.progressBar,
                        { width: `${percentage}%`, backgroundColor: COLORS.primary }
                      ]}
                    />
                  </View>
                  <Text style={styles.categoryBreakdownCount}>
                    {item.count} transactions ({percentage.toFixed(1)}%)
                  </Text>
                </View>
              </View>
            );
          })}
        </View>

        {/* Monthly Trend */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>
            {period === 'week' ? 'Weekly Trend' : period === 'year' ? 'Yearly Trend' : 'Monthly Trend'}
          </Text>
          {renderTrendChart()}
        </View>

        {/* Top Expenses */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Top 5 Expenses</Text>
          {topExpenses.map((item, index) => (
            <View key={index} style={styles.topExpenseItem}>
              <View style={styles.topExpenseRank}>
                <Text style={styles.topExpenseRankText}>{index + 1}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.topExpenseTitle}>{item.title}</Text>
                <Text style={styles.topExpenseCategory}>{item.category}</Text>
              </View>
              <View style={styles.topExpenseRight}>
                <Text style={[styles.topExpenseAmount, { color: COLORS.expense }]}>
                  ₹{parseFloat(item.amount).toFixed(2)}
                </Text>
                <Text style={styles.topExpenseDate}>
                  {new Date(item.transaction_date).toLocaleDateString()}
                </Text>
              </View>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}
