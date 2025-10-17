import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Switch,
  Alert,
  Share,
  Modal,
} from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '../../contexts/SettingsContext';
import { useTransactions } from '../../contexts/TransactionsContext';
import { getDatabase, Currency } from '../../utils/database';
import { spacing, borderRadius, typography } from '../../utils/theme';

export default function SettingsScreen() {
  const { colors, theme, toggleTheme, currency, setCurrency, currencies } = useSettings();
  const { transactions, loadTransactions } = useTransactions();
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);

  const handleExportBackup = async () => {
    try {
      const db = getDatabase();
      const allTransactions = await db.getAllAsync('SELECT * FROM transactions');
      const allCategories = await db.getAllAsync('SELECT * FROM categories');
      const allCurrencies = await db.getAllAsync('SELECT * FROM currencies');
      const settings = await db.getFirstAsync('SELECT * FROM settings WHERE id = 1');

      const backup = {
        version: '1.0',
        timestamp: new Date().toISOString(),
        data: {
          transactions: allTransactions,
          categories: allCategories,
          currencies: allCurrencies,
          settings,
        },
      };

      await Share.share({
        message: JSON.stringify(backup, null, 2),
        title: 'Expense Tracker Backup',
      });
    } catch (error) {
      Alert.alert('Error', 'Failed to create backup');
    }
  };

  const handleResetData = () => {
    Alert.alert(
      'Reset All Data',
      'Are you sure you want to delete all transactions? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete All',
          style: 'destructive',
          onPress: async () => {
            try {
              const db = getDatabase();
              await db.runAsync('DELETE FROM transactions');
              await loadTransactions();
              Alert.alert('Success', 'All transactions have been deleted');
            } catch (error) {
              Alert.alert('Error', 'Failed to reset data');
            }
          },
        },
      ]
    );
  };

  const getTotalStats = () => {
    const income = transactions
      .filter((t) => t.type === 'income')
      .reduce((sum, t) => sum + t.amount, 0);
    const expense = transactions
      .filter((t) => t.type === 'expense')
      .reduce((sum, t) => sum + t.amount, 0);
    return {
      total: transactions.length,
      income,
      expense,
      balance: income - expense,
    };
  };

  const stats = getTotalStats();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Stats Card */}
        <View style={[styles.statsCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Overview</Text>
          <View style={styles.statsRow}>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Total Transactions</Text>
              <Text style={[styles.statValue, { color: colors.text }]}>{stats.total}</Text>
            </View>
            <View style={styles.statItem}>
              <Text style={[styles.statLabel, { color: colors.textSecondary }]}>Balance</Text>
              <Text
                style={[
                  styles.statValue,
                  { color: stats.balance >= 0 ? colors.income : colors.expense },
                ]}
              >
                {currency.symbol}{Math.abs(stats.balance).toFixed(0)}
              </Text>
            </View>
          </View>
        </View>

        {/* Appearance Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>APPEARANCE</Text>
          <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons
                  name={theme === 'dark' ? 'moon-waning-crescent' : 'white-balance-sunny'}
                  size={24}
                  color={colors.primary}
                />
                <View style={styles.settingText}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>Dark Mode</Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    {theme === 'dark' ? 'Enabled' : 'Disabled'}
                  </Text>
                </View>
              </View>
              <Switch
                value={theme === 'dark'}
                onValueChange={toggleTheme}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor="#FFFFFF"
              />
            </View>
          </View>
        </View>

        {/* Currency Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>CURRENCY</Text>
          <TouchableOpacity
            style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}
            onPress={() => setShowCurrencyModal(true)}
          >
            <View style={styles.settingRow}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons name="currency-usd" size={24} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>Currency</Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    {currency.name} ({currency.symbol})
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
            </View>
          </TouchableOpacity>
        </View>

        {/* Data Management Section */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textSecondary }]}>DATA MANAGEMENT</Text>
          <View style={[styles.settingCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
            <TouchableOpacity style={styles.settingRow} onPress={handleExportBackup}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons name="download" size={24} color={colors.primary} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingLabel, { color: colors.text }]}>Export Backup</Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Save all data as JSON
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
            </TouchableOpacity>

            <View style={[styles.divider, { backgroundColor: colors.border }]} />

            <TouchableOpacity style={styles.settingRow} onPress={handleResetData}>
              <View style={styles.settingLeft}>
                <MaterialCommunityIcons name="delete-sweep" size={24} color={colors.error} />
                <View style={styles.settingText}>
                  <Text style={[styles.settingLabel, { color: colors.error }]}>Reset Data</Text>
                  <Text style={[styles.settingDescription, { color: colors.textSecondary }]}>
                    Delete all transactions
                  </Text>
                </View>
              </View>
              <MaterialCommunityIcons name="chevron-right" size={24} color={colors.textSecondary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* App Info */}
        <View style={styles.appInfo}>
          <Text style={[styles.appInfoText, { color: colors.textSecondary }]}>
            Expense Tracker v1.0
          </Text>
          <Text style={[styles.appInfoText, { color: colors.textSecondary }]}>
            Offline expense management
          </Text>
        </View>
      </ScrollView>

      {/* Currency Selection Modal */}
      <Modal
        visible={showCurrencyModal}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setShowCurrencyModal(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.background }]}>
          <View style={[styles.modalHeader, { backgroundColor: colors.card, borderBottomColor: colors.border }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Select Currency</Text>
            <TouchableOpacity onPress={() => setShowCurrencyModal(false)}>
              <MaterialCommunityIcons name="close" size={24} color={colors.text} />
            </TouchableOpacity>
          </View>
          <ScrollView style={styles.currencyList}>
            {currencies.map((curr) => (
              <TouchableOpacity
                key={curr.id}
                style={[
                  styles.currencyItem,
                  { backgroundColor: colors.card, borderColor: colors.border },
                ]}
                onPress={() => {
                  setCurrency(curr);
                  setShowCurrencyModal(false);
                }}
              >
                <View style={styles.currencyInfo}>
                  <Text style={[styles.currencySymbol, { color: colors.primary }]}>
                    {curr.symbol}
                  </Text>
                  <View style={styles.currencyText}>
                    <Text style={[styles.currencyName, { color: colors.text }]}>{curr.name}</Text>
                    <Text style={[styles.currencyCode, { color: colors.textSecondary }]}>
                      {curr.code}
                    </Text>
                  </View>
                </View>
                {currency.id === curr.id && (
                  <MaterialCommunityIcons name="check" size={24} color={colors.primary} />
                )}
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>
      </Modal>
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
  statsCard: {
    padding: spacing.lg,
    borderRadius: borderRadius.lg,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  statsTitle: {
    fontSize: typography.h3,
    fontWeight: '600',
    marginBottom: spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: typography.caption,
    marginBottom: spacing.xs,
  },
  statValue: {
    fontSize: typography.h2,
    fontWeight: '700',
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.small,
    fontWeight: '600',
    marginBottom: spacing.sm,
    marginLeft: spacing.xs,
  },
  settingCard: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingText: {
    marginLeft: spacing.md,
    flex: 1,
  },
  settingLabel: {
    fontSize: typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  settingDescription: {
    fontSize: typography.caption,
  },
  divider: {
    height: 1,
    marginHorizontal: spacing.md,
  },
  appInfo: {
    alignItems: 'center',
    marginTop: spacing.xl,
    marginBottom: spacing.lg,
  },
  appInfoText: {
    fontSize: typography.small,
    marginBottom: spacing.xs,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: typography.h2,
    fontWeight: '700',
  },
  currencyList: {
    flex: 1,
    padding: spacing.md,
  },
  currencyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
  },
  currencyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  currencySymbol: {
    fontSize: typography.h2,
    fontWeight: '700',
    width: 40,
  },
  currencyText: {
    marginLeft: spacing.md,
  },
  currencyName: {
    fontSize: typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  currencyCode: {
    fontSize: typography.caption,
  },
});
