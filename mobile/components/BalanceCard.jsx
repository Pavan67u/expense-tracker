import { View, Text, Animated } from "react-native";
import { useEffect, useRef } from "react";
import { Ionicons } from "@expo/vector-icons";
import { getColors } from "@/constants/colors";
import { useTheme } from "@/context/ThemeContext";
import { createStyles } from "@/assets/styles/home.styles";

export const BalanceCard = ({ summary }) => {
  const { isDarkMode } = useTheme();
  const COLORS = getColors(isDarkMode);
  const styles = createStyles(COLORS);

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 600,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 600,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const income = parseFloat(summary.income || 0);
  const expenses = Math.abs(parseFloat(summary.expenses || 0));
  const balance = parseFloat(summary.balance || 0);
  const total = income + expenses;
  const incomePct = total > 0 ? (income / total) * 100 : 50;
  const isPositive = balance >= 0;

  return (
    <Animated.View style={[styles.balanceCard, {
      opacity: fadeAnim,
      transform: [{ translateY: slideAnim }],
    }]}>
      {/* Balance Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={styles.balanceTitle}>Total Balance</Text>
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          backgroundColor: isPositive ? `${COLORS.income}18` : `${COLORS.expense}18`,
          paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12,
        }}>
          <Ionicons
            name={isPositive ? "trending-up" : "trending-down"}
            size={14}
            color={isPositive ? COLORS.income : COLORS.expense}
          />
          <Text style={{
            color: isPositive ? COLORS.income : COLORS.expense,
            fontSize: 12, fontWeight: '700', marginLeft: 4,
          }}>
            {isPositive ? '+' : ''}{total > 0 ? ((balance / total) * 100).toFixed(0) : '0'}%
          </Text>
        </View>
      </View>

      {/* Balance Amount */}
      <Text style={[styles.balanceAmount, {
        color: isPositive ? COLORS.text : COLORS.expense,
      }]}>
        {isPositive ? '' : '-'}₹{Math.abs(balance).toFixed(2)}
      </Text>

      {/* Income / Expense proportion bar */}
      {total > 0 && (
        <View style={{ marginTop: 12, marginBottom: 16 }}>
          <View style={{
            flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden',
          }}>
            <View style={{
              width: `${incomePct}%`,
              backgroundColor: COLORS.income,
              borderTopLeftRadius: 3, borderBottomLeftRadius: 3,
            }} />
            <View style={{
              width: `${100 - incomePct}%`,
              backgroundColor: COLORS.expense,
              borderTopRightRadius: 3, borderBottomRightRadius: 3,
            }} />
          </View>
        </View>
      )}

      {/* Income / Expense Stats */}
      <View style={styles.balanceStats}>
        <View style={styles.balanceStatItem}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <View style={{
              width: 28, height: 28, borderRadius: 14,
              backgroundColor: `${COLORS.income}18`,
              justifyContent: 'center', alignItems: 'center', marginRight: 8,
            }}>
              <Ionicons name="arrow-down" size={14} color={COLORS.income} />
            </View>
            <Text style={styles.balanceStatLabel}>Income</Text>
          </View>
          <Text style={[styles.balanceStatAmount, { color: COLORS.income }]}>
            +₹{income.toFixed(2)}
          </Text>
        </View>

        <View style={[styles.balanceStatItem, styles.statDivider]} />

        <View style={styles.balanceStatItem}>
          <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 6 }}>
            <View style={{
              width: 28, height: 28, borderRadius: 14,
              backgroundColor: `${COLORS.expense}18`,
              justifyContent: 'center', alignItems: 'center', marginRight: 8,
            }}>
              <Ionicons name="arrow-up" size={14} color={COLORS.expense} />
            </View>
            <Text style={styles.balanceStatLabel}>Expenses</Text>
          </View>
          <Text style={[styles.balanceStatAmount, { color: COLORS.expense }]}>
            -₹{expenses.toFixed(2)}
          </Text>
        </View>
      </View>
    </Animated.View>
  );
};