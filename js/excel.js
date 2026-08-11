/**
 * CashFlow - Excel Export Engine
 * Generates and downloads a clean single-sheet .xlsx file of user transactions using SheetJS.
 */

class ExcelExporter {
  /**
   * Export expenses as a single .xlsx Excel workbook
   * @param {Array} transactions Array of transaction objects
   * @param {string} userName Name of logged in user
   */
  static exportExpensesToExcel(transactions, userName = 'User') {
    if (!transactions || transactions.length === 0) {
      alert('No transactions available to export.');
      return false;
    }

    if (typeof XLSX === 'undefined') {
      alert('Excel library (SheetJS) failed to load. Please check your internet connection.');
      return false;
    }

    // Prepare clean row objects for Excel
    const rows = [];
    let totalIncome = 0;
    let totalExpense = 0;
    let totalSaving = 0;

    // Sort transactions chronologically
    const sortedTx = [...transactions].sort((a, b) => new Date(a.date) - new Date(b.date));

    sortedTx.forEach(t => {
      const amountNum = Number(t.amount) || 0;
      const isIncome = t.type === 'income';
      const isSaving = (t.category === 'Savings') || (t.name && t.name.toLowerCase().startsWith('saving'));

      if (isIncome) {
        totalIncome += amountNum;
      } else {
        totalExpense += amountNum;
      }

      if (isSaving) {
        totalSaving += amountNum;
      }

      // Determine Excel Type string
      let typeLabel = 'Expense';
      if (isSaving) {
        typeLabel = 'Saving';
      } else if (isIncome) {
        typeLabel = 'Income';
      }

      rows.push({
        'Name': t.name,
        'Type': typeLabel,
        'Category': t.category || 'Other',
        'Amount': amountNum,
        'Date': StorageManager.formatDate(t.date),
        'Description': t.description || '-'
      });
    });

    // Append empty row separator
    rows.push({
      'Name': '',
      'Type': '',
      'Category': '',
      'Amount': '',
      'Date': '',
      'Description': ''
    });

    // Summary Rows at the bottom (Total Income, Total Expense, Total Savings)
    rows.push({
      'Name': 'TOTAL INCOME',
      'Type': '',
      'Category': '',
      'Amount': totalIncome,
      'Date': '',
      'Description': ''
    });

    rows.push({
      'Name': 'TOTAL EXPENSE',
      'Type': '',
      'Category': '',
      'Amount': totalExpense,
      'Date': '',
      'Description': ''
    });

    rows.push({
      'Name': 'TOTAL SAVINGS',
      'Type': '',
      'Category': '',
      'Amount': totalSaving,
      'Date': '',
      'Description': ''
    });

    // Create worksheet
    const worksheet = XLSX.utils.json_to_sheet(rows);

    // Set column widths for readability
    worksheet['!cols'] = [
      { wch: 25 }, // Name
      { wch: 15 }, // Type (Income or Expense only)
      { wch: 18 }, // Category
      { wch: 15 }, // Amount
      { wch: 15 }, // Date
      { wch: 35 }  // Description
    ];

    // Create workbook and add sheet
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Transaction History');

    // Generate filename with current date stamp
    const dateStamp = new Date().toISOString().split('T')[0];
    const fileName = `CashFlow_Transactions_${userName.replace(/\s+/g, '_')}_${dateStamp}.xlsx`;

    // Download file
    XLSX.writeFile(workbook, fileName);
    return true;
  }
}
