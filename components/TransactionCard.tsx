import { FontAwesome, FontAwesome5, MaterialCommunityIcons, MaterialIcons } from '@expo/vector-icons';
import { format } from 'date-fns';
import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSettings } from '../contexts/SettingsContext';
import { Category, Transaction } from '../utils/database';
import { borderRadius, spacing, typography } from '../utils/theme';

interface TransactionCardProps {
  transaction: Transaction;
  category?: Category;
  onPress?: () => void;
  onDelete?: () => void;
}

const getIconComponent = (family: string) => {
  switch (family) {
    case 'MaterialCommunityIcons':
      return MaterialCommunityIcons;
    case 'FontAwesome':
      return FontAwesome;
    case 'FontAwesome5':
      return FontAwesome5;
    case 'MaterialIcons':
      return MaterialIcons;
    default:
      return MaterialCommunityIcons;
  }
};

export const TransactionCard: React.FC<TransactionCardProps> = ({
  transaction,
  category,
  onPress,
  onDelete,
}) => {
  const { colors, currency } = useSettings();

  const IconComponent = category ? getIconComponent(category.iconFamily) : MaterialCommunityIcons;

  return (
    <TouchableOpacity
      style={[styles.container, { backgroundColor: colors.card, borderColor: colors.border }]}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View style={styles.leftSection}>
        {category && (
          <View style={[styles.iconContainer, { backgroundColor: category.color + '20' }]}>
            <IconComponent name={category.icon as any} size={24} color={category.color} />
          </View>
        )}
        <View style={styles.textContainer}>
          <Text style={[styles.category, { color: colors.text }]} numberOfLines={1}>
            {transaction.category}
          </Text>
          {transaction.note ? (
            <Text style={[styles.note, { color: colors.textSecondary }]} numberOfLines={1}>
              {transaction.note}
            </Text>
          ) : null}
          <Text style={[styles.date, { color: colors.textSecondary }]}>
            {format(new Date(transaction.date), 'MMM dd, yyyy')}
          </Text>
        </View>
      </View>
      <View style={styles.rightSection}>
        <Text
          style={[
            styles.amount,
            {
              color: transaction.type === 'income' ? colors.income : colors.expense,
            },
          ]}
        >
          {transaction.type === 'income' ? '+' : '-'}{currency.symbol}{transaction.amount.toFixed(2)}
        </Text>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: borderRadius.sm,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: spacing.md,
  },
  textContainer: {
    flex: 1,
  },
  category: {
    fontSize: typography.body,
    fontWeight: '600',
    marginBottom: 2,
  },
  note: {
    fontSize: typography.caption,
    marginBottom: 2,
  },
  date: {
    fontSize: typography.small,
  },
  rightSection: {
    marginLeft: spacing.sm,
  },
  amount: {
    fontSize: typography.h3,
    fontWeight: '700',
  },
});