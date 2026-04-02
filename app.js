const form = document.getElementById("transaction-form");
const typeInput = document.getElementById("type");
const amountInput = document.getElementById("amount");
const noteInput = document.getElementById("note");
const body = document.getElementById("transactions-body");
const clearAllButton = document.getElementById("clear-all");
const logoutButton = document.getElementById("logout-btn");

const loginScreen = document.getElementById("login-screen");
const appContainer = document.getElementById("app-container");
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginError = document.getElementById("login-error");
const bodyEl = document.body;

const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const totalInvestmentEl = document.getElementById("total-investment");
const balanceEl = document.getElementById("current-balance");

const STORAGE_KEY = "financial-transactions-v1";
const LOGIN_USERNAME = "amh_amir";
const LOGIN_PASSWORD = "07728465849";

const typeLabel = {
  income: "قبض",
  expense: "صرف",
  investment: "استثمار"
};

let transactions = [];
let isAuthenticated = false;
showLogin();
finishAuthCheck();

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (username === LOGIN_USERNAME && password === LOGIN_PASSWORD) {
    isAuthenticated = true;
    loginError.textContent = "";
    transactions = loadTransactions();
    showApp();
    renderAll();
    return;
  }

  loginError.textContent = "بيانات الدخول غير صحيحة.";
});

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isAuthenticated) {
    return;
  }

  const type = typeInput.value;
  const amount = Number(amountInput.value);
  const note = noteInput.value.trim();

  if (!amount || amount <= 0 || !note) {
    return;
  }

  const transaction = {
    id: crypto.randomUUID(),
    type,
    amount,
    note,
    createdAt: new Date().toISOString()
  };

  transactions.unshift(transaction);
  saveTransactions();
  renderAll();
  form.reset();
  typeInput.value = "income";
  amountInput.focus();
});

clearAllButton.addEventListener("click", () => {
  if (!isAuthenticated) {
    return;
  }
  if (!transactions.length) {
    return;
  }

  const confirmed = window.confirm("هل تريد حذف جميع العمليات؟");
  if (!confirmed) {
    return;
  }

  transactions = [];
  saveTransactions();
  renderAll();
});

logoutButton.addEventListener("click", () => {
  isAuthenticated = false;
  transactions = [];
  body.innerHTML = `
    <tr>
      <td colspan="5">لا توجد عمليات بعد.</td>
    </tr>
  `;
  resetSummary();
  showLogin();
  loginForm.reset();
});

body.addEventListener("click", (event) => {
  if (!isAuthenticated) {
    return;
  }
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }

  if (!target.matches("[data-delete-id]")) {
    return;
  }

  const id = target.getAttribute("data-delete-id");
  transactions = transactions.filter((item) => item.id !== id);
  saveTransactions();
  renderAll();
});

function renderAll() {
  renderTable();
  renderSummary();
}

function showLogin() {
  bodyEl.classList.add("login-active");
  loginScreen.classList.remove("hidden");
  loginScreen.style.display = "flex";
  loginScreen.setAttribute("aria-hidden", "false");
  appContainer.classList.add("hidden");
  appContainer.style.display = "none";
  appContainer.setAttribute("aria-hidden", "true");
}

function showApp() {
  bodyEl.classList.remove("login-active");
  loginScreen.classList.add("hidden");
  loginScreen.style.display = "none";
  loginScreen.setAttribute("aria-hidden", "true");
  appContainer.classList.remove("hidden");
  appContainer.style.display = "block";
  appContainer.setAttribute("aria-hidden", "false");
}

function finishAuthCheck() {
  bodyEl.classList.remove("auth-pending");
}

function resetSummary() {
  totalIncomeEl.textContent = "0";
  totalExpenseEl.textContent = "0";
  totalInvestmentEl.textContent = "0";
  balanceEl.textContent = "0";
}

function renderTable() {
  if (!transactions.length) {
    body.innerHTML = `
      <tr>
        <td colspan="5">لا توجد عمليات بعد.</td>
      </tr>
    `;
    return;
  }

  body.innerHTML = transactions
    .map((item) => {
      const date = new Date(item.createdAt).toLocaleDateString("ar-EG");
      const amount = formatNumber(item.amount);
      return `
        <tr>
          <td>${date}</td>
          <td><span class="badge ${item.type}">${typeLabel[item.type]}</span></td>
          <td>${amount}</td>
          <td>${escapeHtml(item.note)}</td>
          <td>
            <button class="delete-row" data-delete-id="${item.id}" type="button">حذف</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function renderSummary() {
  const totals = transactions.reduce(
    (acc, item) => {
      acc[item.type] += item.amount;
      return acc;
    },
    { income: 0, expense: 0, investment: 0 }
  );

  const balance = totals.income - totals.expense - totals.investment;

  totalIncomeEl.textContent = formatNumber(totals.income);
  totalExpenseEl.textContent = formatNumber(totals.expense);
  totalInvestmentEl.textContent = formatNumber(totals.investment);
  balanceEl.textContent = formatNumber(balance);
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        typeof item.type === "string" &&
        typeof item.amount === "number" &&
        typeof item.note === "string" &&
        typeof item.createdAt === "string"
    );
  } catch {
    return [];
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat("ar-EG").format(value);
}

function escapeHtml(text) {
  const map = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#039;"
  };
  return text.replace(/[&<>"']/g, (match) => map[match]);
}
