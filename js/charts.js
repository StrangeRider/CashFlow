/**
 * CashFlow - Chart Manager
 * Handles initializing and updating visual reporting charts on the dashboard using Chart.js.
 */

class ChartManager {
  static categoryChartInstance = null;
  static monthlyExpenseChartInstance = null;
  static incomeVsExpenseChartInstance = null;
  static savingsTrendChartInstance = null;

  /**
   * Returns array of the last 4 month keys YYYY-MM in ascending order
   */
  static getLast4MonthKeys() {
    const monthKeys = [];
    const now = new Date();
    for (let i = 3; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const year = d.getFullYear();
      const month = String(d.getMonth() + 1).padStart(2, '0');
      monthKeys.push(`${year}-${month}`);
    }
    return monthKeys;
  }

  /**
   * Helper to format YYYY-MM into short month string (e.g. "May", "Jun", "Jul", "Aug")
   */
  static formatMonthLabel(mKey) {
    const [year, month] = mKey.split('-');
    const d = new Date(Number(year), Number(month) - 1, 1);
    return d.toLocaleDateString('en-IN', { month: 'short' });
  }

  /**
   * 1. Render Category Breakdown Doughnut Chart (Chart on Left, Category & Amount List on Right)
   */
  static renderCategoryChart(canvasId, transactions) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    const legendContainer = document.getElementById('chart-category-legend');

    if (typeof Chart === 'undefined') return;

    const expenses = transactions.filter(t => t.type === 'expense');
    const categoryMap = {};
    let totalExpense = 0;

    expenses.forEach(t => {
      const cat = t.category || 'Other';
      const amt = Number(t.amount);
      categoryMap[cat] = (categoryMap[cat] || 0) + amt;
      totalExpense += amt;
    });

    const labels = Object.keys(categoryMap);
    const data = Object.values(categoryMap);

    if (this.categoryChartInstance) {
      this.categoryChartInstance.destroy();
      this.categoryChartInstance = null;
    }

    if (legendContainer) legendContainer.innerHTML = '';

    if (labels.length === 0) {
      if (legendContainer) {
        legendContainer.innerHTML = '<div style="color: var(--text-muted); font-size: 0.85rem; padding: 1rem 0;">No expense data recorded.</div>';
      }
      return;
    }

    const colors = [
      '#4f46e5', '#10b981', '#ef4444', '#f59e0b', '#0284c7',
      '#8b5cf6', '#ec4899', '#14b8a6', '#64748b', '#f97316'
    ];

    // Populate Right-side Category List in 2 Columns (Max 5 categories per column)
    if (legendContainer) {
      legendContainer.innerHTML = '';

      const col1 = document.createElement('div');
      col1.style.display = 'flex';
      col1.style.flexDirection = 'column';
      col1.style.gap = '0.6rem';
      col1.style.flex = '1';

      const col2 = document.createElement('div');
      col2.style.display = 'flex';
      col2.style.flexDirection = 'column';
      col2.style.gap = '0.6rem';
      col2.style.flex = '1';

      const createItem = (cat, idx) => {
        const color = colors[idx % colors.length];
        const val = categoryMap[cat];
        const item = document.createElement('div');
        item.className = 'legend-item';
        item.style.display = 'flex';
        item.style.alignItems = 'flex-start';
        item.style.gap = '0.4rem';
        item.innerHTML = `
          <span style="width: 10px; height: 10px; border-radius: 50%; background-color: ${color}; margin-top: 4px; flex-shrink: 0;"></span>
          <div>
            <div style="font-size: 0.8rem; font-weight: 600; color: var(--text-dark); line-height: 1.2;">${cat}</div>
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-muted); margin-top: 0.1rem;">₹${val.toLocaleString('en-IN')}</div>
          </div>
        `;
        return item;
      };

      labels.forEach((cat, idx) => {
        const item = createItem(cat, idx);
        if (idx < 5) {
          col1.appendChild(item);
        } else {
          col2.appendChild(item);
        }
      });

      const wrapper = document.createElement('div');
      wrapper.style.display = 'flex';
      wrapper.style.gap = '0.75rem';
      wrapper.style.width = '100%';

      wrapper.appendChild(col1);
      if (col2.children.length > 0) {
        wrapper.appendChild(col2);
      }

      legendContainer.appendChild(wrapper);
    }

    const ctx = canvas.getContext('2d');
    this.categoryChartInstance = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels: labels,
        datasets: [{
          data: data,
          backgroundColor: colors.slice(0, labels.length),
          borderWidth: 2,
          borderColor: '#ffffff'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '70%',
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` ${context.label}: ₹${(context.parsed || 0).toLocaleString('en-IN')}`;
              }
            }
          }
        }
      },
      plugins: [{
        id: 'centerText',
        beforeDraw: function(chart) {
          const { width, height, ctx } = chart;
          ctx.save();
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          
          ctx.font = '500 11px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          ctx.fillStyle = '#64748b';
          ctx.fillText('Total', width / 2, height / 2 - 10);
          
          ctx.font = '700 14px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
          ctx.fillStyle = '#0f172a';
          ctx.fillText('₹' + totalExpense.toLocaleString('en-IN'), width / 2, height / 2 + 10);
          ctx.restore();
        }
      }]
    });
  }

  /**
   * 2. Render Monthly Spending Bar Chart (Last 4 Months)
   */
  static renderMonthlyExpenseBarChart(canvasId, transactions) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (typeof Chart === 'undefined') return;

    const last4MonthKeys = this.getLast4MonthKeys();
    const expenses = transactions.filter(t => t.type === 'expense');

    const monthMap = {};
    expenses.forEach(t => {
      if (t.date && t.date.length >= 7) {
        const mKey = t.date.substring(0, 7);
        monthMap[mKey] = (monthMap[mKey] || 0) + Number(t.amount);
      }
    });

    const labels = last4MonthKeys.map(k => this.formatMonthLabel(k));
    const data = last4MonthKeys.map(k => monthMap[k] || 0);

    if (this.monthlyExpenseChartInstance) {
      this.monthlyExpenseChartInstance.destroy();
      this.monthlyExpenseChartInstance = null;
    }

    const ctx = canvas.getContext('2d');
    this.monthlyExpenseChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: 'Monthly Expense',
          data: data,
          backgroundColor: '#818cf8',
          borderRadius: 6,
          maxBarThickness: 38
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` Expense: ₹${(context.parsed.y || 0).toLocaleString('en-IN')}`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return '₹' + (value >= 1000 ? (value / 1000) + 'k' : value);
              }
            }
          }
        }
      }
    });
  }

  /**
   * 3. Render Income vs Expenses Side-by-Side Bar Chart (Last 4 Months)
   */
  static renderIncomeVsExpenseChart(canvasId, transactions) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (typeof Chart === 'undefined') return;

    const last4MonthKeys = this.getLast4MonthKeys();

    const incomeMap = {};
    const expenseMap = {};

    transactions.forEach(t => {
      if (t.date && t.date.length >= 7) {
        const mKey = t.date.substring(0, 7);
        const amt = Number(t.amount);
        if (t.type === 'income') {
          incomeMap[mKey] = (incomeMap[mKey] || 0) + amt;
        } else if (t.type === 'expense') {
          expenseMap[mKey] = (expenseMap[mKey] || 0) + amt;
        }
      }
    });

    const labels = last4MonthKeys.map(k => this.formatMonthLabel(k));
    const incomeData = last4MonthKeys.map(k => incomeMap[k] || 0);
    const expenseData = last4MonthKeys.map(k => expenseMap[k] || 0);

    if (this.incomeVsExpenseChartInstance) {
      this.incomeVsExpenseChartInstance.destroy();
      this.incomeVsExpenseChartInstance = null;
    }

    const ctx = canvas.getContext('2d');
    this.incomeVsExpenseChartInstance = new Chart(ctx, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [
          {
            label: 'Income',
            data: incomeData,
            backgroundColor: '#10b981',
            borderRadius: 6,
            maxBarThickness: 30
          },
          {
            label: 'Expenses',
            data: expenseData,
            backgroundColor: '#ef4444',
            borderRadius: 6,
            maxBarThickness: 30
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: 'top',
            align: 'end',
            labels: {
              boxWidth: 10,
              usePointStyle: true,
              font: { size: 12 }
            }
          },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` ${context.dataset.label}: ₹${(context.parsed.y || 0).toLocaleString('en-IN')}`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return '₹' + (value >= 1000 ? (value / 1000) + 'k' : value);
              }
            }
          }
        }
      }
    });
  }

  /**
   * 4. Render Savings Trend Line Chart (Last 4 Months)
   */
  static renderSavingsTrendChart(canvasId, transactions) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;

    if (typeof Chart === 'undefined') return;

    const last4MonthKeys = this.getLast4MonthKeys();

    const netMap = {};
    transactions.forEach(t => {
      if (t.date && t.date.length >= 7) {
        const mKey = t.date.substring(0, 7);
        const amt = Number(t.amount);
        if (t.type === 'income') {
          netMap[mKey] = (netMap[mKey] || 0) + amt;
        } else if (t.type === 'expense') {
          netMap[mKey] = (netMap[mKey] || 0) - amt;
        }
      }
    });

    const allSortedMonths = Array.from(new Set(transactions.map(t => t.date ? t.date.substring(0, 7) : null).filter(Boolean))).sort();

    const cumulativeMap = {};
    let running = 0;

    const fullMonthList = Array.from(new Set([...allSortedMonths, ...last4MonthKeys])).sort();

    fullMonthList.forEach(k => {
      running += (netMap[k] || 0);
      cumulativeMap[k] = Math.max(0, running);
    });

    const savingsData = last4MonthKeys.map(k => cumulativeMap[k] || 0);
    const labels = last4MonthKeys.map(k => this.formatMonthLabel(k));

    if (this.savingsTrendChartInstance) {
      this.savingsTrendChartInstance.destroy();
      this.savingsTrendChartInstance = null;
    }

    const ctx = canvas.getContext('2d');
    this.savingsTrendChartInstance = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Savings Trend',
          data: savingsData,
          borderColor: '#6366f1',
          backgroundColor: 'rgba(99, 102, 241, 0.15)',
          fill: true,
          tension: 0.4,
          pointRadius: 5,
          pointBackgroundColor: '#6366f1'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: function(context) {
                return ` Savings: ₹${(context.parsed.y || 0).toLocaleString('en-IN')}`;
              }
            }
          }
        },
        scales: {
          x: { grid: { display: false } },
          y: {
            beginAtZero: true,
            ticks: {
              callback: function(value) {
                return '₹' + (value >= 1000 ? (value / 1000) + 'k' : value);
              }
            }
          }
        }
      }
    });
  }
}
