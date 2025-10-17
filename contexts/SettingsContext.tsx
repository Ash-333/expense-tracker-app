import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { lightTheme, darkTheme } from '../utils/theme';
import { getDatabase, Currency, Settings } from '../utils/database';

interface SettingsContextType {
  theme: 'light' | 'dark';
  colors: typeof lightTheme;
  currency: Currency;
  toggleTheme: () => void;
  setCurrency: (currency: Currency) => void;
  currencies: Currency[];
  loadCurrencies: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextType | undefined>(undefined);

export const SettingsProvider = ({ children }: { children: ReactNode }) => {
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [currency, setCurrencyState] = useState<Currency>({
    id: 1,
    code: 'NPR',
    symbol: '₨',
    name: 'Nepalese Rupee',
  });
  const [currencies, setCurrencies] = useState<Currency[]>([]);

  const colors = theme === 'light' ? lightTheme : darkTheme;

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      const db = getDatabase();
      
      // Load settings
      const settings = await db.getFirstAsync<Settings>(
        'SELECT * FROM settings WHERE id = 1'
      );

      if (settings) {
        setTheme(settings.theme);
        
        // Load currency
        const curr = await db.getFirstAsync<Currency>(
          'SELECT * FROM currencies WHERE id = ?',
          [settings.currency_id]
        );
        
        if (curr) {
          setCurrencyState(curr);
        }
      }

      // Load all currencies
      await loadCurrencies();
    } catch (error) {
      console.error('Error loading settings:', error);
    }
  };

  const loadCurrencies = async () => {
    try {
      const db = getDatabase();
      const result = await db.getAllAsync<Currency>('SELECT * FROM currencies');
      setCurrencies(result);
    } catch (error) {
      console.error('Error loading currencies:', error);
    }
  };

  const toggleTheme = async () => {
    const newTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(newTheme);
    
    try {
      const db = getDatabase();
      await db.runAsync(
        'UPDATE settings SET theme = ? WHERE id = 1',
        [newTheme]
      );
    } catch (error) {
      console.error('Error saving theme:', error);
    }
  };

  const setCurrency = async (newCurrency: Currency) => {
    setCurrencyState(newCurrency);
    
    try {
      const db = getDatabase();
      await db.runAsync(
        'UPDATE settings SET currency_id = ? WHERE id = 1',
        [newCurrency.id]
      );
    } catch (error) {
      console.error('Error saving currency:', error);
    }
  };

  return (
    <SettingsContext.Provider
      value={{
        theme,
        colors,
        currency,
        toggleTheme,
        setCurrency,
        currencies,
        loadCurrencies,
      }}
    >
      {children}
    </SettingsContext.Provider>
  );
};

export const useSettings = () => {
  const context = useContext(SettingsContext);
  if (!context) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return context;
};