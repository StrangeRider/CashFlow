/**
 * CashFlow - Main Application Controller
 * Manages UI interactions, navigation, modals, filters, and rendering.
 */

document.addEventListener('DOMContentLoaded', () => {
  // Global App State
  let currentUser = null;
  let activeView = 'dashboard';
  let deleteActionPayload = null; // { type: 'transaction'|'recurring', id: number }

  // DOM Element References
  const authScreen = document.getElementById('auth-screen');
  const appContainer = document.getElementById('app-container');

  // Auth Elements
  const formLogin = document.getElementById('form-login');
  const formRegister = document.getElementById('form-register');
  const toggleLoginTab = document.getElementById('toggle-login-tab');
  const toggleRegisterTab = document.getElementById('toggle-register-tab');
  const btnLogout = document.getElementById('btn-logout');
  const userDisplayName = document.getElementById('user-display-name');
  const userDisplayEmail = document.getElementById('user-display-email');
  const welcomeMessage = document.getElementById('welcome-message');

  // Topbar and Nav Elements
  const topBarTitle = document.getElementById('top-bar-title');
  const navItems = document.querySelectorAll('.nav-item');
  const mobileNavToggle = document.getElementById('mobile-nav-toggle');
  const sidebar = document.getElementById('sidebar');

  // Action Buttons
  const btnGlobalAddIncome = document.getElementById('btn-global-add-income');
  const btnGlobalAddExpense = document.getElementById('btn-global-add-expense');
  const btnGlobalExcel = document.getElementById('btn-global-excel');
  const btnAddExpensePage = document.getElementById('btn-add-expense-page');
  const btnAddIncomePage = document.getElementById('btn-add-income-page');
  const btnAddRecurring = document.getElementById('btn-add-recurring');
  const btnGotoRecurring = document.getElementById('btn-goto-recurring');
  const btnGotoTransactions = document.getElementById('btn-goto-transactions');

  // Modals
  const modalTransaction = document.getElementById('modal-transaction');
  const formTransaction = document.getElementById('form-transaction');
  const txTypeSelect = document.getElementById('tx-type');
  const txCategorySelect = document.getElementById('tx-category');

  const modalRecurring = document.getElementById('modal-recurring');
  const formRecurring = document.getElementById('form-recurring');
  const recFrequencySelect = document.getElementById('rec-frequency');
  const recCategorySelect = document.getElementById('rec-category');

  const modalConfirm = document.getElementById('modal-confirm');
  const btnConfirmDelete = document.getElementById('btn-confirm-delete');

  // Filter Elements (Transactions View)
  const filterSearchInput = document.getElementById('filter-search-input');
  const filterTypeSelect = document.getElementById('filter-type-select');
  const filterCategorySelect = document.getElementById('filter-category-select');
  const filterMonthSelect = document.getElementById('filter-month-select');
  const btnResetFilters = document.getElementById('btn-reset-filters');

  // Monthly History Elements
  const monthlyHistoryPicker = document.getElementById('monthly-history-picker');

 
  // 1. INITIALIZATION & SESSION CONTROL


  function initApp() {
    currentUser = AuthManager.getCurrentUser();

    if (currentUser) {
      // User is logged in
      authScreen.classList.add('d-none');
      appContainer.classList.remove('d-none');

      // Update User Info Header
      userDisplayName.textContent = currentUser.name;
      userDisplayEmail.textContent = currentUser.username;
      welcomeMessage.textContent = `Welcome back, ${currentUser.name}!`;

      // Run Automatic Recurring Expenses Checker on Launch
      runRecurringCheck();

      // Populate select dropdown options
      populateCategorySelects();
      populateFilterCategorySelect();
      populateMonthlyPickerOptions();

      // Set default transaction date to today
      document.getElementById('tx-date').value = getTodayYYYYMMDD();
      document.getElementById('rec-start-date').value = getTodayYYYYMMDD();

      // Clean up auto-added prefixes like [Savings] or [Recurring] from stored transactions
      const userTx = StorageManager.getTransactions(currentUser.id);
      const userGoals = StorageManager.getSavingsGoals(currentUser.id);
      const userRec = StorageManager.getRecurringExpenses(currentUser.id);

      userTx.forEach(t => {
        if (t.description && (t.description.startsWith('[Savings]') || t.description.startsWith('[Recurring]'))) {
          if (t.category === 'Savings' || (t.name && t.name.toLowerCase().startsWith('saving'))) {
            const cleanGoalName = t.name ? t.name.replace(/^Saving:\s*/i, '') : '';
            const matchingGoal = userGoals.find(g => g.name === cleanGoalName);
            const cleanDesc = matchingGoal && matchingGoal.notes ? matchingGoal.notes : '';
            StorageManager.updateTransaction(t.id, { description: cleanDesc });
          } else if (t.isRecurring && t.recurringId) {
            const matchingRec = userRec.find(r => Number(r.id) === Number(t.recurringId));
            const cleanDesc = matchingRec && matchingRec.description ? matchingRec.description : '';
            StorageManager.updateTransaction(t.id, { description: cleanDesc });
          } else {
            StorageManager.updateTransaction(t.id, { description: '' });
          }
        }
      });

      // Render Active View
      switchView(activeView);

    } else {
      // Logged out
      authScreen.classList.remove('d-none');
      appContainer.classList.add('d-none');
    }
  }

  /**
   * Run recurring engine auto-check and display toasts for auto-generated expenses
   */
  function runRecurringCheck() {
    if (!currentUser) return;
    const generated = RecurringExpenseEngine.checkAndGenerate(currentUser.id);
    if (generated && generated.length > 0) {
      generated.forEach(item => {
        showToast(`⚡ Auto-generated recurring expense: ${item.name} (${StorageManager.formatCurrency(item.amount)})`, 'info');
      });
    }
  }


  // 2. AUTHENTICATION HANDLERS


  // Toggle Login/Register Forms
  toggleLoginTab.addEventListener('click', () => {
    toggleLoginTab.classList.add('active');
    toggleRegisterTab.classList.remove('active');
    formLogin.classList.remove('d-none');
    formRegister.classList.add('d-none');
  });

  toggleRegisterTab.addEventListener('click', () => {
    toggleRegisterTab.classList.add('active');
    toggleLoginTab.classList.remove('active');
    formRegister.classList.remove('d-none');
    formLogin.classList.add('d-none');
  });

  // Submit Login
  formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('login-username').value;
    const password = document.getElementById('login-password').value;

    const result = AuthManager.login(username, password);
    if (result.success) {
      showToast(result.message, 'success');
      formLogin.reset();
      initApp();
    } else {
      showToast(result.message, 'error');
    }
  });

  // Submit Register
  formRegister.addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('register-name').value;
    const username = document.getElementById('register-username').value;
    const password = document.getElementById('register-password').value;

    const result = AuthManager.register(name, username, password);
    if (result.success) {
      showToast(result.message, 'success');
      formRegister.reset();
      initApp();
    } else {
      showToast(result.message, 'error');
    }
  });

  // Logout Handler
  btnLogout.addEventListener('click', () => {
    AuthManager.logout();
    showToast('Logged out successfully.', 'info');
    initApp();
  });

 
  // 3. NAVIGATION & VIEW SWITCHING


  navItems.forEach(item => {
    item.addEventListener('click', () => {
      const viewTarget = item.getAttribute('data-view');
      switchView(viewTarget);
      if (window.innerWidth <= 768) {
        sidebar.classList.remove('mobile-open');
      }
    });
  });

  if (mobileNavToggle) {
    mobileNavToggle.addEventListener('click', () => {
      if (sidebar) sidebar.classList.toggle('mobile-open');
    });
  }

  function switchView(viewName) {
    activeView = viewName;

    // Update active nav button styling
    navItems.forEach(item => {
      if (item.getAttribute('data-view') === viewName) {
        item.classList.add('active');
      } else {
        item.classList.remove('active');
      }
    });

    // Hide all view sections, show target view section
    document.querySelectorAll('.view-section').forEach(sec => {
      sec.classList.remove('active-view');
    });

    const targetSection = document.getElementById(`view-${viewName}`);
    if (targetSection) {
      targetSection.classList.add('active-view');
    }

    // Update Topbar Title if present
    const titles = {
      'dashboard': 'Dashboard',
      'transactions': 'Transaction History',
      'recurring': 'Recurring Transactions',
      'monthly-history': 'Monthly History',
      'savings-goals': 'Savings Goals'
    };
    if (topBarTitle) topBarTitle.textContent = titles[viewName] || 'CashFlow';

    // Refresh view content data
    refreshActiveView();
  }

  function refreshActiveView() {
    if (!currentUser) return;

    if (activeView === 'dashboard') {
      renderDashboard();
    } else if (activeView === 'transactions') {
      renderTransactionsTable();
    } else if (activeView === 'recurring') {
      renderRecurringTable();
    } else if (activeView === 'monthly-history') {
      populateMonthlyPickerOptions();
      renderMonthlyHistory();
    } else if (activeView === 'savings-goals') {
      renderSavingsGoalsPage();
    }
  }

  // Navigation shortcuts from dashboard
  if (btnGotoRecurring) {
    btnGotoRecurring.addEventListener('click', () => switchView('recurring'));
  }
  if (btnGotoTransactions) {
    btnGotoTransactions.addEventListener('click', () => switchView('transactions'));
  }

 
  // 4. DASHBOARD RENDERING
 

  function renderDashboard() {
    const transactions = StorageManager.getTransactions(currentUser.id);
    const recurringList = StorageManager.getRecurringExpenses(currentUser.id);

    // Compute KPI Totals
    let totalIncome = 0;
    let totalExpenses = 0;

    transactions.forEach(t => {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') {
        totalIncome += val;
      } else if (t.type === 'expense') {
        totalExpenses += val;
      }
    });

    const currentBalance = totalIncome - totalExpenses;

    document.getElementById('kpi-total-income').textContent = StorageManager.formatCurrency(totalIncome);
    document.getElementById('kpi-total-expenses').textContent = StorageManager.formatCurrency(totalExpenses);
    
    const balanceElem = document.getElementById('kpi-current-balance');
    balanceElem.textContent = StorageManager.formatCurrency(currentBalance);
    if (currentBalance < 0) {
      balanceElem.classList.add('text-danger');
    } else {
      balanceElem.classList.remove('text-danger');
    }

    // Update Fixed Monthly Salary Banner Status
    const salaryRule = recurringList.find(r => r.type === 'income' || r.name.toLowerCase().includes('salary'));
    const salaryStatusElem = document.getElementById('dashboard-salary-status');
    if (salaryStatusElem) {
      if (salaryRule && salaryRule.active) {
        const nextDate = StorageManager.formatDate(salaryRule.nextDueDate || salaryRule.startDate);
        salaryStatusElem.innerHTML = `<strong>Active:</strong> ${salaryRule.name} (${StorageManager.formatCurrency(salaryRule.amount)} / month) — Next credit on <strong>${nextDate}</strong>`;
      } else if (salaryRule && !salaryRule.active) {
        salaryStatusElem.innerHTML = `<strong>Disabled:</strong> Fixed monthly salary is currently paused (${salaryRule.name}: ${StorageManager.formatCurrency(salaryRule.amount)}).`;
      } else {
        salaryStatusElem.textContent = 'No fixed monthly salary configured. Click to automate your monthly income.';
      }
    }

    // Render Upcoming Recurring Expenses Widget
    renderUpcomingRecurringWidget(recurringList);

    // Render Recent Transactions (Top 5)
    renderRecentTransactionsWidget(transactions);

    // Render Dashboard 4-Chart Grid (matching reference design)
    ChartManager.renderCategoryChart('chart-category', transactions);
    ChartManager.renderMonthlyExpenseBarChart('chart-monthly-expense', transactions);
    ChartManager.renderIncomeVsExpenseChart('chart-income-vs-expense', transactions);
    ChartManager.renderSavingsTrendChart('chart-savings-trend', transactions);
  }

  function renderUpcomingRecurringWidget(recurringList) {
    const container = document.getElementById('dashboard-upcoming-list');
    container.innerHTML = '';

    const activeRules = recurringList.filter(r => r.active);
    if (activeRules.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="padding: 1.5rem 0;">
          <div class="empty-icon-squircle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
          </div>
          <div class="empty-title">No Active Recurring Transactions</div>
          <div class="empty-desc">Click "Add Recurring Transaction" to automate monthly income or bills.</div>
        </div>
      `;
      return;
    }

    // Sort by next due date ascending
    activeRules.sort((a, b) => new Date(a.nextDueDate || a.startDate) - new Date(b.nextDueDate || b.startDate));

    // Show top 4 upcoming
    const topUpcoming = activeRules.slice(0, 4);

    topUpcoming.forEach(item => {
      const isIncome = item.type === 'income';
      const dueDate = item.nextDueDate || item.startDate;
      const daysText = RecurringExpenseEngine.getDaysRemainingText(dueDate);

      let displayDays = daysText;
      if (isIncome) {
        displayDays = daysText
          .replace(/^Due in/, 'Credit in')
          .replace(/^Due today/, 'Credit today')
          .replace(/^Overdue by/, 'Overdue credit by');
      }

      const typeBadge = `<span class="badge ${isIncome ? 'badge-income' : 'badge-expense'}" style="margin-left: 0.35rem; font-size: 0.7rem; padding: 0.15rem 0.45rem;">${isIncome ? 'Income' : 'Expense'}</span>`;
      const amountClass = isIncome ? 'amount-income' : 'amount-expense';
      const amountSign = isIncome ? '+' : '-';
      const icon = isIncome ? '💰' : '⌛';
      const dueClass = isIncome ? 'upcoming-due-income' : 'upcoming-due';

      const div = document.createElement('div');
      div.className = `upcoming-item ${isIncome ? 'upcoming-item-income' : ''}`;
      div.innerHTML = `
        <div class="upcoming-info">
          <span class="upcoming-name">${escapeHTML(item.name)} ${typeBadge}</span>
          <span class="${dueClass}">${icon} ${displayDays} (${StorageManager.formatDate(dueDate)})</span>
        </div>
        <span class="upcoming-amount ${amountClass}">${amountSign}${StorageManager.formatCurrency(item.amount)}</span>
      `;
      container.appendChild(div);
    });
  }

  function renderRecentTransactionsWidget(transactions) {
    const tbody = document.getElementById('dashboard-recent-table');
    tbody.innerHTML = '';

    if (transactions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="4" style="text-align: center; color: var(--text-muted); padding: 2rem;">
            No transactions recorded yet. Add an income or expense to get started.
          </td>
        </tr>
      `;
      return;
    }

    // Sort descending by date
    const sorted = [...transactions].sort((a, b) => new Date(b.date) - new Date(a.date));
    const recent = sorted.slice(0, 5);

    recent.forEach(t => {
      const tr = document.createElement('tr');
      const amountClass = t.type === 'income' ? 'amount-income' : 'amount-expense';
      const amountSign = t.type === 'income' ? '+' : '-';

      tr.innerHTML = `
        <td>${StorageManager.formatDate(t.date)}</td>
        <td style="font-weight: 600;">${escapeHTML(t.name)}</td>
        <td><span class="badge ${t.type === 'income' ? 'badge-income' : 'badge-expense'}">${escapeHTML(t.category)}</span></td>
        <td class="${amountClass}">${amountSign}${StorageManager.formatCurrency(t.amount)}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  // 5. TRANSACTIONS HISTORY RENDERING & FILTERS
  

  function renderTransactionsTable() {
    const tbody = document.getElementById('transactions-table-body');
    tbody.innerHTML = '';

    let transactions = StorageManager.getTransactions(currentUser.id);

    // Apply Filter State
    const query = filterSearchInput.value.trim().toLowerCase();
    const typeFilter = filterTypeSelect.value;
    const catFilter = filterCategorySelect.value;
    const monthFilter = filterMonthSelect.value; // YYYY-MM

    if (query) {
      transactions = transactions.filter(t => 
        t.name.toLowerCase().includes(query) || 
        (t.description && t.description.toLowerCase().includes(query)) ||
        t.category.toLowerCase().includes(query)
      );
    }

    if (typeFilter !== 'all') {
      transactions = transactions.filter(t => t.type === typeFilter);
    }

    if (catFilter !== 'all') {
      transactions = transactions.filter(t => t.category === catFilter);
    }

    if (monthFilter) {
      transactions = transactions.filter(t => t.date && t.date.startsWith(monthFilter));
    }

    if (transactions.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-state">
            <div class="empty-icon-squircle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
            </div>
            <div class="empty-title">No transactions found</div>
            <div class="empty-desc">Try clearing filters or search query.</div>
          </td>
        </tr>
      `;
      return;
    }

    // Sort descending by date
    transactions.sort((a, b) => new Date(b.date) - new Date(a.date));

    transactions.forEach(t => {
      const tr = document.createElement('tr');
      const amountClass = t.type === 'income' ? 'amount-income' : 'amount-expense';
      const amountSign = t.type === 'income' ? '+' : '-';
      const typeBadge = getTypeBadgeHTML(t);

      const hasDesc = t.description && t.description !== '-';
      const descHTML = hasDesc ? escapeHTML(t.description) : '-';
      const descStyle = hasDesc ? 'color: var(--text-dark); font-weight: 500;' : 'color: var(--text-muted);';

      tr.innerHTML = `
        <td style="white-space: nowrap;">${StorageManager.formatDate(t.date)}</td>
        <td style="font-weight: 600;">${escapeHTML(t.name)}</td>
        <td>${escapeHTML(t.category)}</td>
        <td>${typeBadge}</td>
        <td class="${amountClass}">${amountSign}${StorageManager.formatCurrency(t.amount)}</td>
        <td style="${descStyle} font-size: 0.85rem;">${descHTML}</td>
        <td>
          <div class="table-actions" style="justify-content: flex-end;">
            <button class="btn-icon btn-edit-tx" data-id="${t.id}" title="Edit Transaction">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn-icon btn-icon-danger btn-delete-tx" data-id="${t.id}" title="Delete Transaction">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Attach Edit & Delete Listeners
    tbody.querySelectorAll('.btn-edit-tx').forEach(btn => {
      btn.addEventListener('click', () => {
        const txId = btn.getAttribute('data-id');
        openEditTransactionModal(txId);
      });
    });

    tbody.querySelectorAll('.btn-delete-tx').forEach(btn => {
      btn.addEventListener('click', () => {
        const txId = btn.getAttribute('data-id');
        promptDeleteTransaction(txId);
      });
    });
  }

  // Filter Listeners
  if (filterSearchInput) filterSearchInput.addEventListener('input', renderTransactionsTable);
  if (filterTypeSelect) filterTypeSelect.addEventListener('change', renderTransactionsTable);
  if (filterCategorySelect) filterCategorySelect.addEventListener('change', renderTransactionsTable);
  if (filterMonthSelect) filterMonthSelect.addEventListener('change', renderTransactionsTable);
  if (btnResetFilters) {
    btnResetFilters.addEventListener('click', () => {
      if (filterSearchInput) filterSearchInput.value = '';
      if (filterTypeSelect) filterTypeSelect.value = 'all';
      if (filterCategorySelect) filterCategorySelect.value = 'all';
      if (filterMonthSelect) filterMonthSelect.value = '';
      renderTransactionsTable();
    });
  }

 
  // 6. RECURRING EXPENSES TABLE RENDERING


  function renderRecurringTable() {
    const tbody = document.getElementById('recurring-table-body');
    tbody.innerHTML = '';

    const recurringList = StorageManager.getRecurringExpenses(currentUser.id);

    if (recurringList.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-state">
            <div class="empty-icon-squircle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17 2l4 4-4 4"></path><path d="M3 11v-1a4 4 0 0 1 4-4h14"></path><path d="M7 22l-4-4 4-4"></path><path d="M21 13v1a4 4 0 0 1-4 4H3"></path></svg>
            </div>
            <div class="empty-title">No Recurring Transactions Defined</div>
            <div class="empty-desc">Add monthly bills like room rent, subscriptions, or wifi bills to automate tracking.</div>
          </td>
        </tr>
      `;
      return;
    }

    recurringList.forEach(rule => {
      const tr = document.createElement('tr');
      const isIncome = rule.type === 'income';
      const statusBadge = rule.active 
        ? '<span class="badge badge-active">Active</span>' 
        : '<span class="badge badge-inactive">Disabled</span>';
      
      const typeBadge = `<span class="badge ${isIncome ? 'badge-income' : 'badge-expense'}">${isIncome ? 'Income' : 'Expense'}</span>`;
      const amountClass = isIncome ? 'amount-income' : 'amount-expense';
      const amountSign = isIncome ? '+' : '-';
      const dueInfo = StorageManager.formatDate(rule.nextDueDate || rule.startDate);

      const hasRuleDesc = rule.description && rule.description !== '-';
      const ruleDescHTML = hasRuleDesc ? escapeHTML(rule.description) : '-';
      const ruleDescStyle = hasRuleDesc ? 'color: var(--text-dark); font-weight: 500;' : 'color: var(--text-muted);';

      tr.innerHTML = `
        <td style="font-weight: 600;">
          ${escapeHTML(rule.name)} ${typeBadge}
        </td>
        <td class="${amountClass}">${amountSign}${StorageManager.formatCurrency(rule.amount)}</td>
        <td>${escapeHTML(rule.category)}</td>
        <td style="text-transform: capitalize;">${rule.frequency}</td>
        <td style="font-size: 0.85rem; font-weight: 600;">${dueInfo}</td>
        <td>${statusBadge}</td>
        <td style="${ruleDescStyle} font-size: 0.85rem;">${ruleDescHTML}</td>
        <td>
          <div class="table-actions" style="justify-content: flex-end;">
            <button class="btn-icon btn-toggle-rec" data-id="${rule.id}" title="${rule.active ? 'Disable' : 'Enable'} Recurring Transaction">
              ${rule.active 
                ? '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="4" width="4" height="16"></rect><rect x="14" y="4" width="4" height="16"></rect></svg>' 
                : '<svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" stroke="none"><polygon points="5 3 19 12 5 21 5 3"></polygon></svg>'}
            </button>
            <button class="btn-icon btn-edit-rec" data-id="${rule.id}" title="Edit Recurring Transaction">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn-icon btn-icon-danger btn-delete-rec" data-id="${rule.id}" title="Delete Recurring Transaction">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    });

    // Attach Toggle, Edit, Delete Listeners
    tbody.querySelectorAll('.btn-toggle-rec').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        toggleRecurringStatus(id);
      });
    });

    tbody.querySelectorAll('.btn-edit-rec').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        openEditRecurringModal(id);
      });
    });

    tbody.querySelectorAll('.btn-delete-rec').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = btn.getAttribute('data-id');
        promptDeleteRecurring(id);
      });
    });
  }

  function toggleRecurringStatus(id) {
    const list = StorageManager.getRecurringExpenses(currentUser.id);
    const rule = list.find(r => Number(r.id) === Number(id));
    if (rule) {
      const newStatus = !rule.active;
      StorageManager.updateRecurringExpense(id, { active: newStatus });
      showToast(`Recurring transaction '${rule.name}' ${newStatus ? 'activated' : 'disabled'}.`, 'info');
      renderRecurringTable();
      renderDashboard();
    }
  }

  // ==========================================
  // 7. MONTHLY HISTORY RENDERING
  // ==========================================

  function populateMonthlyPickerOptions() {
    const transactions = StorageManager.getTransactions(currentUser.id);
    const monthsSet = new Set();

    // Add current month always
    const currentMonthKey = getTodayYYYYMMDD().substring(0, 7);
    monthsSet.add(currentMonthKey);

    transactions.forEach(t => {
      if (t.date && t.date.length >= 7) {
        monthsSet.add(t.date.substring(0, 7));
      }
    });

    // Sort descending
    const sortedMonths = Array.from(monthsSet).sort((a, b) => b.localeCompare(a));

    const selectedVal = monthlyHistoryPicker.value || currentMonthKey;
    monthlyHistoryPicker.innerHTML = '';

    sortedMonths.forEach(mKey => {
      const option = document.createElement('option');
      option.value = mKey;
      option.textContent = formatYearMonthTitle(mKey);
      monthlyHistoryPicker.appendChild(option);
    });

    monthlyHistoryPicker.value = selectedVal;
  }

  function renderMonthlyHistory() {
    const selectedMonth = monthlyHistoryPicker.value || getTodayYYYYMMDD().substring(0, 7);
    document.getElementById('selected-month-title').textContent = formatYearMonthTitle(selectedMonth);

    const allTx = StorageManager.getTransactions(currentUser.id);
    const monthTx = allTx.filter(t => t.date && t.date.startsWith(selectedMonth));

    let mIncome = 0;
    let mExpense = 0;

    monthTx.forEach(t => {
      const val = Number(t.amount) || 0;
      if (t.type === 'income') mIncome += val;
      else if (t.type === 'expense') mExpense += val;
    });

    const mBalance = mIncome - mExpense;

    document.getElementById('monthly-income-val').textContent = StorageManager.formatCurrency(mIncome);
    document.getElementById('monthly-expense-val').textContent = StorageManager.formatCurrency(mExpense);
    document.getElementById('monthly-balance-val').textContent = StorageManager.formatCurrency(mBalance);

    const tbody = document.getElementById('monthly-history-table');
    tbody.innerHTML = '';

    if (monthTx.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="6" class="empty-state">
            <div class="empty-icon-squircle">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            </div>
            <div class="empty-title">No transactions recorded for ${formatYearMonthTitle(selectedMonth)}</div>
          </td>
        </tr>
      `;
      return;
    }

    // Sort chronologically
    monthTx.sort((a, b) => new Date(a.date) - new Date(b.date));

    monthTx.forEach(t => {
      const tr = document.createElement('tr');
      const amountClass = t.type === 'income' ? 'amount-income' : 'amount-expense';
      const amountSign = t.type === 'income' ? '+' : '-';
      const typeBadge = getTypeBadgeHTML(t);

      const hasHistDesc = t.description && t.description !== '-';
      const histDescHTML = hasHistDesc ? escapeHTML(t.description) : '-';
      const histDescStyle = hasHistDesc ? 'color: var(--text-dark); font-weight: 500;' : 'color: var(--text-muted);';

      tr.innerHTML = `
        <td>${StorageManager.formatDate(t.date)}</td>
        <td style="font-weight: 600;">${escapeHTML(t.name)}</td>
        <td>${escapeHTML(t.category)}</td>
        <td>${typeBadge}</td>
        <td class="${amountClass}">${amountSign}${StorageManager.formatCurrency(t.amount)}</td>
        <td style="${histDescStyle} font-size: 0.85rem;">${histDescHTML}</td>
      `;
      tbody.appendChild(tr);
    });
  }

  if (monthlyHistoryPicker) monthlyHistoryPicker.addEventListener('change', renderMonthlyHistory);

  // ==========================================
  // 8. MODALS & FORMS HANDLERS
  // ==========================================

  // Category select options initialization
  function populateCategorySelects() {
    // Transaction modal category dropdown depends on Income vs Expense
    updateTxCategoryDropdown();

    // Recurring modal category dropdown
    recCategorySelect.innerHTML = '';
    EXPENSE_CATEGORIES.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      recCategorySelect.appendChild(opt);
    });
  }

  function populateFilterCategorySelect() {
    filterCategorySelect.innerHTML = '<option value="all">All Categories</option>';
    const allCategories = Array.from(new Set([...EXPENSE_CATEGORIES, ...INCOME_SOURCES]));
    allCategories.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      filterCategorySelect.appendChild(opt);
    });
  }

  if (txTypeSelect) txTypeSelect.addEventListener('change', updateTxCategoryDropdown);

  function updateTxCategoryDropdown() {
    const type = txTypeSelect.value;
    txCategorySelect.innerHTML = '';

    const list = type === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES;
    list.forEach(item => {
      const opt = document.createElement('option');
      opt.value = item;
      opt.textContent = item;
      txCategorySelect.appendChild(opt);
    });
  }



  // Open Add Income Modal
  function openAddIncomeModal() {
    document.getElementById('modal-transaction-title').textContent = 'Add Income';
    formTransaction.reset();
    document.getElementById('tx-id').value = '';
    txTypeSelect.value = 'income';
    updateTxCategoryDropdown();
    document.getElementById('tx-date').value = getTodayYYYYMMDD();
    openModal('modal-transaction');
  }

  // Open Add Expense Modal
  function openAddExpenseModal() {
    document.getElementById('modal-transaction-title').textContent = 'Add Normal Expense';
    formTransaction.reset();
    document.getElementById('tx-id').value = '';
    txTypeSelect.value = 'expense';
    updateTxCategoryDropdown();
    document.getElementById('tx-date').value = getTodayYYYYMMDD();
    openModal('modal-transaction');
  }

  // Add buttons listeners
  if (btnGlobalAddIncome) btnGlobalAddIncome.addEventListener('click', openAddIncomeModal);
  if (btnGlobalAddExpense) btnGlobalAddExpense.addEventListener('click', openAddExpenseModal);
  if (btnAddIncomePage) btnAddIncomePage.addEventListener('click', openAddIncomeModal);
  if (btnAddExpensePage) btnAddExpensePage.addEventListener('click', openAddExpenseModal);

  // Open Edit Transaction Modal
  function openEditTransactionModal(id) {
    const list = StorageManager.getTransactions(currentUser.id);
    const item = list.find(t => Number(t.id) === Number(id));
    if (!item) return;

    document.getElementById('modal-transaction-title').textContent = 'Edit Transaction';
    document.getElementById('tx-id').value = item.id;
    txTypeSelect.value = item.type;
    updateTxCategoryDropdown();
    
    document.getElementById('tx-name').value = item.name;
    document.getElementById('tx-amount').value = item.amount;
    txCategorySelect.value = item.category;
    document.getElementById('tx-date').value = item.date;
    document.getElementById('tx-description').value = item.description || '';

    openModal('modal-transaction');
  }

  // Submit Transaction Form
  if (formTransaction) {
    formTransaction.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('tx-id').value;
    const type = txTypeSelect.value;
    const name = document.getElementById('tx-name').value.trim();
    const amount = Number(document.getElementById('tx-amount').value);
    const category = txCategorySelect.value;
    const date = document.getElementById('tx-date').value;
    const description = document.getElementById('tx-description').value.trim();

    if (!name || amount <= 0 || !date) {
      showToast('Please enter a valid name, amount greater than 0, and date.', 'error');
      return;
    }

    if (id) {
      // Update
      StorageManager.updateTransaction(id, { type, name, amount, category, date, description });
      showToast('Transaction updated successfully.', 'success');
    } else {
      // Save New
      StorageManager.saveTransaction({
        userId: currentUser.id,
        type,
        name,
        amount,
        category,
        date,
        description
      });
      showToast(`${type === 'income' ? 'Income' : 'Expense'} added successfully.`, 'success');
    }

    closeModal('modal-transaction');
    refreshActiveView();
  });
  }

  // Recurring modal type selector (Income vs Expense)
  const recTypeSelect = document.getElementById('rec-type');
  if (recTypeSelect) {
    recTypeSelect.addEventListener('change', () => {
      const type = recTypeSelect.value;
      recCategorySelect.innerHTML = '';
      const list = type === 'income' ? INCOME_SOURCES : EXPENSE_CATEGORIES;
      list.forEach(cat => {
        const opt = document.createElement('option');
        opt.value = cat;
        opt.textContent = cat;
        recCategorySelect.appendChild(opt);
      });
    });
  }

  // Fixed Salary Buttons
  const btnGlobalSalary = document.getElementById('btn-global-salary');
  const btnConfigureSalary = document.getElementById('btn-configure-salary');
  const formSalary = document.getElementById('form-salary');

  function openConfigureSalaryModal() {
    if (!currentUser) return;
    const list = StorageManager.getRecurringExpenses(currentUser.id);
    const existing = list.find(r => r.type === 'income' || r.name.toLowerCase().includes('salary'));

    if (existing) {
      document.getElementById('salary-rule-id').value = existing.id;
      document.getElementById('salary-title').value = existing.name;
      document.getElementById('salary-amount').value = existing.amount;
      document.getElementById('salary-category').value = existing.category || 'Salary';
      document.getElementById('salary-date').value = existing.nextDueDate || existing.startDate || getTodayYYYYMMDD();
      document.getElementById('salary-description').value = existing.description || '';
      document.getElementById('salary-active').checked = existing.active !== false;
    } else {
      document.getElementById('salary-rule-id').value = '';
      document.getElementById('salary-title').value = 'Monthly Salary';
      document.getElementById('salary-amount').value = '';
      document.getElementById('salary-category').value = 'Salary';
      document.getElementById('salary-date').value = getTodayYYYYMMDD();
      document.getElementById('salary-description').value = 'Fixed monthly job salary';
      document.getElementById('salary-active').checked = true;
    }

    openModal('modal-salary');
  }

  if (btnGlobalSalary) btnGlobalSalary.addEventListener('click', openConfigureSalaryModal);
  if (btnConfigureSalary) btnConfigureSalary.addEventListener('click', openConfigureSalaryModal);

  // Submit Fixed Salary Form
  if (formSalary) {
    formSalary.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('salary-rule-id').value;
      const title = document.getElementById('salary-title').value.trim();
      const amount = Number(document.getElementById('salary-amount').value);
      const category = document.getElementById('salary-category').value;
      const creditDate = document.getElementById('salary-date').value;
      const description = document.getElementById('salary-description').value.trim();
      const active = document.getElementById('salary-active').checked;

      if (!title || amount <= 0 || !creditDate) {
        showToast('Please enter a valid salary title, amount > 0, and credit date.', 'error');
        return;
      }

      const dueDay = new Date(creditDate).getDate() || 1;

      if (id) {
        // Update existing rule
        StorageManager.updateRecurringExpense(id, {
          type: 'income',
          name: title,
          amount: amount,
          category: category,
          frequency: 'monthly',
          dueDay: dueDay,
          startDate: creditDate,
          nextDueDate: creditDate,
          description: description,
          active: active
        });
        showToast('Fixed Monthly Salary updated successfully.', 'success');
      } else {
        // Save new rule
        StorageManager.saveRecurringExpense({
          userId: currentUser.id,
          type: 'income',
          name: title,
          amount: amount,
          category: category,
          frequency: 'monthly',
          dueDay: dueDay,
          startDate: creditDate,
          nextDueDate: creditDate,
          description: description,
          active: active
        });
        showToast('Fixed Monthly Salary configured successfully.', 'success');
      }

      closeModal('modal-salary');

      // Check if salary date is today/due immediately
      runRecurringCheck();
      refreshActiveView();
    });
  }

  // Open Add Recurring Expense Modal
  function openAddRecurringModal() {
    document.getElementById('modal-recurring-title').textContent = 'Add Recurring Transaction';
    formRecurring.reset();
    document.getElementById('rec-id').value = '';
    if (recTypeSelect) recTypeSelect.value = 'expense';
    recFrequencySelect.value = 'monthly';
    document.getElementById('rec-start-date').value = getTodayYYYYMMDD();
    document.getElementById('rec-active').checked = true;
    openModal('modal-recurring');
  }

  if (btnAddRecurring) btnAddRecurring.addEventListener('click', openAddRecurringModal);

  // Open Edit Recurring Modal
  function openEditRecurringModal(id) {
    const list = StorageManager.getRecurringExpenses(currentUser.id);
    const item = list.find(r => Number(r.id) === Number(id));
    if (!item) return;

    document.getElementById('modal-recurring-title').textContent = 'Edit Recurring Transaction';
    document.getElementById('rec-id').value = item.id;
    if (recTypeSelect) recTypeSelect.value = item.type || 'expense';
    document.getElementById('rec-name').value = item.name;
    document.getElementById('rec-amount').value = item.amount;
    
    // Update category list based on type
    const isIncome = item.type === 'income';
    recCategorySelect.innerHTML = '';
    const catList = isIncome ? INCOME_SOURCES : EXPENSE_CATEGORIES;
    catList.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = cat;
      opt.textContent = cat;
      recCategorySelect.appendChild(opt);
    });
    recCategorySelect.value = item.category || (isIncome ? 'Salary' : 'Other');

    recFrequencySelect.value = item.frequency || 'monthly';
    document.getElementById('rec-start-date').value = item.nextDueDate || item.startDate || getTodayYYYYMMDD();
    document.getElementById('rec-description').value = item.description || '';
    document.getElementById('rec-active').checked = item.active !== false;

    openModal('modal-recurring');
  }

  // Submit Recurring Form
  if (formRecurring) {
    formRecurring.addEventListener('submit', (e) => {
    e.preventDefault();
    const id = document.getElementById('rec-id').value;
    const type = recTypeSelect ? recTypeSelect.value : 'expense';
    const name = document.getElementById('rec-name').value.trim();
    const amount = Number(document.getElementById('rec-amount').value);
    const category = recCategorySelect.value;
    const frequency = recFrequencySelect.value;
    const startDate = document.getElementById('rec-start-date').value;
    const description = document.getElementById('rec-description').value.trim();
    const active = document.getElementById('rec-active').checked;

    if (!name || amount <= 0 || !startDate) {
      showToast('Please enter a valid name, amount greater than 0, and due date.', 'error');
      return;
    }

    // Automatically derive dueDay from the selected Due Date
    const dueDay = new Date(startDate).getDate() || 1;

    if (id) {
      // Update
      StorageManager.updateRecurringExpense(id, {
        type, name, amount, category, frequency, dueDay, startDate, nextDueDate: startDate, description, active
      });
      showToast('Recurring transaction updated.', 'success');
    } else {
      // Save New
      StorageManager.saveRecurringExpense({
        userId: currentUser.id,
        type,
        name,
        amount,
        category,
        frequency,
        dueDay,
        startDate,
        nextDueDate: startDate,
        description,
        active
      });
      showToast('Recurring transaction added.', 'success');
    }

    closeModal('modal-recurring');
    
    // Check if newly created/updated rule is due immediately
    runRecurringCheck();
    refreshActiveView();
  });
  }

  // ==========================================
  // SAVINGS GOALS MODULE HANDLERS
  // ==========================================

  const btnAddSavingsGoal = document.getElementById('btn-add-savings-goal');
  const formSavingsGoal = document.getElementById('form-savings-goal');
  const formSavingsDeposit = document.getElementById('form-savings-deposit');

  if (btnAddSavingsGoal) {
    btnAddSavingsGoal.addEventListener('click', openAddSavingsGoalModal);
  }

  function renderSavingsGoalsPage() {
    const goals = StorageManager.getSavingsGoals(currentUser.id);
    const container = document.getElementById('savings-goals-grid');
    if (!container) return;

    let totalSaved = 0;
    let totalTarget = 0;
    let completedCount = 0;

    goals.forEach(g => {
      const saved = Number(g.currentAmount) || 0;
      const target = Number(g.targetAmount) || 0;
      totalSaved += saved;
      totalTarget += target;
      if (saved >= target && target > 0) {
        completedCount++;
      }
    });

    document.getElementById('kpi-savings-total-saved').textContent = StorageManager.formatCurrency(totalSaved);
    document.getElementById('kpi-savings-total-target').textContent = StorageManager.formatCurrency(totalTarget);
    document.getElementById('kpi-savings-completed-count').textContent = completedCount;

    container.innerHTML = '';

    if (goals.length === 0) {
      container.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1; padding: 3rem 1.5rem;">
          <div class="empty-icon-squircle">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"></circle><circle cx="12" cy="12" r="6"></circle><circle cx="12" cy="12" r="2"></circle></svg>
          </div>
          <div class="empty-title">No Savings Goals Set Yet</div>
          <div class="empty-desc">Create your first savings goal to track big purchases, vacation funds, or emergency reserves.</div>
          <button class="btn btn-primary btn-sm" id="btn-empty-add-goal" style="margin-top: 1rem;">+ Create Savings Goal</button>
        </div>
      `;

      document.getElementById('btn-empty-add-goal')?.addEventListener('click', openAddSavingsGoalModal);
      return;
    }

    goals.forEach(g => {
      const saved = Number(g.currentAmount) || 0;
      const target = Number(g.targetAmount) || 1;
      const percent = Math.min(100, Math.round((saved / target) * 100));
      const remaining = Math.max(0, target - saved);

      const card = document.createElement('div');
      card.className = 'goal-card';
      card.innerHTML = `
        <div class="goal-card-header">
          <div class="goal-card-title-container">
            <div class="goal-icon-squircle">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="6"></circle>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
            </div>
            <div>
              <div class="goal-title">${escapeHTML(g.name)}</div>
              <div class="goal-subtitle">${escapeHTML(g.category || 'Goal')} ${g.targetDate ? '• Target: ' + StorageManager.formatDate(g.targetDate) : ''}</div>
            </div>
          </div>
          <div class="goal-percent-badge">${percent}%</div>
        </div>

        <div class="goal-progress-container">
          <div class="goal-progress-bar">
            <div class="goal-progress-fill" style="width: ${percent}%;"></div>
          </div>
          <div class="goal-progress-stats">
            <div><span style="color: var(--text-muted);">Saved:</span> <span class="goal-saved-val">${StorageManager.formatCurrency(saved)}</span> / ${StorageManager.formatCurrency(target)}</div>
            <div style="font-size: 0.8rem; color: var(--text-muted);">${remaining > 0 ? 'Left: ' + StorageManager.formatCurrency(remaining) : '🎉 Completed!'}</div>
          </div>
        </div>

        ${g.notes ? `<p style="font-size: 0.85rem; color: var(--text-muted); margin: 0; background: #f8fafc; padding: 0.5rem 0.75rem; border-radius: var(--radius-sm); border: 1px solid var(--border);">${escapeHTML(g.notes)}</p>` : ''}

        <div style="display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; margin-top: 0.25rem;">
          <button class="btn btn-success btn-sm btn-deposit-goal" data-id="${g.id}">+ Add Funds</button>
          <div style="display: flex; gap: 0.35rem;">
            <button class="btn-icon btn-edit-goal" data-id="${g.id}" title="Edit Goal">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
            </button>
            <button class="btn-icon btn-icon-danger btn-delete-goal" data-id="${g.id}" title="Delete Goal">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
            </button>
          </div>
        </div>
      `;

      container.appendChild(card);
    });

    container.querySelectorAll('.btn-deposit-goal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openDepositGoalModal(btn.getAttribute('data-id'));
      });
    });

    container.querySelectorAll('.btn-edit-goal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        openEditSavingsGoalModal(btn.getAttribute('data-id'));
      });
    });

    container.querySelectorAll('.btn-delete-goal').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.preventDefault();
        e.stopPropagation();
        promptDeleteSavingsGoal(btn.getAttribute('data-id'));
      });
    });
  }

  function openAddSavingsGoalModal() {
    formSavingsGoal.reset();
    document.getElementById('goal-id').value = '';
    document.getElementById('modal-savings-goal-title').textContent = 'Add Savings Goal';
    openModal('modal-savings-goal');
  }

  function openEditSavingsGoalModal(goalId) {
    const goals = StorageManager.getSavingsGoals(currentUser.id);
    const goal = goals.find(g => Number(g.id) === Number(goalId));
    if (!goal) return;

    document.getElementById('goal-id').value = goal.id;
    document.getElementById('goal-name').value = goal.name || '';
    document.getElementById('goal-target-amount').value = goal.targetAmount || '';
    document.getElementById('goal-target-date').value = goal.targetDate || '';
    document.getElementById('goal-category').value = goal.category || 'Emergency';
    document.getElementById('goal-notes').value = goal.notes || '';

    document.getElementById('modal-savings-goal-title').textContent = 'Edit Savings Goal';
    openModal('modal-savings-goal');
  }

  function openDepositGoalModal(goalId) {
    const goals = StorageManager.getSavingsGoals(currentUser.id);
    const goal = goals.find(g => Number(g.id) === Number(goalId));
    if (!goal) return;

    formSavingsDeposit.reset();
    document.getElementById('deposit-goal-id').value = goal.id;
    document.getElementById('deposit-goal-name-display').textContent = `${goal.name} (Current: ${StorageManager.formatCurrency(goal.currentAmount || 0)})`;

    openModal('modal-savings-deposit');
  }

  if (formSavingsGoal) {
    formSavingsGoal.addEventListener('submit', (e) => {
      e.preventDefault();
      const id = document.getElementById('goal-id').value;
      const name = document.getElementById('goal-name').value.trim();
      const targetAmount = parseFloat(document.getElementById('goal-target-amount').value);
      const targetDate = document.getElementById('goal-target-date').value;
      const category = document.getElementById('goal-category').value;
      const notes = document.getElementById('goal-notes').value.trim();

      if (!name || isNaN(targetAmount) || targetAmount <= 0) {
        showToast('Please enter a valid goal name and target amount.', 'error');
        return;
      }

      if (id) {
        StorageManager.updateSavingsGoal(id, { name, targetAmount, targetDate, category, notes });
        showToast('Savings goal updated successfully.', 'success');
      } else {
        StorageManager.saveSavingsGoal({ userId: currentUser.id, name, targetAmount, currentAmount: 0, targetDate, category, notes });
        showToast('New savings goal created!', 'success');
      }

      closeModal('modal-savings-goal');
      refreshActiveView();
    });
  }

  if (formSavingsDeposit) {
    formSavingsDeposit.addEventListener('submit', (e) => {
      e.preventDefault();
      const goalId = document.getElementById('deposit-goal-id').value;
      const amount = parseFloat(document.getElementById('deposit-amount').value);

      if (isNaN(amount) || amount <= 0) {
        showToast('Please enter a valid deposit amount.', 'error');
        return;
      }

      const updatedGoal = StorageManager.depositToSavingsGoal(goalId, amount);

      if (updatedGoal) {
        // Use user's notes for goal as transaction description if present
        const goalNotes = updatedGoal.notes || '';
        StorageManager.saveTransaction({
          userId: currentUser.id,
          type: 'expense',
          name: `Saving: ${updatedGoal.name}`,
          amount: amount,
          category: 'Savings',
          date: getTodayYYYYMMDD(),
          description: goalNotes
        });
      }

      showToast(`Added ${StorageManager.formatCurrency(amount)} to ${updatedGoal ? updatedGoal.name : 'Goal'}!`, 'success');
      closeModal('modal-savings-deposit');
      refreshActiveView();
    });
  }

  // Delete Prompt Handlers
  function promptDeleteTransaction(id) {
    deleteActionPayload = { type: 'transaction', id: id };
    document.getElementById('confirm-message').textContent = 'Are you sure you want to delete this transaction record? This action cannot be undone.';
    openModal('modal-confirm');
  }

  function promptDeleteRecurring(id) {
    deleteActionPayload = { type: 'recurring', id: id };
    document.getElementById('confirm-message').textContent = 'Are you sure you want to delete this recurring transaction? Future auto-generated transactions will stop.';
    openModal('modal-confirm');
  }

  function promptDeleteSavingsGoal(id) {
    deleteActionPayload = { type: 'savings-goal', id: id };
    document.getElementById('confirm-message').textContent = 'Are you sure you want to delete this savings goal?';
    openModal('modal-confirm');
  }

  if (btnConfirmDelete) {
    btnConfirmDelete.addEventListener('click', () => {
    if (!deleteActionPayload) return;

    if (deleteActionPayload.type === 'transaction') {
      StorageManager.deleteTransaction(deleteActionPayload.id);
      showToast('Transaction deleted successfully.', 'info');
    } else if (deleteActionPayload.type === 'recurring') {
      StorageManager.deleteRecurringExpense(deleteActionPayload.id);
      showToast('Recurring transaction deleted.', 'info');
    } else if (deleteActionPayload.type === 'savings-goal') {
      StorageManager.deleteSavingsGoal(deleteActionPayload.id);
      showToast('Savings goal deleted.', 'info');
    }

    closeModal('modal-confirm');
    deleteActionPayload = null;
    refreshActiveView();
  });
  }

  // ==========================================
  // 9. EXCEL EXPORT HANDLER
  // ==========================================

  const btnExcelTransactionsPage = document.getElementById('btn-excel-transactions-page');
  const handleExcelExport = () => {
    if (!currentUser) return;
    const transactions = StorageManager.getTransactions(currentUser.id);
    const success = ExcelExporter.exportExpensesToExcel(transactions, currentUser.name);
    if (success) {
      showToast('Downloaded expense history as Excel file.', 'success');
    }
  };

  if (btnGlobalExcel) btnGlobalExcel.addEventListener('click', handleExcelExport);
  if (btnExcelTransactionsPage) btnExcelTransactionsPage.addEventListener('click', handleExcelExport);

  // ==========================================
  // 10. MODAL & TOAST HELPERS
  // ==========================================

  function openModal(modalId) {
    const target = document.getElementById(modalId);
    if (target) target.classList.add('show');
  }

  function closeModal(modalId) {
    const target = document.getElementById(modalId);
    if (target) target.classList.remove('show');
  }

  // Modal close handlers
  document.addEventListener('click', (e) => {
    const closeBtn = e.target.closest('.close-modal-btn') || e.target.closest('.btn-close');
    if (closeBtn) {
      e.preventDefault();
      e.stopPropagation();
      const modalId = closeBtn.getAttribute('data-modal') || closeBtn.closest('.modal-backdrop')?.id;
      if (modalId) {
        closeModal(modalId);
      }
    }
  });

  // Close modal when clicking on backdrop
  document.querySelectorAll('.modal-backdrop').forEach(backdrop => {
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) {
        backdrop.classList.remove('show');
      }
    });
  });

  // Close open modals on Escape key press
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-backdrop.show').forEach(modal => {
        modal.classList.remove('show');
      });
    }
  });

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    const icon = type === 'success' ? '✅' : (type === 'error' ? '❌' : 'ℹ️');
    toast.innerHTML = `<span>${icon}</span><span>${escapeHTML(message)}</span>`;
    
    container.appendChild(toast);

    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(12px)';
      toast.style.transition = 'all 0.3s ease-out';
      setTimeout(() => toast.remove(), 300);
    }, 4000);
  }

  function getTodayYYYYMMDD() {
    return new Date().toISOString().split('T')[0];
  }

  function formatYearMonthTitle(yyyyMmStr) {
    if (!yyyyMmStr || yyyyMmStr.length < 7) return yyyyMmStr;
    const [year, month] = yyyyMmStr.split('-');
    const date = new Date(year, Number(month) - 1, 1);
    return date.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' });
  }

  function getTypeBadgeHTML(t) {
    const isSaving = t.category === 'Savings' || (t.name && t.name.toLowerCase().startsWith('saving'));
    if (isSaving) {
      return '<span class="badge badge-saving">Saving</span>';
    }
    if (t.isRecurring) {
      return '<span class="badge badge-recurring">Recurring</span>';
    }
    return `<span class="badge ${t.type === 'income' ? 'badge-income' : 'badge-expense'}">${t.type}</span>`;
  }

  function escapeHTML(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  // Kickstart App
  initApp();
});
