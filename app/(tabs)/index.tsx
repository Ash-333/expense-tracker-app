import React, { useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Dimensions,
} from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '../../contexts/SettingsContext';
import { useTransactions } from '../../contexts/TransactionsContext';
import { TransactionCard } from '../../components/TransactionCard';
import { FAB } from '../../components/FAB';
import { spacing, borderRadius, typography } from '../../utils/theme';
import { PieChart, BarChart } from 'react-native-gifted-charts';
import { startOfWeek, endOfWeek, eachDayOfInterval, format, parseISO } from 'date-fns';

export default function Dashboard() {
  const { colors, currency } = useSettings();
  const { transactions, categories, loading } = useTransactions();
  const router = useRouter();

  // Calculate balance
  const balance = useMemo(() => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    return { income, expense, total: income - expense };
  }, [transactions]);

  // Recent transactions (last 5)
  const recentTransactions = useMemo(() => {
    return transactions.slice(0, 5);
  }, [transactions]);

  // Category distribution for pie chart
  const categoryData = useMemo(() => {
    const expenseTransactions = transactions.filter((t) => t.type === 'expense');
    const categoryMap = new Map<string, number>();

    expenseTransactions.forEach((t) => {
      const current = categoryMap.get(t.category) || 0;
      categoryMap.set(t.category, current + t.amount);
    });

    const chartColors = ['#007AFF', '#34C759', '#FF9500', '#AF52DE', '#FF2D55', '#5AC8FA', '#FFCC00', '#FF3B30'];
    
    return Array.from(categoryMap.entries())
      .map(([category, value], index) => {
        const cat = categories.find((c) => c.name === category);
        return {
          value,
          text: category,
          color: cat?.color || chartColors[index % chartColors.length],
        };
      })
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [transactions, categories]);

  // Weekly trend for bar chart
  const weeklyData = useMemo(() => {
    const now = new Date();
    const weekStart = startOfWeek(now);
    const weekEnd = endOfWeek(now);
    const days = eachDayOfInterval({ start: weekStart, end: weekEnd });

    return days.map((day) => {
      const dayStr = format(day, 'yyyy-MM-dd');
      const dayExpenses = transactions
        .filter((t) => t.type === 'expense' && t.date.startsWith(dayStr))
        .reduce((sum, t) => sum + t.amount, 0);

      return {
        value: dayExpenses,
        label: format(day, 'EEE')[0],
        frontColor: colors.primary,
      };
    });
  }, [transactions, colors]);

  // Quick stats
  const stats = useMemo(() => {
    const expenseTransactions = transactions.filter((t) => t.type === 'expense');
    const totalExpense = expenseTransactions.reduce((sum, t) => sum + t.amount, 0);
    const avgDaily = expenseTransactions.length > 0 ? totalExpense / 7 : 0;

    const topCategory = categoryData.length > 0 ? categoryData[0].text : 'N/A';

    return { avgDaily, topCategory, transactionCount: transactions.length };
  }, [transactions, categoryData]);

  const getCategoryForTransaction = (transaction: any) => {
    return categories.find((c) => c.name === transaction.category);
  };

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Balance Card */}
        <View style={[styles.balanceCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.balanceLabel, { color: colors.textSecondary }]}>Total Balance</Text>
          <Text
            style={[
              styles.balanceAmount,
              { color: balance.total >= 0 ? colors.income : colors.expense },
            ]}
          >
            {currency.symbol}{Math.abs(balance.total).toFixed(2)}
          </Text>
          <View style={styles.balanceRow}>
            <View style={styles.balanceItem}>
              <MaterialCommunityIcons name="arrow-down" size={20} color={colors.income} />
              <View style={styles.balanceTextContainer}>
                <Text style={[styles.balanceSubLabel, { color: colors.textSecondary }]}>Income</Text>
                <Text style={[styles.balanceSubAmount, { color: colors.income }]}>
                  {currency.symbol}{balance.income.toFixed(2)}
                </Text>
              </View>
            </View>
            <View style={styles.balanceItem}>
              <MaterialCommunityIcons name="arrow-up" size={20} color={colors.expense} />
              <View style={styles.balanceTextContainer}>
                <Text style={[styles.balanceSubLabel, { color: colors.textSecondary }]}>Expense</Text>
                <Text style={[styles.balanceSubAmount, { color: colors.expense }]}>
                  {currency.symbol}{balance.expense.toFixed(2)}
                </Text>
              </View>
            </View>
          </View>
        </View>

        {/* Quick Stats */}
        <View style={styles.statsRow}>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="chart-line" size={24} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]}>
              {currency.symbol}{stats.avgDaily.toFixed(0)}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Avg Daily</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <MaterialCommunityIcons name="tag" size={24} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.text }]} numberOfLines={1}>
              {stats.topCategory}
            </Text>
            <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Top Category</Text>
          </View>
        </View>

        {/* Category Distribution */}
        {categoryData.length > 0 && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>Spending by Category</Text>
            <View style={styles.pieChartContainer}>
              <PieChart
                data={categoryData}
                donut
                radius={80}
                innerRadius={50}
                innerCircleColor={colors.card}
                centerLabelComponent={() => (
                  <View style={styles.centerLabel}>
                    <Text style={[styles.centerLabelText, { color: colors.text }]}>Total</Text>
                    <Text style={[styles.centerLabelValue, { color: colors.text }]}>
                      {currency.symbol}
                      {categoryData.reduce((sum, item) => sum + item.value, 0).toFixed(0)}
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
                </View>
              ))}
            </View>
          </View>
        )}

        {/* Weekly Trend */}
        {weeklyData.some((d) => d.value > 0) && (
          <View style={[styles.chartCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <Text style={[styles.chartTitle, { color: colors.text }]}>This Week's Spending</Text>
            <View style={styles.barChartContainer}>
              <BarChart
                data={weeklyData}
                barWidth={30}
                spacing={20}
                roundedTop
                roundedBottom
                hideRules
                xAxisThickness={0}
                yAxisThickness={0}
                yAxisTextStyle={{ color: colors.textSecondary }}
                noOfSections={3}
                maxValue={Math.max(...weeklyData.map((d) => d.value)) * 1.2}
              />
            </View>
          </View>
        )}

        {/* Recent Transactions */}
        <View style={styles.recentSection}>
          <View style={styles.recentHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Recent Transactions</Text>
            <TouchableOpacity onPress={() => router.push('/transactions')}>
              <Text style={[styles.seeAllText, { color: colors.primary }]}>See All</Text>
            </TouchableOpacity>
          </View>
          {recentTransactions.length > 0 ? (
            recentTransactions.map((transaction) => (
              <TransactionCard
                key={transaction.id}
                transaction={transaction}
                category={getCategoryForTransaction(transaction)}
                onPress={() => router.push(`/add-transaction?id=${transaction.id}`)}
              />
            ))
          ) : (
            <View style={[styles.emptyState, { backgroundColor: colors.card }]}>
              <MaterialCommunityIcons
                name="wallet-outline"
                size={48}
                color={colors.textSecondary}
              />
              <Text style={[styles.emptyText, { color: colors.textSecondary }]}>
                No transactions yet
              </Text>
              <Text style={[styles.emptySubtext, { color: colors.textSecondary }]}>
                Tap + to add your first transaction
              </Text>
            </View>
          )}
        </View>
      </ScrollView>

      <FAB onPress={() => router.push('/add-transaction')} />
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
    paddingBottom: 100,
  },
  balanceCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 8,
    elevation: 4,
  },
  balanceLabel: {
    fontSize: typography.caption,
    marginBottom: spacing.xs,
  },
  balanceAmount: {
    fontSize: typography.h1 + 4,
    fontWeight: '700',
    marginBottom: spacing.md,
  },
  balanceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  balanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  balanceTextContainer: {
    marginLeft: spacing.sm,
  },
  balanceSubLabel: {
    fontSize: typography.small,
  },
  balanceSubAmount: {
    fontSize: typography.body,
    fontWeight: '600',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.md,
  },
  statCard: {
    flex: 1,
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginHorizontal: spacing.xs,
    alignItems: 'center',
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statValue: {
    fontSize: typography.h3,
    fontWeight: '700',
    marginTop: spacing.sm,
  },
  statLabel: {
    fontSize: typography.small,
    marginTop: spacing.xs,
  },
  chartCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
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
    fontSize: typography.small,
  },
  centerLabelValue: {
    fontSize: typography.body,
    fontWeight: '700',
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
  },
  barChartContainer: {
    marginVertical: spacing.md,
  },
  recentSection: {
    marginTop: spacing.md,
  },
  recentHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  sectionTitle: {
    fontSize: typography.h3,
    fontWeight: '600',
  },
  seeAllText: {
    fontSize: typography.caption,
    fontWeight: '600',
  },
  emptyState: {
    padding: spacing.xl,
    borderRadius: borderRadius.lg,
    alignItems: 'center',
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
