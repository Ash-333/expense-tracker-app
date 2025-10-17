import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Share,
  Alert,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '../../contexts/SettingsContext';
import { useTransactions } from '../../contexts/TransactionsContext';
import { spacing, borderRadius, typography } from '../../utils/theme';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { format, subDays, startOfMonth, endOfMonth, eachMonthOfInterval, subMonths } from 'date-fns';

export default function AnalyticsScreen() {
  const { colors, currency } = useSettings();
  const { transactions, categories } = useTransactions();

  const [dateRange, setDateRange] = useState<'week' | 'month' | 'all'>('month');
  const [selectedType, setSelectedType] = useState<'expense' | 'income'>('expense');

  // Filter transactions by date range
  const filteredTransactions = useMemo(() => {
    const now = new Date();
    let startDate: Date;

    switch (dateRange) {
      case 'week':
        startDate = subDays(now, 7);
        break;
      case 'month':
        startDate = subDays(now, 30);
        break;
      default:
        startDate = new Date(0);
    }

    return transactions.filter(
      (t) => t.type === selectedType && new Date(t.date) >= startDate
    );
  }, [transactions, dateRange, selectedType]);

  // Category distribution
  const categoryData = useMemo(() => {
    const categoryMap = new Map<string, number>();

    filteredTransactions.forEach((t) => {
      const current = categoryMap.get(t.category) || 0;
      categoryMap.set(t.category, current + t.amount);
    });

    return Array.from(categoryMap.entries())
      .map(([category, value]) => {
        const cat = categories.find((c) => c.name === category);
        return {
          value,
          text: category,
          color: cat?.color || colors.primary,
        };
      })
      .sort((a, b) => b.value - a.value);
  }, [filteredTransactions, categories, colors]);

  // Monthly trend (last 6 months)
  const monthlyTrend = useMemo(() => {
    const now = new Date();
    const sixMonthsAgo = subMonths(now, 5);
    const months = eachMonthOfInterval({ start: sixMonthsAgo, end: now });

    return months.map((month) => {
      const monthStart = startOfMonth(month);
      const monthEnd = endOfMonth(month);
      const monthStr = format(month, 'yyyy-MM');

      const monthTotal = transactions
        .filter((t) => {
          const tDate = new Date(t.date);
          return (
            t.type === selectedType &&
            tDate >= monthStart &&
            tDate <= monthEnd
          );
        })
        .reduce((sum, t) => sum + t.amount, 0);

      return {
        value: monthTotal,
        label: format(month, 'MMM'),
        frontColor: selectedType === 'income' ? colors.income : colors.expense,
      };
    });
  }, [transactions, selectedType, colors]);

  // Export data
  const exportData = async (format: 'csv' | 'json') => {
    if (filteredTransactions.length === 0) {
      Alert.alert('No Data', 'There are no transactions to export.');
      return;
    }

    try {
      let content = '';

      if (format === 'csv') {
        content = 'Date,Type,Category,Amount,Note\n';
        filteredTransactions.forEach((t) => {
          content += `${t.date},${t.type},${t.category},${t.amount},"${t.note}"\n`;
        });
      } else {
        content = JSON.stringify(filteredTransactions, null, 2);
      }

      await Share.share({
        message: content,
        title: `Expense Tracker Export - ${format.toUpperCase()}`,
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to export data');
    }
  };

  const totalAmount = filteredTransactions.reduce((sum, t) => sum + t.amount, 0);

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Type Selector */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              {
                backgroundColor: selectedType === 'expense' ? colors.expense : colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setSelectedType('expense')}
          >
            <Text
              style={[
                styles.typeText,
                { color: selectedType === 'expense' ? '#FFFFFF' : colors.text },
              ]}
            >
              Expenses
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              {
                backgroundColor: selectedType === 'income' ? colors.income : colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={() => setSelectedType('income')}
          >
            <Text
              style={[
                styles.typeText,
                { color: selectedType === 'income' ? '#FFFFFF' : colors.text },
              ]}
            >
              Income
            </Text>
          </TouchableOpacity>
        </View>

        {/* Date Range Filter */}
        <View style={styles.filterContainer}>
          {(['week', 'month', 'all'] as const).map((range) => (
            <TouchableOpacity
              key={range}
              style={[
                styles.filterButton,
                {
                  backgroundColor: dateRange === range ? colors.primary : colors.card,
                  borderColor: colors.border,
                },
              ]}
              onPress={() => setDateRange(range)}
            >
              <Text
                style={[
                  styles.filterText,
                  { color: dateRange === range ? '#FFFFFF' : colors.text },
                ]}
              >
                {range === 'week' ? 'Last 7 Days' : range === 'month' ? 'Last 30 Days' : 'All Time'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Total Summary */}
        <View style={[styles.summaryCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.summaryLabel, { color: colors.textSecondary }]}>Total {selectedType}</Text>
          <Text
            style={[
              styles.summaryAmount,
              { color: selectedType === 'income' ? colors.income : colors.expense },
            ]}
          >
            {currency.symbol}{totalAmount.toFixed(2)}
          </Text>
          <Text style={[styles.summarySubtext, { color: colors.textSecondary }]}>  
            {filteredTransactions.length} transactions
          </Text>
        </View>

        {/* Category Distribution */}
        {categoryData.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>By Category</Text>
            <View style={styles.pieChartContainer}>
              <PieChart
                data={categoryData}
                donut
                radius={90}
                innerRadius={60}
                innerCircleColor={colors.card}
                centerLabelComponent={() => (
                  <View style={styles.centerLabel}>
                    <Text style={[styles.centerLabelText, { color: colors.text }]}>
                      {categoryData.length}
                    </Text>
                    <Text style={[styles.centerLabelSubtext, { color: colors.textSecondary }]}>
                      categories
                    </Text>
                  </View>
                )}
              />
            </View>
            <View style={styles.legendContainer}>
              {categoryData.map((item, index) => (
                <View key={index} style={styles.legendItem}>
                  <View style={[styles.legendDot, { backgroundColor: item.color }]} />
                  <Text style={[styles.legendText, { color: colors.text }]} numberOfLines={1}>
                    {item.text}
                  </Text>
                  <Text style={[styles.legendValue, { color: colors.textSecondary }]}>
                    {currency.symbol}{item.value.toFixed(0)}
                  </Text>
                  <Text style={[styles.legendPercent, { color: colors.textSecondary }]}>
                    ({((item.value / totalAmount) * 100).toFixed(0)}%)
                  </Text>
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Monthly Trend */}
        {monthlyTrend.some((d) => d.value > 0) && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>6-Month Trend</Text>
            <View style={styles.barChartContainer}>
              <BarChart
                data={monthlyTrend}
                barWidth={35}
                spacing={18}
                roundedTop
                roundedBottom
                hideRules
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={{ color: colors.textSecondary }}
                noOfSections={4}
                maxValue={Math.max(...monthlyTrend.map((d) => d.value)) * 1.2}
              />
            </View>
          </View>
        )}

        {/* Export Buttons */}
        <View style={styles.exportSection}>
          <Text style={[styles.sectionTitle, { color: colors.text }]}>Export Data</Text>
          <View style={styles.exportButtons}>
            <TouchableOpacity
              style={[styles.exportButton, { backgroundColor: colors.primary }]}
              onPress={() => exportData('csv')}
            >
              <MaterialCommunityIcons name="file-delimited" size={20} color="#FFFFFF" />
              <Text style={styles.exportButtonText}>Export CSV</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.exportButton, { backgroundColor: colors.primary }]}
              onPress={() => exportData('json')}
            >
              <MaterialCommunityIcons name="code-json" size={20} color="#FFFFFF" />
              <Text style={styles.exportButtonText}>Export JSON</Text>
            </TouchableOpacity>
          </View>
        </View>

        {categoryData.length === 0 && (
          <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
            <MaterialCommunityIcons
              name="chart-arc"
              size={48}
              color={colors.textSecondary}
            />
            <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
              No data to display
            </Text>
            <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
              Add some transactions to see analytics
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollView: {
    flex: 1,
  },
  scrollContent: {
    padding: spacing.md,
  },
  typeSelector: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  typeButton: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    borderWidth: 1,
  },
  typeText: {
    fontSize: typography.body,
    fontWeight: '600',
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: spacing.md,
    gap: spacing.sm,
  },
  filterButton: {
    flex: 1,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    borderWidth: 1,
  },
  filterText: {
    fontSize: typography.small,
    fontWeight: '600',
  },
  summaryCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  summaryLabel: {
    fontSize: typography.caption,
    marginBottom: spacing.xs,
  },
  summaryAmount: {
    fontSize: typography.h1 + 4,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  summarySubtext: {
    fontSize: typography.small,
  },
  chartCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  chartTitle: {
    fontSize: typography.h3,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  pieChartContainer: {
    alignItems: 'center',
    marginVertical: spacing.md,
  },
  centerLabel: {
    alignItems: 'center',
  },
  centerLabelText: {
    fontSize: typography.h2,
    fontWeight: '700',
  },
  centerLabelSubtext: {
    fontSize: typography.small,
  },
  legendContainer: {
    marginTop: spacing.md,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  legendDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    marginRight: spacing.sm,
  },
  legendText: {
    flex: 1,
    fontSize: typography.caption,
  },
  legendValue: {
    fontSize: typography.caption,
    fontWeight: '600',
    marginRight: spacing.xs,
  },
  legendPercent: {
    fontSize: typography.small,
  },
  barChartContainer: {
    marginVertical: spacing.md,
  },
  exportSection: {
    marginTop: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.h3,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  exportButtons: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  exportButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    gap: spacing.sm,
  },
  exportButtonText: {
    color: '#FFFFFF',
    fontSize: typography.caption,
    fontWeight: '600',
  },
  emptyState: {
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  emptyText: {
    fontSize: typography.body,
    fontWeight: '600',
    marginTop: spacing.md,
  },
  emptySubtext: {
    fontSize: typography.caption,
    marginTop: spacing.xs,
  },
});