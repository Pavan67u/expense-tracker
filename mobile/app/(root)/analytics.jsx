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
import { API_URL, authenticatedFetch } from "@/constants/api";
import PageLoader from "@/components/PageLoader";
import { PieChart, BarChart } from "@/components/Charts";

const CATEGORY_COLORS = [
  '#2E7D32', '#1565C0', '#E65100', '#6A1B9A',
  '#C62828', '#00838F', '#F9A825', '#4E342E',
  '#37474F', '#AD1457',
];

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

      const response = await authenticatedFetch(`${API_URL}/transactions/analytics/${user.id}?period=${period}`);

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

  // Prepare data for pie chart
  const pieData = expensesByCategory.map((item, index) => ({
    label: item.category,
    value: parseFloat(item.total || 0),
    color: CATEGORY_COLORS[index % CATEGORY_COLORS.length],
  }));

  // Prepare data for bar chart
  const barData = monthlyTrend.map((item) => ({
    label: item.month,
    income: parseFloat(item.income || 0),
    expenses: parseFloat(item.expenses || 0),
  }));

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

      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 16, paddingBottom: 40 }}>
        {/* Cashflow Summary Cards */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Cashflow</Text>
          <View style={styles.summaryContainer}>
            <View style={[styles.summaryCard, { alignItems: 'center' }]}>
              <View style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: `${COLORS.income}15`, justifyContent: 'center', alignItems: 'center', marginBottom: 8,
              }}>
                <Ionicons name="arrow-down-circle" size={22} color={COLORS.income} />
              </View>
              <Text style={styles.summaryLabel}>Income</Text>
              <Text style={[styles.summaryAmount, { color: COLORS.income, fontSize: 18, fontWeight: '700' }]}>
                ₹{totalIncome.toFixed(0)}
              </Text>
            </View>
            <View style={[styles.summaryCard, { alignItems: 'center' }]}>
              <View style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: `${COLORS.expense}15`, justifyContent: 'center', alignItems: 'center', marginBottom: 8,
              }}>
                <Ionicons name="arrow-up-circle" size={22} color={COLORS.expense} />
              </View>
              <Text style={styles.summaryLabel}>Expenses</Text>
              <Text style={[styles.summaryAmount, { color: COLORS.expense, fontSize: 18, fontWeight: '700' }]}>
                ₹{totalExpenses.toFixed(0)}
              </Text>
            </View>
            <View style={[styles.summaryCard, { alignItems: 'center' }]}>
              <View style={{
                width: 40, height: 40, borderRadius: 20,
                backgroundColor: `${net >= 0 ? COLORS.income : COLORS.expense}15`,
                justifyContent: 'center', alignItems: 'center', marginBottom: 8,
              }}>
                <Ionicons
                  name={net >= 0 ? "trending-up" : "trending-down"}
                  size={22}
                  color={net >= 0 ? COLORS.income : COLORS.expense}
                />
              </View>
              <Text style={styles.summaryLabel}>Net</Text>
              <Text style={[styles.summaryAmount, {
                color: net >= 0 ? COLORS.income : COLORS.expense, fontSize: 18, fontWeight: '700'
              }]}>
                {net >= 0 ? '+' : ''}₹{net.toFixed(0)}
              </Text>
            </View>
          </View>

          {/* Income vs Expense proportion bar */}
          {(totalIncome > 0 || totalExpenses > 0) && (
            <View style={{ marginTop: 16 }}>
              <View style={{
                flexDirection: 'row', height: 10, borderRadius: 5, overflow: 'hidden',
              }}>
                {totalIncome > 0 && (
                  <View style={{
                    width: `${(totalIncome / (totalIncome + totalExpenses)) * 100}%`,
                    backgroundColor: COLORS.income, borderTopLeftRadius: 5, borderBottomLeftRadius: 5,
                  }} />
                )}
                {totalExpenses > 0 && (
                  <View style={{
                    width: `${(totalExpenses / (totalIncome + totalExpenses)) * 100}%`,
                    backgroundColor: COLORS.expense, borderTopRightRadius: 5, borderBottomRightRadius: 5,
                  }} />
                )}
              </View>
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 }}>
                <Text style={{ fontSize: 11, color: COLORS.income, fontWeight: '600' }}>
                  {((totalIncome / (totalIncome + totalExpenses)) * 100).toFixed(0)}% Income
                </Text>
                <Text style={{ fontSize: 11, color: COLORS.expense, fontWeight: '600' }}>
                  {((totalExpenses / (totalIncome + totalExpenses)) * 100).toFixed(0)}% Expenses
                </Text>
              </View>
            </View>
          )}
        </View>

        {/* Category Breakdown - Pie Chart */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Spending by Category</Text>
          {pieData.length > 0 ? (
            <PieChart data={pieData} size={200} strokeWidth={45} COLORS={COLORS} />
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Ionicons name="pie-chart-outline" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.textSecondary, marginTop: 8 }}>No expenses this period</Text>
            </View>
          )}
        </View>

        {/* Category Progress Bars */}
        {expensesByCategory.length > 0 && (
          <View style={styles.analyticsCard}>
            <Text style={styles.analyticsTitle}>Category Details</Text>
            {expensesByCategory.map((item, index) => {
              const percentage = totalExpenses > 0 ? (parseFloat(item.total) / totalExpenses * 100) : 0;
              const color = CATEGORY_COLORS[index % CATEGORY_COLORS.length];
              return (
                <View key={index} style={styles.categoryBreakdownItem}>
                  <View style={{ flex: 1 }}>
                    <View style={styles.categoryBreakdownHeader}>
                      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                        <View style={{
                          width: 8, height: 8, borderRadius: 4,
                          backgroundColor: color, marginRight: 8,
                        }} />
                        <Text style={styles.categoryBreakdownName}>{item.category}</Text>
                      </View>
                      <Text style={styles.categoryBreakdownAmount}>
                        ₹{parseFloat(item.total).toFixed(2)}
                      </Text>
                    </View>
                    <View style={styles.progressBarContainer}>
                      <View
                        style={[
                          styles.progressBar,
                          { width: `${percentage}%`, backgroundColor: color }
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
        )}

        {/* Income vs Expenses Trend - Bar Chart */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>
            {period === 'week' ? 'Weekly Trend' : period === 'year' ? 'Yearly Trend' : 'Monthly Trend'}
          </Text>
          {barData.length > 0 ? (
            <BarChart data={barData} COLORS={COLORS} height={180} />
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Ionicons name="bar-chart-outline" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.textSecondary, marginTop: 8 }}>No trend data</Text>
            </View>
          )}
        </View>

        {/* Top Expenses */}
        <View style={styles.analyticsCard}>
          <Text style={styles.analyticsTitle}>Top 5 Expenses</Text>
          {topExpenses.length > 0 ? (
            topExpenses.map((item, index) => (
              <View key={index} style={styles.topExpenseItem}>
                <View style={[styles.topExpenseRank, {
                  backgroundColor: `${COLORS.expense}${index === 0 ? '30' : '15'}`,
                }]}>
                  <Text style={[styles.topExpenseRankText, {
                    color: COLORS.expense,
                    fontWeight: index === 0 ? '800' : '600',
                  }]}>{index + 1}</Text>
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
            ))
          ) : (
            <View style={{ alignItems: 'center', paddingVertical: 24 }}>
              <Ionicons name="trophy-outline" size={48} color={COLORS.textSecondary} />
              <Text style={{ color: COLORS.textSecondary, marginTop: 8 }}>No expenses yet</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}
