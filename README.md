# CashFlow - Your Finance Buddy

CashFlow is a modern, responsive, client-side personal finance and expense tracking web application. It helps users manage income, expenses, savings goals, and recurring transactions while providing clear financial insights through an interactive dashboard.

A modern, responsive, client-side personal finance and expense tracking web application built with **HTML5**, **Vanilla CSS3**, **JavaScript (ES6)**, **Chart.js**, and **SheetJS**.

![CashFlow Screenshot](assets/home_page.png)

---

## Features

### 1. Recurring Transactions(Most Important Feature)

CashFlow can automatically manage regular income and expenses so users do not have to repeatedly enter the same transactions.

Users can create recurring rules for items such as:
- Rent
- Subscriptions
- Utility bills
- Salary
- Stipends
- Other regular income or expenses

Recurring rules can be enabled or disabled whenever required. When the application is launched, CashFlow checks active recurring rules and automatically creates transactions that are due.

This feature helps keep financial records up to date while reducing repetitive data entry.

### 2. Financial Dashboard

The dashboard gives users a quick overview of their current financial position.

It displays:
- Total income
- Total expenses
- Current net balance
- Total savings

The dashboard also provides interactive visual analytics section with multiple charts:

- **Expense Breakdown:** Displays expenses by category using a donut chart.
- **Monthly Spending:** Shows spending trends across different months using a bar chart.
- **Income vs Expenses:** Compares income and expenses over time.
- **Savings Trend:** Shows changes in savings over time using a line chart.

### 3. Savings Goals

Users can create personal savings goals for items such as a new phone, laptop, education, travel, or an emergency fund.

Users can add money to a goal with a single action. The contribution updates the goal progress and is recorded as a dedicated saving transaction.

### 4. Transaction Management

CashFlow provides a complete transaction management system for recording financial activity.

Users can add and manage:
- Income
- Expenses
- Savings

Transactions can be organized using categories and descriptions.
The transaction list supports:
- Search
- Transaction type filtering
- Category filtering
- Month filtering
- Editing existing transactions


### 5. Excel Export

CashFlow allows users to export their transaction history to an Excel spreadsheet.

The exported file contains the following columns:
1. Name
2. Type
3. Category
4. Amount
5. Date
6. Description

The spreadsheet also includes summary rows for:
- TOTAL INCOME
- TOTAL EXPENSE
- TOTAL SAVINGS

This provides an easy way to keep a separate copy of financial records or perform additional analysis.

### 6. User Authentication and Data Persistence

CashFlow includes client-side registration and login functionality using the browser's LocalStorage API.

Financial information is maintained separately for each account, including:
- Transactions
- Recurring transaction rules
- Savings goals
- User information

Since the application uses browser-based storage, the core application does not require a backend server.

---

##  Technology Stack

| Component | Technology |
| :--- | :--- |
| **Structure** | Semantic HTML5 |
| **Styling** | Vanilla CSS3 |
| **Logic & State** | Vanilla JavaScript |
| **Data Storage** | Browser `LocalStorage` API |
| **Data Visualization** | [Chart.js](https://www.chartjs.org/) |
| **Excel Exporting** | [SheetJS (xlsx)](https://sheetjs.com/) |

---

