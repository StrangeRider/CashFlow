/**
 * CashFlow - Recurring Expense Engine
 * Automatically checks and generates recurring expense transactions when due,
 * with strict duplicate prevention.
 */

class RecurringExpenseEngine {
  /**
   * Main check function called on app initialization or user login.
   * Scanned against current date.
   * @param {number|string} userId 
   * @returns {Array} List of newly created transaction names (if any)
   */
  static checkAndGenerate(userId) {
    if (!userId) return [];

    const today = new Date();
    const todayStr = this.formatYYYYMMDD(today);
    const recurringList = StorageManager.getRecurringExpenses(userId);
    const userTransactions = StorageManager.getTransactions(userId);

    const generatedItems = [];

    recurringList.forEach(rule => {
      // Skip inactive rules
      if (!rule.active) return;

      const dueDatesToProcess = this.getPendingDueDates(rule, today);

      dueDatesToProcess.forEach(dueDateStr => {
        // Check if transaction already exists for this rule and due date
        const isDuplicate = userTransactions.some(t => 
          t.isRecurring && 
          Number(t.recurringId) === Number(rule.id) && 
          t.date === dueDateStr
        );

        // Also verify against rule's lastGeneratedDate
        const isCycleGenerated = rule.lastGeneratedDate === dueDateStr;

        if (!isDuplicate && !isCycleGenerated) {
          const ruleType = rule.type === 'income' ? 'income' : 'expense';
          // Generate new transaction (income or expense)
          const newTx = StorageManager.saveTransaction({
            userId: userId,
            type: ruleType,
            name: rule.name,
            amount: rule.amount,
            category: rule.category || (ruleType === 'income' ? 'Salary' : 'Other'),
            date: dueDateStr,
            description: rule.description || '',
            isRecurring: true,
            recurringId: rule.id
          });

          // Also push to local array so subsequent loop checks in same run see it
          userTransactions.push(newTx);

          // Update recurring rule's tracking info
          rule.lastGeneratedDate = dueDateStr;
          rule.nextDueDate = this.calculateNextDueDate(rule, dueDateStr);
          StorageManager.updateRecurringExpense(rule.id, {
            lastGeneratedDate: rule.lastGeneratedDate,
            nextDueDate: rule.nextDueDate
          });

          generatedItems.push({
            name: rule.name,
            amount: rule.amount,
            type: ruleType,
            date: dueDateStr
          });
        }
      });
    });

    return generatedItems;
  }

  /**
   * Calculate all due dates up to today that haven't been generated
   */
  static getPendingDueDates(rule, todayDate) {
    const pending = [];
    const todayStr = this.formatYYYYMMDD(todayDate);
    
    let targetDueDate = rule.nextDueDate || rule.startDate;

    // Safety fallback: if no nextDueDate set, compute from frequency
    if (!targetDueDate) {
      targetDueDate = this.computeInitialDueDate(rule, todayDate);
    }

    // Loop to collect any due dates that are on or before today
    let safetyCounter = 0;
    while (targetDueDate && targetDueDate <= todayStr && safetyCounter < 24) {
      // Only include if it hasn't been generated yet
      if (rule.lastGeneratedDate !== targetDueDate) {
        pending.push(targetDueDate);
      }
      targetDueDate = this.calculateNextDueDate(rule, targetDueDate);
      safetyCounter++;
    }

    return pending;
  }

  /**
   * Calculate next due date string based on frequency
   */
  static calculateNextDueDate(rule, currentDateStr) {
    const dateObj = new Date(currentDateStr);
    if (isNaN(dateObj.getTime())) return this.formatYYYYMMDD(new Date());

    const frequency = (rule.frequency || 'monthly').toLowerCase();

    if (frequency === 'weekly') {
      dateObj.setDate(dateObj.getDate() + 7);
      return this.formatYYYYMMDD(dateObj);
    } 
    else if (frequency === 'yearly') {
      dateObj.setFullYear(dateObj.getFullYear() + 1);
      return this.formatYYYYMMDD(dateObj);
    } 
    else {
      // Monthly frequency with specific due day
      let year = dateObj.getFullYear();
      let month = dateObj.getMonth() + 1; // 0-indexed to 1-indexed

      month++;
      if (month > 12) {
        month = 1;
        year++;
      }

      const dueDay = rule.dueDay ? Math.min(Math.max(Number(rule.dueDay), 1), 31) : dateObj.getDate();
      // Handle variable days in month (e.g. Feb 28/29)
      const maxDaysInNextMonth = new Date(year, month, 0).getDate();
      const actualDay = Math.min(dueDay, maxDaysInNextMonth);

      const monthStr = month < 10 ? `0${month}` : `${month}`;
      const dayStr = actualDay < 10 ? `0${actualDay}` : `${actualDay}`;
      return `${year}-${monthStr}-${dayStr}`;
    }
  }

  /**
   * Compute initial due date based on current month/year and rule's dueDay
   */
  static computeInitialDueDate(rule, currentDate) {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth() + 1;
    const dueDay = rule.dueDay ? Math.min(Math.max(Number(rule.dueDay), 1), 31) : currentDate.getDate();
    const maxDays = new Date(year, month, 0).getDate();
    const actualDay = Math.min(dueDay, maxDays);

    const monthStr = month < 10 ? `0${month}` : `${month}`;
    const dayStr = actualDay < 10 ? `0${actualDay}` : `${actualDay}`;
    return `${year}-${monthStr}-${dayStr}`;
  }

  /**
   * Helper to format Date object to YYYY-MM-DD
   */
  static formatYYYYMMDD(d) {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  /**
   * Calculate human readable "Due in X days" string
   */
  static getDaysRemainingText(dueDateStr) {
    if (!dueDateStr) return 'No due date';
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const due = new Date(dueDateStr);
    due.setHours(0, 0, 0, 0);

    const diffTime = due.getTime() - today.getTime();
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays < 0) {
      return `Overdue by ${Math.abs(diffDays)} day${Math.abs(diffDays) === 1 ? '' : 's'}`;
    } else if (diffDays === 0) {
      return 'Due today';
    } else if (diffDays === 1) {
      return 'Due tomorrow';
    } else {
      return `Due in ${diffDays} days`;
    }
  }
}
