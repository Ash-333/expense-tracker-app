import * as SQLite from 'expo-sqlite';

export interface Transaction {
    id: number;
    type: 'income' | 'expense';
    amount: number;
    category: string;
    note: string;
    date: string;
    created_at: string; 
}

export interface Category {
    id: number;
    name: string;
    icon: string;
    iconFamily: string;
    color: string;
    type: 'income' | 'expense';
}

export interface Currency {
    id: number;
    code: string;
    symbol: string;
    name: string;
}

export interface Settings {
    id: number;
    theme: 'light' | 'dark';
    currency_id: number;
}

let db: SQLite.SQLiteDatabase | null = null;

export const initDatabase = async (): Promise<SQLite.SQLiteDatabase> => {
    if (db) return db;

    db = await SQLite.openDatabaseAsync('expense_tracker.db');

    // Create tables
    await db.execAsync(`
    PRAGMA journal_mode = WAL;
    
    CREATE TABLE IF NOT EXISTS transactions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense')),
      amount REAL NOT NULL CHECK(amount > 0),
      category TEXT NOT NULL,
      note TEXT,
      date TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
    );
    
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      icon TEXT NOT NULL,
      iconFamily TEXT NOT NULL,
      color TEXT NOT NULL,
      type TEXT NOT NULL CHECK(type IN ('income', 'expense'))
    );
    
    CREATE TABLE IF NOT EXISTS currencies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      symbol TEXT NOT NULL,
      name TEXT NOT NULL
    );
    
    CREATE TABLE IF NOT EXISTS settings (
      id INTEGER PRIMARY KEY CHECK(id = 1),
      theme TEXT NOT NULL CHECK(theme IN ('light', 'dark')) DEFAULT 'light',
      currency_id INTEGER NOT NULL DEFAULT 1,
      FOREIGN KEY (currency_id) REFERENCES currencies(id)
    );
  `);

    // Check if categories are already populated
    const categoryCount = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM categories'
    );

    if (categoryCount && categoryCount.count === 0) {
        // Insert predefined categories
        await db.execAsync(`
      INSERT INTO categories (name, icon, iconFamily, color, type) VALUES
      ('Food', 'food-fork-drink', 'MaterialCommunityIcons', '#FF6B6B', 'expense'),
('Groceries', 'shopping-basket', 'FontAwesome', '#FF9F1C', 'expense'),
('Transport', 'car-side', 'FontAwesome5', '#4ECDC4', 'expense'),
('Shopping', 'shopping-basket', 'FontAwesome', '#95E1D3', 'expense'),
('Entertainment', 'movie', 'MaterialIcons', '#F38181', 'expense'),
('Health', 'briefcase-medical', 'FontAwesome5', '#AA96DA', 'expense'),
('Utilities', 'lightbulb-o', 'FontAwesome', '#F4A261', 'expense'),
('Subscriptions', 'credit-card', 'FontAwesome', '#2A9D8F', 'expense'),
('Education', 'book', 'FontAwesome', '#A8D8EA', 'expense'),
('Gifts & Donations', 'gift', 'MaterialCommunityIcons', '#F77F00', 'expense'),
('Miscellaneous', 'dots-horizontal', 'MaterialCommunityIcons', '#C7CEEA', 'expense'),
('Salary', 'cash', 'MaterialCommunityIcons', '#38B000', 'income'),
('Freelance', 'laptop', 'MaterialCommunityIcons', '#00B4D8', 'income'),
('Investment', 'trending-up', 'MaterialCommunityIcons', '#90BE6D', 'income'),
('Gift Received', 'gift', 'MaterialCommunityIcons', '#F77F00', 'income');
    `);
    }

    // Check if currencies are already populated
    const currencyCount = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM currencies'
    );

    if (currencyCount && currencyCount.count === 0) {
        // Insert currencies
        await db.execAsync(`
      INSERT INTO currencies (code, symbol, name) VALUES
      ('NPR', '₨', 'Nepalese Rupee'),
      ('USD', '$', 'US Dollar'),
      ('EUR', '€', 'Euro'),
      ('GBP', '£', 'British Pound'),
      ('INR', '₹', 'Indian Rupee'),
      ('JPY', '¥', 'Japanese Yen'),
      ('AUD', 'A$', 'Australian Dollar'),
      ('CAD', 'C$', 'Canadian Dollar');
    `);
    }

    // Check if settings exist
    const settingsCount = await db.getFirstAsync<{ count: number }>(
        'SELECT COUNT(*) as count FROM settings'
    );

    if (settingsCount && settingsCount.count === 0) {
        // Insert default settings (NPR as default)
        await db.execAsync(`
      INSERT INTO settings (id, theme, currency_id) VALUES (1, 'light', 1);
    `);
    }

    return db;
};

export const getDatabase = (): SQLite.SQLiteDatabase => {
    if (!db) {
        throw new Error('Database not initialized. Call initDatabase() first.');
    }
    return db;
};