import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  Alert,
} from 'react-native';
import { useRouter, useLocalSearchParams } from 'expo-router';
import DateTimePicker from '@react-native-community/datetimepicker';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useSettings } from '@/contexts/SettingsContext';
import { useTransactions } from '@/contexts/TransactionsContext';
import { CategoryIcon } from '../components/CategoryIcon';
import { spacing, borderRadius, typography } from '../utils/theme';
import { format } from 'date-fns';

export default function AddTransaction() {
  const { colors, currency } = useSettings();
  const { categories, addTransaction, updateTransaction, deleteTransaction, transactions } = useTransactions();
  const router = useRouter();
  const params = useLocalSearchParams();

  const editingId = params.id ? parseInt(params.id as string) : null;
  const editingTransaction = editingId ? transactions.find((t) => t.id === editingId) : null;

  const [type, setType] = useState<'income' | 'expense'>(editingTransaction?.type || 'expense');
  const [amount, setAmount] = useState(editingTransaction?.amount.toString() || '');
  const [selectedCategory, setSelectedCategory] = useState(editingTransaction?.category || '');
  const [note, setNote] = useState(editingTransaction?.note || '');
  const [date, setDate] = useState(editingTransaction ? new Date(editingTransaction.date) : new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);

  const filteredCategories = categories.filter((c) => c.type === type);

  const handleSave = async () => {
    if (!amount || parseFloat(amount) <= 0) {
      Alert.alert('Error', 'Please enter a valid amount');
      return;
    }
    if (!selectedCategory) {
      Alert.alert('Error', 'Please select a category');
      return;
    }

    try {
      const transactionData = {
        type,
        amount: parseFloat(amount),
        category: selectedCategory,
        note,
        date: format(date, 'yyyy-MM-dd'),
      };

      if (editingId) {
        await updateTransaction(editingId, transactionData);
      } else {
        await addTransaction(transactionData);
      }

      router.back();
    } catch (error) {
      Alert.alert('Error', 'Failed to save transaction');
    }
  };

  const handleDelete = () => {
    Alert.alert(
      'Delete Transaction',
      'Are you sure you want to delete this transaction?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            if (editingId) {
              await deleteTransaction(editingId);
              router.back();
            }
          },
        },
      ]
    );
  };

  return (
    <KeyboardAvoidingView
      style={[styles.container, { backgroundColor: colors.background }]}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={100}
    >
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Type Selector */}
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[
              styles.typeButton,
              {
                backgroundColor: type === 'expense' ? colors.expense : colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {
              setType('expense');
              setSelectedCategory('');
            }}
          >
            <Text
              style={[
                styles.typeText,
                { color: type === 'expense' ? '#FFFFFF' : colors.text },
              ]}
            >
              Expense
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[
              styles.typeButton,
              {
                backgroundColor: type === 'income' ? colors.income : colors.card,
                borderColor: colors.border,
              },
            ]}
            onPress={() => {
              setType('income');
              setSelectedCategory('');
            }}
          >
            <Text
              style={[
                styles.typeText,
                { color: type === 'income' ? '#FFFFFF' : colors.text },
              ]}
            >
              Income
            </Text>
          </TouchableOpacity>
        </View>

        {/* Amount Input */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Amount</Text>
          <View style={styles.amountContainer}>
            <Text style={[styles.currencySymbol, { color: colors.text }]}>{currency.symbol}</Text>
            <TextInput
              style={[styles.amountInput, { color: colors.text }]}
              value={amount}
              onChangeText={setAmount}
              keyboardType="decimal-pad"
              placeholder="0.00"
              placeholderTextColor={colors.textSecondary}
            />
          </View>
        </View>

        {/* Category Selection */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Category</Text>
          <View style={styles.categoryGrid}>
            {filteredCategories.map((category) => (
              <TouchableOpacity
                key={category.id}
                style={[
                  styles.categoryItem,
                  {
                    backgroundColor:
                      selectedCategory === category.name
                        ? category.color + '20'
                        : colors.background,
                    borderColor:
                      selectedCategory === category.name ? category.color : colors.border,
                  },
                ]}
                onPress={() => setSelectedCategory(category.name)}
              >
                <CategoryIcon
                  icon={category.icon}
                  iconFamily={category.iconFamily}
                  color={category.color}
                  size={20}
                  backgroundColor="transparent"
                />
                <Text
                  style={[styles.categoryText, { color: colors.text }]}
                  numberOfLines={1}
                >
                  {category.name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Date Picker */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Date</Text>
          <TouchableOpacity
            style={styles.dateButton}
            onPress={() => setShowDatePicker(true)}
          >
            <MaterialCommunityIcons name="calendar" size={20} color={colors.primary} />
            <Text style={[styles.dateText, { color: colors.text }]}>
              {format(date, 'MMMM dd, yyyy')}
            </Text>
          </TouchableOpacity>
          {showDatePicker && (
            <DateTimePicker
              value={date}
              mode="date"
              display="default"
              onChange={(event, selectedDate) => {
                setShowDatePicker(false);
                if (selectedDate) {
                  setDate(selectedDate);
                }
              }}
              maximumDate={new Date()}
            />
          )}
        </View>

        {/* Note Input */}
        <View style={[styles.card, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.label, { color: colors.textSecondary }]}>Note (Optional)</Text>
          <TextInput
            style={[styles.noteInput, { color: colors.text, borderColor: colors.border }]}
            value={note}
            onChangeText={setNote}
            placeholder="Add a note..."
            placeholderTextColor={colors.textSecondary}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Save Button */}
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: colors.primary }]}
          onPress={handleSave}
        >
          <Text style={styles.saveButtonText}>
            {editingId ? 'Update Transaction' : 'Add Transaction'}
          </Text>
        </TouchableOpacity>

        {/* Delete Button (only when editing) */}
        {editingId && (
          <TouchableOpacity
            style={[styles.deleteButton, { backgroundColor: colors.error }]}
            onPress={handleDelete}
          >
            <MaterialCommunityIcons name="delete" size={20} color="#FFFFFF" />
            <Text style={styles.deleteButtonText}>Delete Transaction</Text>
          </TouchableOpacity>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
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
  card: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    marginBottom: spacing.md,
    borderWidth: 1,
  },
  label: {
    fontSize: typography.caption,
    marginBottom: spacing.sm,
    fontWeight: '600',
  },
  amountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  currencySymbol: {
    fontSize: typography.h1,
    fontWeight: '700',
    marginRight: spacing.sm,
  },
  amountInput: {
    flex: 1,
    fontSize: typography.h1,
    fontWeight: '700',
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  categoryItem: {
    width: '30%',
    padding: spacing.sm,
    borderRadius: borderRadius.sm,
    alignItems: 'center',
    borderWidth: 2,
  },
  categoryText: {
    fontSize: typography.small,
    marginTop: spacing.xs,
    textAlign: 'center',
  },
  dateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.sm,
  },
  dateText: {
    fontSize: typography.body,
    marginLeft: spacing.sm,
    fontWeight: '600',
  },
  noteInput: {
    fontSize: typography.body,
    borderWidth: 1,
    borderRadius: borderRadius.sm,
    padding: spacing.sm,
    minHeight: 80,
    textAlignVertical: 'top',
  },
  saveButton: {
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: typography.body,
    fontWeight: '700',
  },
  deleteButton: {
    flexDirection: 'row',
    padding: spacing.md,
    borderRadius: borderRadius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.sm,
    gap: spacing.sm,
  },
  deleteButtonText: {
    color: '#FFFFFF',
    fontSize: typography.body,
    fontWeight: '600',
  },
});