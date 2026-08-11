/**
 * CashFlow - LocalStorage Data Manager
 * Handles data persistence and scoping user records in LocalStorage.
 */

const STORAGE_KEYS = {
  USERS: 'cashflow_users',
  CURRENT_USER: 'cashflow_current_user',
  TRANSACTIONS: 'cashflow_transactions',
  RECURRING_EXPENSES: 'cashflow_recurring_expenses',
  SAVINGS_GOALS: 'cashflow_savings_goals'
};

// Default preset categories
const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Rent',
  'Bills',
  'Shopping',
  'Savings',
  'Education',
  'Entertainment',
  'Subscription',
  'Healthcare',
  'Other'
];

const INCOME_SOURCES = [
  'Salary',
  'Stipend',
  'Freelance',
  'Other Income'
];

/**
 * Storage Helper Class
 */
class StorageManager {
  // Initialize storage defaults if empty
  static init() {
    if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
      localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) {
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.RECURRING_EXPENSES)) {
      localStorage.setItem(STORAGE_KEYS.RECURRING_EXPENSES, JSON.stringify([]));
    }
    if (!localStorage.getItem(STORAGE_KEYS.SAVINGS_GOALS)) {
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify([]));
    }
  }

  // --- USER AUTHENTICATION STORAGE ---

  static getUsers() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS)) || [];
    } catch (e) {
      console.error('Error reading users from LocalStorage:', e);
      return [];
    }
  }

  static saveUsers(users) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users));
  }

  static getCurrentUser() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER)) || null;
    } catch (e) {
      return null;
    }
  }

  static setCurrentUser(user) {
    if (user) {
      localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify({
        id: user.id,
        name: user.name,
        username: user.username
      }));
    } else {
      localStorage.removeItem(STORAGE_KEYS.CURRENT_USER);
    }
  }

  // --- TRANSACTIONS STORAGE ---

  static getAllTransactions() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.TRANSACTIONS)) || [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Get transactions filtered by active userId
   */
  static getTransactions(userId) {
    if (!userId) return [];
    const all = this.getAllTransactions();
    return all.filter(t => Number(t.userId) === Number(userId));
  }

  static saveTransaction(data) {
    const all = this.getAllTransactions();
    const newTransaction = {
      id: data.id || Date.now() + Math.floor(Math.random() * 1000),
      userId: Number(data.userId),
      type: data.type, // 'income' or 'expense'
      name: data.name,
      amount: Number(data.amount),
      category: data.category || 'Other',
      date: data.date, // YYYY-MM-DD
      description: data.description || '',
      isRecurring: Boolean(data.isRecurring),
      recurringId: data.recurringId || null
    };

    all.push(newTransaction);
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(all));
    return newTransaction;
  }

  static updateTransaction(id, updatedFields) {
    const all = this.getAllTransactions();
    const index = all.findIndex(t => Number(t.id) === Number(id));
    if (index !== -1) {
      all[index] = {
        ...all[index],
        ...updatedFields,
        amount: updatedFields.amount !== undefined ? Number(updatedFields.amount) : all[index].amount
      };
      localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(all));
      return all[index];
    }
    return null;
  }

  static deleteTransaction(id) {
    const all = this.getAllTransactions();
    const filtered = all.filter(t => Number(t.id) !== Number(id));
    localStorage.setItem(STORAGE_KEYS.TRANSACTIONS, JSON.stringify(filtered));
  }

  // --- RECURRING EXPENSES STORAGE ---

  static getAllRecurringExpenses() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.RECURRING_EXPENSES)) || [];
    } catch (e) {
      return [];
    }
  }

  /**
   * Get recurring expenses for specific user
   */
  static getRecurringExpenses(userId) {
    if (!userId) return [];
    const all = this.getAllRecurringExpenses();
    return all.filter(r => Number(r.userId) === Number(userId));
  }

  static saveRecurringExpense(data) {
    const all = this.getAllRecurringExpenses();
    const newRecurring = {
      id: data.id || Date.now() + Math.floor(Math.random() * 1000),
      userId: Number(data.userId),
      type: data.type || 'expense', // 'income' or 'expense'
      name: data.name,
      amount: Number(data.amount),
      category: data.category || (data.type === 'income' ? 'Salary' : 'Other'),
      frequency: data.frequency || 'monthly', // 'weekly', 'monthly', 'yearly'
      dueDay: data.dueDay ? Number(data.dueDay) : 1, // Day of month for monthly frequency
      startDate: data.startDate || new Date().toISOString().split('T')[0],
      nextDueDate: data.nextDueDate,
      lastGeneratedDate: data.lastGeneratedDate || null, // Format YYYY-MM-DD or YYYY-MM
      description: data.description || '',
      active: data.active !== undefined ? Boolean(data.active) : true
    };

    all.push(newRecurring);
    localStorage.setItem(STORAGE_KEYS.RECURRING_EXPENSES, JSON.stringify(all));
    return newRecurring;
  }

  static updateRecurringExpense(id, updatedFields) {
    const all = this.getAllRecurringExpenses();
    const index = all.findIndex(r => Number(r.id) === Number(id));
    if (index !== -1) {
      all[index] = {
        ...all[index],
        ...updatedFields,
        amount: updatedFields.amount !== undefined ? Number(updatedFields.amount) : all[index].amount
      };
      localStorage.setItem(STORAGE_KEYS.RECURRING_EXPENSES, JSON.stringify(all));
      return all[index];
    }
    return null;
  }

  static deleteRecurringExpense(id) {
    const all = this.getAllRecurringExpenses();
    const filtered = all.filter(r => Number(r.id) !== Number(id));
    localStorage.setItem(STORAGE_KEYS.RECURRING_EXPENSES, JSON.stringify(filtered));
  }

  // --- SAVINGS GOALS STORAGE ---

  static getAllSavingsGoals() {
    this.init();
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEYS.SAVINGS_GOALS)) || [];
    } catch (e) {
      return [];
    }
  }

  static getSavingsGoals(userId) {
    if (!userId) return [];
    const all = this.getAllSavingsGoals();
    return all.filter(g => Number(g.userId) === Number(userId));
  }

  static saveSavingsGoal(data) {
    const all = this.getAllSavingsGoals();
    const newGoal = {
      id: data.id || Date.now() + Math.floor(Math.random() * 1000),
      userId: Number(data.userId),
      name: data.name,
      targetAmount: Number(data.targetAmount) || 0,
      currentAmount: Number(data.currentAmount) || 0,
      targetDate: data.targetDate || '',
      category: data.category || 'Emergency',
      notes: data.notes || ''
    };

    all.push(newGoal);
    localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(all));
    return newGoal;
  }

  static updateSavingsGoal(id, updatedFields) {
    const all = this.getAllSavingsGoals();
    const index = all.findIndex(g => Number(g.id) === Number(id));
    if (index !== -1) {
      all[index] = {
        ...all[index],
        ...updatedFields,
        targetAmount: updatedFields.targetAmount !== undefined ? Number(updatedFields.targetAmount) : all[index].targetAmount,
        currentAmount: updatedFields.currentAmount !== undefined ? Number(updatedFields.currentAmount) : all[index].currentAmount
      };
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(all));
      return all[index];
    }
    return null;
  }

  static depositToSavingsGoal(id, amount) {
    const all = this.getAllSavingsGoals();
    const index = all.findIndex(g => Number(g.id) === Number(id));
    if (index !== -1) {
      all[index].currentAmount = Math.max(0, (all[index].currentAmount || 0) + Number(amount));
      localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(all));
      return all[index];
    }
    return null;
  }

  static deleteSavingsGoal(id) {
    const all = this.getAllSavingsGoals();
    const filtered = all.filter(g => Number(g.id) !== Number(id));
    localStorage.setItem(STORAGE_KEYS.SAVINGS_GOALS, JSON.stringify(filtered));
  }

  // --- UTILITY FORMATTERS ---

  /**
   * Format numbers to Indian Rupee standard format (e.g. ₹25,000)
   */
  static formatCurrency(amount) {
    const val = Number(amount) || 0;
    return '₹' + val.toLocaleString('en-IN', {
      maximumFractionDigits: 2,
      minimumFractionDigits: 0
    });
  }

  /**
   * Format YYYY-MM-DD date to user-friendly string (e.g. 05 Aug 2026)
   */
  static formatDate(dateString) {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return date.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  }
}

// Auto init on load
StorageManager.init();
