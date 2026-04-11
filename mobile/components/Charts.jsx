import React from 'react';
import { View, Text, StyleSheet } from 'react-native';

/**
 * Pure React Native Pie Chart using rotated half-circle wedges
 * No external SVG lib needed.
 * @param {{ data: {label: string, value: number, color: string}[], size?: number, strokeWidth?: number, COLORS: object }} props
 */

const CATEGORY_COLORS = [
  '#2E7D32', '#1565C0', '#E65100', '#6A1B9A',
  '#C62828', '#00838F', '#F9A825', '#4E342E',
  '#37474F', '#AD1457',
];

export function PieChart({ data = [], size = 200, strokeWidth = 40, COLORS }) {
  const total = data.reduce((sum, d) => sum + d.value, 0);
  if (total === 0 || data.length === 0) {
    return (
      <View style={[styles.emptyContainer, { height: size }]}>
        <Text style={[styles.emptyText, { color: COLORS?.textSecondary || '#999' }]}>No data</Text>
      </View>
    );
  }

  // Build segments with rotation angles
  const segments = [];
  let currentAngle = 0;

  data.forEach((item, index) => {
    const angle = (item.value / total) * 360;
    const color = item.color || CATEGORY_COLORS[index % CATEGORY_COLORS.length];
    segments.push({
      ...item,
      color,
      startAngle: currentAngle,
      angle,
      percentage: ((item.value / total) * 100).toFixed(1),
    });
    currentAngle += angle;
  });

  const radius = size / 2;
  const innerRadius = radius - strokeWidth;

  return (
    <View style={styles.container}>
      {/* Donut chart */}
      <View style={[styles.chartContainer, { width: size, height: size }]}>
        {/* Segments */}
        {segments.map((seg, i) => (
          <DonutSegment
            key={i}
            size={size}
            radius={radius}
            startAngle={seg.startAngle}
            angle={seg.angle}
            color={seg.color}
          />
        ))}
        {/* Inner circle to create donut hole */}
        <View
          style={[
            styles.innerCircle,
            {
              width: innerRadius * 2,
              height: innerRadius * 2,
              borderRadius: innerRadius,
              backgroundColor: COLORS?.card || '#fff',
            },
          ]}
        />
        {/* Center text */}
        <View style={styles.centerText}>
          <Text style={[styles.totalLabel, { color: COLORS?.textSecondary || '#999' }]}>Total</Text>
          <Text style={[styles.totalValue, { color: COLORS?.text || '#333' }]}>
            ₹{total.toFixed(0)}
          </Text>
        </View>
      </View>

      {/* Legend */}
      <View style={styles.legend}>
        {segments.map((seg, i) => (
          <View key={i} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: seg.color }]} />
            <View style={styles.legendTextContainer}>
              <Text
                style={[styles.legendLabel, { color: COLORS?.text || '#333' }]}
                numberOfLines={1}
              >
                {seg.label}
              </Text>
              <Text style={[styles.legendValue, { color: COLORS?.textSecondary || '#999' }]}>
                ₹{seg.value.toFixed(0)} · {seg.percentage}%
              </Text>
            </View>
          </View>
        ))}
      </View>
    </View>
  );
}

/**
 * Individual donut segment using clipping with two half-circles
 */
function DonutSegment({ size, startAngle, angle, color }) {
  const radius = size / 2;

  if (angle <= 0) return null;

  // For angles > 180, we need two halves
  if (angle > 180) {
    return (
      <>
        <DonutSegment size={size} startAngle={startAngle} angle={180} color={color} />
        <DonutSegment size={size} startAngle={startAngle + 180} angle={angle - 180} color={color} />
      </>
    );
  }

  return (
    <View
      style={[
        styles.segmentContainer,
        {
          width: size,
          height: size,
          transform: [{ rotate: `${startAngle}deg` }],
        },
      ]}
    >
      <View
        style={[
          styles.segmentHalf,
          {
            width: size,
            height: size / 2,
            borderTopLeftRadius: radius,
            borderTopRightRadius: radius,
            backgroundColor: color,
          },
        ]}
      />
      <View
        style={[
          styles.segmentClip,
          {
            width: size,
            height: size / 2,
            transform: [{ rotate: `${angle}deg` }],
            backgroundColor: 'transparent',
          },
        ]}
      >
        <View
          style={{
            width: size,
            height: size / 2,
            borderBottomLeftRadius: radius,
            borderBottomRightRadius: radius,
            backgroundColor: color,
          }}
        />
      </View>
    </View>
  );
}

/**
 * Simple horizontal bar chart for income vs expenses trend
 * @param {{ data: {label: string, income: number, expenses: number}[], COLORS: object }} props
 */
export function BarChart({ data = [], COLORS, height = 180 }) {
  if (data.length === 0) {
    return (
      <View style={[styles.emptyContainer, { height }]}>
        <Text style={[styles.emptyText, { color: COLORS?.textSecondary || '#999' }]}>No data</Text>
      </View>
    );
  }

  const maxVal = Math.max(
    ...data.map((d) => Math.max(parseFloat(d.income || 0), parseFloat(d.expenses || 0))),
    1
  );

  return (
    <View>
      <View style={[styles.barChartContainer, { height }]}>
        {/* Y-axis grid lines */}
        {[0, 0.25, 0.5, 0.75, 1].map((pct, i) => (
          <View
            key={i}
            style={[
              styles.gridLine,
              {
                bottom: pct * height,
                borderColor: COLORS?.border || '#eee',
              },
            ]}
          />
        ))}

        {/* Bar groups */}
        <View style={styles.barGroupContainer}>
          {data.map((item, index) => {
            const incomeVal = parseFloat(item.income || 0);
            const expenseVal = parseFloat(item.expenses || 0);
            const incomeH = Math.max(4, (incomeVal / maxVal) * (height - 24));
            const expenseH = Math.max(4, (expenseVal / maxVal) * (height - 24));

            return (
              <View key={index} style={styles.barGroup}>
                {/* Value labels */}
                <View style={styles.barValueRow}>
                  {expenseVal > 0 && (
                    <Text style={[styles.barValueLabel, { color: COLORS?.expense }]}>
                      {expenseVal >= 1000 ? `${(expenseVal / 1000).toFixed(1)}k` : expenseVal.toFixed(0)}
                    </Text>
                  )}
                </View>

                {/* Bars */}
                <View style={styles.barsRow}>
                  <View
                    style={[
                      styles.bar,
                      {
                        height: expenseH,
                        backgroundColor: COLORS?.expense || '#E74C3C',
                        borderRadius: 4,
                        marginRight: 2,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.bar,
                      {
                        height: incomeH,
                        backgroundColor: COLORS?.income || '#2ECC71',
                        borderRadius: 4,
                        marginLeft: 2,
                      },
                    ]}
                  />
                </View>

                {/* Label */}
                <Text
                  style={[styles.barLabel, { color: COLORS?.textSecondary || '#999' }]}
                  numberOfLines={1}
                >
                  {item.label || item.month}
                </Text>
              </View>
            );
          })}
        </View>
      </View>

      {/* Legend */}
      <View style={styles.barLegend}>
        <View style={styles.barLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS?.expense || '#E74C3C' }]} />
          <Text style={[styles.barLegendText, { color: COLORS?.textSecondary || '#999' }]}>
            Expense
          </Text>
        </View>
        <View style={styles.barLegendItem}>
          <View style={[styles.legendDot, { backgroundColor: COLORS?.income || '#2ECC71' }]} />
          <Text style={[styles.barLegendText, { color: COLORS?.textSecondary || '#999' }]}>
            Income
          </Text>
        </View>
      </View>
    </View>
  );
}

/**
 * Mini sparkline-style bar chart for home screen
 * Shows small bars with no labels - just a visual snapshot
 */
export function MiniBarChart({ data = [], COLORS, height = 48, barWidth = 6 }) {
  if (data.length === 0) return null;

  const maxVal = Math.max(...data.map((d) => parseFloat(d.expenses || d.value || 0)), 1);

  return (
    <View style={[styles.miniChart, { height }]}>
      {data.map((item, index) => {
        const val = parseFloat(item.expenses || item.value || 0);
        const h = Math.max(2, (val / maxVal) * (height - 4));
        return (
          <View
            key={index}
            style={[
              styles.miniBar,
              {
                width: barWidth,
                height: h,
                backgroundColor: COLORS?.primary || '#2E7D32',
                opacity: 0.4 + (val / maxVal) * 0.6,
              },
            ]}
          />
        );
      })}
    </View>
  );
}

/**
 * Spending proportion bar (income vs expense ratio bar)
 */
export function ProportionBar({ income = 0, expenses = 0, COLORS, height = 8 }) {
  const total = income + expenses;
  if (total === 0) return null;

  const incomePct = (income / total) * 100;
  const expensePct = (expenses / total) * 100;

  return (
    <View style={[styles.proportionContainer, { height }]}>
      <View
        style={[
          styles.proportionSegment,
          {
            width: `${incomePct}%`,
            backgroundColor: COLORS?.income || '#2ECC71',
            borderTopLeftRadius: height / 2,
            borderBottomLeftRadius: height / 2,
            borderTopRightRadius: expensePct === 0 ? height / 2 : 0,
            borderBottomRightRadius: expensePct === 0 ? height / 2 : 0,
          },
        ]}
      />
      <View
        style={[
          styles.proportionSegment,
          {
            width: `${expensePct}%`,
            backgroundColor: COLORS?.expense || '#E74C3C',
            borderTopRightRadius: height / 2,
            borderBottomRightRadius: height / 2,
            borderTopLeftRadius: incomePct === 0 ? height / 2 : 0,
            borderBottomLeftRadius: incomePct === 0 ? height / 2 : 0,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  emptyContainer: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    fontStyle: 'italic',
  },

  // Donut chart
  chartContainer: {
    position: 'relative',
    justifyContent: 'center',
    alignItems: 'center',
    overflow: 'hidden',
  },
  segmentContainer: {
    position: 'absolute',
    top: 0,
    left: 0,
    overflow: 'hidden',
  },
  segmentHalf: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  segmentClip: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    transformOrigin: 'center top',
    overflow: 'hidden',
  },
  innerCircle: {
    position: 'absolute',
    zIndex: 10,
  },
  centerText: {
    position: 'absolute',
    zIndex: 11,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 12,
    fontWeight: '500',
  },
  totalValue: {
    fontSize: 18,
    fontWeight: '700',
    marginTop: 2,
  },

  // Legend
  legend: {
    marginTop: 20,
    width: '100%',
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 10,
    paddingHorizontal: 8,
  },
  legendDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  legendTextContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  legendLabel: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  legendValue: {
    fontSize: 13,
    fontWeight: '500',
    marginLeft: 8,
  },

  // Bar chart
  barChartContainer: {
    position: 'relative',
    marginTop: 8,
  },
  gridLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  barGroupContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'flex-end',
    height: '100%',
    paddingBottom: 24,
  },
  barGroup: {
    alignItems: 'center',
    flex: 1,
  },
  barValueRow: {
    marginBottom: 4,
    minHeight: 14,
  },
  barValueLabel: {
    fontSize: 9,
    fontWeight: '700',
  },
  barsRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  bar: {
    width: 14,
    minHeight: 4,
  },
  barLabel: {
    marginTop: 6,
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  barLegend: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 20,
    marginTop: 12,
  },
  barLegendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  barLegendText: {
    fontSize: 12,
    fontWeight: '500',
  },

  // Mini chart
  miniChart: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  miniBar: {
    borderRadius: 2,
  },

  // Proportion bar
  proportionContainer: {
    flexDirection: 'row',
    borderRadius: 4,
    overflow: 'hidden',
    width: '100%',
  },
  proportionSegment: {},
});
