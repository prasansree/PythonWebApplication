// Spendr - Simple Spending Tracker
// Full implementation for the HTML interface

// DOM elements
const typeSelect = document.getElementById('type');
const amountInput = document.getElementById('amount');
const categorySelect = document.getElementById('category');
const newCategoryInput = document.getElementById('newCategory');
const dateInput = document.getElementById('date');
const noteInput = document.getElementById('note');
const addBtn = document.getElementById('addBtn');
const updateBtn = document.getElementById('updateBtn');
const cancelEditBtn = document.getElementById('cancelEdit');
const clearAllBtn = document.getElementById('clearAll');
const txBody = document.getElementById('txBody');
const totalBalance = document.getElementById('totalBalance');
const totalIncome = document.getElementById('totalIncome');
const totalExpense = document.getElementById('totalExpense');
const filterCategory = document.getElementById('filterCategory');
const startDateInput = document.getElementById('startDate');
const endDateInput = document.getElementById('endDate');
const applyFilterBtn = document.getElementById('applyFilter');
const resetFilterBtn = document.getElementById('resetFilter');
const sampleDataBtn = document.getElementById('sampleData');
const exportCsvBtn = document.getElementById('exportCsv');
const exportJsonBtn = document.getElementById('exportJson');
const importJsonInput = document.getElementById('importJson');
const downloadCSVBtn = document.getElementById('downloadCSV');
const clearFilteredBtn = document.getElementById('clearFiltered');

// Data
const DEFAULT_INCOME = 5000;
const OPENING_CATEGORY = 'Opening balance';

// First run only: seed a default income so Income and Balance start at DEFAULT_INCOME
const isFirstRun = localStorage.getItem('spendr_transactions') === null;
let transactions = JSON.parse(localStorage.getItem('spendr_transactions')) || [];
let categories = JSON.parse(localStorage.getItem('spendr_categories')) || ['Food', 'Transportation', 'Entertainment', 'Bills', 'Shopping', 'Health', 'Other'];
if (isFirstRun) {
  if (!categories.includes(OPENING_CATEGORY)) categories.push(OPENING_CATEGORY);
  transactions.push({
    id: Date.now(),
    type: 'income',
    amount: DEFAULT_INCOME,
    category: OPENING_CATEGORY,
    date: new Date().toISOString().split('T')[0],
    note: 'Default income'
  });
  localStorage.setItem('spendr_transactions', JSON.stringify(transactions));
  localStorage.setItem('spendr_categories', JSON.stringify(categories));
}
let currentFilter = { category: 'all', startDate: '', endDate: '' };
let editingIndex = -1;

// Escape user-provided text before inserting it into HTML
function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}

// Initialize
function init() {
  dateInput.value = new Date().toISOString().split('T')[0];
  updateCategories();
  render();
}

// Save data to localStorage
function save() {
  localStorage.setItem('spendr_transactions', JSON.stringify(transactions));
  localStorage.setItem('spendr_categories', JSON.stringify(categories));
}

// Update category dropdowns
function updateCategories() {
  categorySelect.innerHTML = '';
  filterCategory.innerHTML = '<option value="all">All</option>';
  
  categories.forEach(cat => {
    const option1 = document.createElement('option');
    option1.value = cat;
    option1.textContent = cat;
    categorySelect.appendChild(option1);
    
    const option2 = document.createElement('option');
    option2.value = cat;
    option2.textContent = cat;
    filterCategory.appendChild(option2);
  });
}

// Add new category
function addCategory(name) {
  if (name && !categories.includes(name)) {
    categories.push(name);
    updateCategories();
    categorySelect.value = name;
    save();
  }
}

// Get filtered transactions
function getFilteredTransactions() {
  return transactions.filter(tx => {
    const matchesCategory = currentFilter.category === 'all' || tx.category === currentFilter.category;
    const matchesStartDate = !currentFilter.startDate || tx.date >= currentFilter.startDate;
    const matchesEndDate = !currentFilter.endDate || tx.date <= currentFilter.endDate;
    return matchesCategory && matchesStartDate && matchesEndDate;
  });
}

// Calculate totals
function calculateTotals() {
  const filtered = getFilteredTransactions();
  const income = filtered.filter(tx => tx.type === 'income').reduce((sum, tx) => sum + tx.amount, 0);
  const expense = filtered.filter(tx => tx.type === 'expense').reduce((sum, tx) => sum + tx.amount, 0);
  const balance = income - expense;
  
  totalBalance.textContent = `Balance: $${balance.toFixed(2)}`;
  totalBalance.className = `pill ${balance >= 0 ? 'positive' : 'negative'}`;
  totalIncome.textContent = `Income: $${income.toFixed(2)}`;
  totalExpense.textContent = `Expense: $${expense.toFixed(2)}`;
}

// Render transactions table
function renderTransactions() {
  const filtered = getFilteredTransactions();
  txBody.innerHTML = '';
  
  if (filtered.length === 0) {
    txBody.innerHTML = '<tr class="empty"><td colspan="5">No transactions match your filter.</td></tr>';
    return;
  }
  
  filtered.sort((a, b) => new Date(b.date) - new Date(a.date)).forEach((tx, index) => {
    const row = document.createElement('tr');
    const originalIndex = transactions.indexOf(tx);
    
    row.innerHTML = `
      <td>${new Date(tx.date).toLocaleDateString()}</td>
      <td>${escapeHtml(tx.category)}</td>
      <td>${escapeHtml(tx.note || '-')}</td>
      <td class="amount ${tx.type === 'income' ? 'positive' : 'negative'}" style="text-align:right">
        ${tx.type === 'income' ? '+' : '-'}$${tx.amount.toFixed(2)}
      </td>
      <td>
        <button class="ghost small" onclick="editTransaction(${originalIndex})">Edit</button>
        <button class="ghost small" onclick="deleteTransaction(${originalIndex})">Delete</button>
      </td>
    `;
    
    txBody.appendChild(row);
  });
}

// Render everything
function render() {
  renderTransactions();
  calculateTotals();
}

// Add transaction
function addTransaction() {
  const type = typeSelect.value;
  const amount = parseFloat(amountInput.value);
  let category = categorySelect.value;
  const date = dateInput.value;
  const note = noteInput.value.trim();
  const newCategory = newCategoryInput.value.trim();
  
  if (!amount || amount <= 0) {
    alert('Please enter a valid amount');
    return;
  }
  
  if (!category && !newCategory) {
    alert('Please select or create a category');
    return;
  }
  
  if (!date) {
    alert('Please select a date');
    return;
  }
  
  // Add new category if specified
  if (newCategory) {
    addCategory(newCategory);
    category = newCategory;
    newCategoryInput.value = '';
  }
  
  const transaction = {
    id: Date.now(),
    type,
    amount,
    category,
    date,
    note
  };
  
  if (editingIndex >= 0) {
    transactions[editingIndex] = transaction;
    exitEditMode();
  } else {
    transactions.push(transaction);
  }
  
  save();
  render();
  clearForm();
}

// Edit transaction
function editTransaction(index) {
  const tx = transactions[index];
  editingIndex = index;
  
  typeSelect.value = tx.type;
  amountInput.value = tx.amount;
  categorySelect.value = tx.category;
  dateInput.value = tx.date;
  noteInput.value = tx.note || '';
  
  addBtn.style.display = 'none';
  updateBtn.style.display = 'inline-block';
  cancelEditBtn.style.display = 'inline-block';
}

// Exit edit mode
function exitEditMode() {
  editingIndex = -1;
  addBtn.style.display = 'inline-block';
  updateBtn.style.display = 'none';
  cancelEditBtn.style.display = 'none';
}

// Delete transaction
function deleteTransaction(index) {
  if (confirm('Delete this transaction?')) {
    transactions.splice(index, 1);
    save();
    render();
  }
}

// Clear form
function clearForm() {
  amountInput.value = '';
  noteInput.value = '';
  newCategoryInput.value = '';
  dateInput.value = new Date().toISOString().split('T')[0];
}

// Apply filters
function applyFilter() {
  currentFilter.category = filterCategory.value;
  currentFilter.startDate = startDateInput.value;
  currentFilter.endDate = endDateInput.value;
  render();
}

// Reset filters
function resetFilter() {
  currentFilter = { category: 'all', startDate: '', endDate: '' };
  filterCategory.value = 'all';
  startDateInput.value = '';
  endDateInput.value = '';
  render();
}

// Load sample data
function loadSampleData() {
  if (confirm('This will add sample transactions. Continue?')) {
    const sampleTx = [
      { id: Date.now() + 1, type: 'expense', amount: 4.50, category: 'Food', date: new Date().toISOString().split('T')[0], note: 'Coffee' },
      { id: Date.now() + 2, type: 'expense', amount: 25.00, category: 'Transportation', date: new Date().toISOString().split('T')[0], note: 'Gas' },
      { id: Date.now() + 3, type: 'income', amount: 1500.00, category: 'Salary', date: new Date().toISOString().split('T')[0], note: 'Monthly salary' },
      { id: Date.now() + 4, type: 'expense', amount: 12.75, category: 'Food', date: new Date().toISOString().split('T')[0], note: 'Lunch' }
    ];
    transactions.push(...sampleTx);
    if (!categories.includes('Salary')) categories.push('Salary');
    updateCategories();
    save();
    render();
  }
}

// Export CSV
function exportCSV() {
  const filtered = getFilteredTransactions();
  if (filtered.length === 0) {
    alert('No data to export');
    return;
  }
  
  const csv = [
    'Date,Type,Category,Amount,Note',
    ...filtered.map(tx => `${tx.date},${tx.type},${tx.category},${tx.amount},"${tx.note || ''}"`)
  ].join('\n');
  
  downloadFile(csv, 'spendr-export.csv', 'text/csv');
}

// Export JSON
function exportJSON() {
  const data = { transactions, categories, exported: new Date().toISOString() };
  downloadFile(JSON.stringify(data, null, 2), 'spendr-export.json', 'application/json');
}

// Download file
function downloadFile(content, filename, type) {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

// Import JSON
function importJSON(event) {
  const file = event.target.files[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = function(e) {
    try {
      const data = JSON.parse(e.target.result);
      if (confirm('This will replace all current data. Continue?')) {
        transactions = data.transactions || [];
        categories = data.categories || categories;
        updateCategories();
        save();
        render();
        alert('Data imported successfully');
      }
    } catch (error) {
      alert('Invalid JSON file');
    }
  };
  reader.readAsText(file);
  event.target.value = '';
}

// Clear all data
function clearAllData() {
  if (confirm('Delete all transactions? This cannot be undone.')) {
    transactions = [];
    save();
    render();
  }
}

// Clear filtered transactions
function clearFiltered() {
  const filtered = getFilteredTransactions();
  if (filtered.length === 0) {
    alert('No filtered transactions to delete');
    return;
  }
  
  if (confirm(`Delete ${filtered.length} filtered transaction(s)? This cannot be undone.`)) {
    transactions = transactions.filter(tx => !filtered.includes(tx));
    save();
    render();
  }
}

// Event listeners
addBtn.addEventListener('click', addTransaction);
updateBtn.addEventListener('click', addTransaction);
cancelEditBtn.addEventListener('click', () => {
  exitEditMode();
  clearForm();
});
clearAllBtn.addEventListener('click', clearAllData);
applyFilterBtn.addEventListener('click', applyFilter);
resetFilterBtn.addEventListener('click', resetFilter);
sampleDataBtn.addEventListener('click', loadSampleData);
exportCsvBtn.addEventListener('click', exportCSV);
exportJsonBtn.addEventListener('click', exportJSON);
downloadCSVBtn.addEventListener('click', exportCSV);
clearFilteredBtn.addEventListener('click', clearFiltered);
importJsonInput.addEventListener('change', importJSON);

// Auto-add category when typing in new category field
newCategoryInput.addEventListener('keypress', (e) => {
  if (e.key === 'Enter') {
    const newCat = newCategoryInput.value.trim();
    if (newCat) {
      addCategory(newCat);
      newCategoryInput.value = '';
    }
  }
});

// Initialize app
init();
