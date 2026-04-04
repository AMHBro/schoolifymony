const form = document.getElementById("transaction-form");
const amountInput = document.getElementById("amount");
const noteInput = document.getElementById("note");
const employeeIdSelect = document.getElementById("employee-id");
const tbody = document.getElementById("transactions-body");
const clearAllButton = document.getElementById("clear-all");
const logoutButton = document.getElementById("logout-btn");

const employeeForm = document.getElementById("employee-form");
const employeeNameInput = document.getElementById("employee-name");
const employeeRoleInput = document.getElementById("employee-role");
const employeesBody = document.getElementById("employees-body");

const loginScreen = document.getElementById("login-screen");
const appContainer = document.getElementById("app-container");
const loginForm = document.getElementById("login-form");
const usernameInput = document.getElementById("username");
const passwordInput = document.getElementById("password");
const loginError = document.getElementById("login-error");
const bodyEl = document.body;

const totalIncomeEl = document.getElementById("total-income");
const totalExpenseEl = document.getElementById("total-expense");
const balanceEl = document.getElementById("current-balance");
const balanceSummaryCard = document.getElementById("balance-summary-card");
const formulaDetailEl = document.getElementById("formula-detail");
const fundBreakdownEl = document.getElementById("fund-breakdown");

const openTreasuryBtn = document.getElementById("open-treasury");
const openEmployeesBtn = document.getElementById("open-employees");
const backFromTreasuryBtn = document.getElementById("back-from-treasury");
const backFromEmployeesBtn = document.getElementById("back-from-employees");
const tabButtons = document.querySelectorAll(".tab[data-filter]");

const STORAGE_KEY = "financial-transactions-v1";
const EMPLOYEES_STORAGE_KEY = "financial-employees-v1";
/** بعد هذا الإصدار: payment = قبض (يدخل)، receipt = صرف (يخرج) — يتوافق مع الترحيل القديم */
const STORAGE_SCHEMA_VERSION_KEY = "financial-schema-version";
const STORAGE_SCHEMA_VERSION = 3;
const LOGIN_USERNAME = "amh_amir";
const LOGIN_PASSWORD = "07728465849";

const typeLabel = {
  payment: "قبض",
  receipt: "صرف"
};

let transactions = [];
let employees = [];
let isAuthenticated = false;
let tableFilter = "all";

showLogin();
finishAuthCheck();

openTreasuryBtn.addEventListener("click", () => showPage("treasury"));
openEmployeesBtn.addEventListener("click", () => showPage("employees"));
backFromTreasuryBtn.addEventListener("click", () => showPage("home"));
backFromEmployeesBtn.addEventListener("click", () => showPage("home"));

tabButtons.forEach((btn) => {
  btn.addEventListener("click", () => {
    const filter = btn.getAttribute("data-filter");
    if (!filter) {
      return;
    }
    tableFilter = filter;
    tabButtons.forEach((b) => {
      const active = b === btn;
      b.classList.toggle("active", active);
      b.setAttribute("aria-selected", active ? "true" : "false");
    });
    renderTable();
  });
});

loginForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const username = usernameInput.value.trim();
  const password = passwordInput.value;

  if (username === LOGIN_USERNAME && password === LOGIN_PASSWORD) {
    isAuthenticated = true;
    loginError.textContent = "";
    transactions = loadTransactions();
    employees = loadEmployees();
    showApp();
    showPage("home");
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

  const type = getTransactionType();
  const amount = Number(amountInput.value);
  const note = noteInput.value.trim();

  if (!Number.isFinite(amount) || amount <= 0 || !note) {
    return;
  }

  const rawEmpId = employeeIdSelect.value.trim();
  const employeeId = rawEmpId || null;

  const transaction = {
    id: crypto.randomUUID(),
    type,
    amount,
    note,
    employeeId,
    createdAt: new Date().toISOString()
  };

  transactions.unshift(transaction);
  saveTransactions();
  renderAll();
  form.reset();
  setTransactionType("receipt");
  employeeIdSelect.value = "";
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

employeeForm.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!isAuthenticated) {
    return;
  }

  const name = employeeNameInput.value.trim();
  const role = employeeRoleInput.value.trim();
  if (!name) {
    return;
  }

  employees.push({
    id: crypto.randomUUID(),
    name,
    role: role || "",
    createdAt: new Date().toISOString()
  });
  saveEmployees();
  employeeForm.reset();
  renderEmployeesTable();
  fillEmployeeSelect();
});

employeesBody.addEventListener("click", (event) => {
  if (!isAuthenticated) {
    return;
  }
  const target = event.target;
  if (!(target instanceof HTMLElement)) {
    return;
  }
  if (!target.matches("[data-delete-employee]")) {
    return;
  }
  const id = target.getAttribute("data-delete-employee");
  if (!id) {
    return;
  }
  unlinkEmployeeFromTransactions(id);
  employees = employees.filter((e) => e.id !== id);
  saveEmployees();
  renderEmployeesTable();
  fillEmployeeSelect();
  renderAll();
});

logoutButton.addEventListener("click", () => {
  isAuthenticated = false;
  transactions = [];
  employees = [];
  tableFilter = "all";
  tabButtons.forEach((b) => {
    const isAll = b.getAttribute("data-filter") === "all";
    b.classList.toggle("active", isAll);
    b.setAttribute("aria-selected", isAll ? "true" : "false");
  });
  tbody.innerHTML = `
    <tr>
      <td colspan="6">لا توجد عمليات بعد.</td>
    </tr>
  `;
  resetSummary();
  showPage("home");
  showLogin();
  loginForm.reset();
});

tbody.addEventListener("click", (event) => {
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
  renderSummary();
  renderTable();
  renderEmployeesTable();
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

function showPage(name) {
  const home = document.getElementById("page-home");
  const treasury = document.getElementById("page-treasury");
  const employees = document.getElementById("page-employees");
  const sub = document.getElementById("app-subtitle");

  home.classList.remove("active");
  treasury.classList.remove("active");
  employees.classList.remove("active");

  if (name === "treasury") {
    treasury.classList.add("active");
    sub.textContent = "الصندوق — المدخلات والصرفيات";
    fillEmployeeSelect();
  } else if (name === "employees") {
    employees.classList.add("active");
    sub.textContent = "الموظفين — الحسابات المرتبطة";
    renderEmployeesTable();
    fillEmployeeSelect();
  } else {
    home.classList.add("active");
    sub.textContent = "القائمة الرئيسية";
  }
}

function finishAuthCheck() {
  bodyEl.classList.remove("auth-pending");
}

function getTransactionType() {
  const el = document.querySelector('input[name="tx-type"]:checked');
  const v = el && el.value;
  if (v === "payment" || v === "receipt") {
    return v;
  }
  return "receipt";
}

function setTransactionType(value) {
  const allowed = new Set(["payment", "receipt"]);
  const v = allowed.has(value) ? value : "receipt";
  const input = document.querySelector(`input[name="tx-type"][value="${v}"]`);
  if (input) {
    input.checked = true;
  }
}

function resetSummary() {
  totalIncomeEl.textContent = "0";
  totalExpenseEl.textContent = "0";
  balanceEl.textContent = "0";
  formulaDetailEl.textContent = "";
  if (fundBreakdownEl) {
    fundBreakdownEl.textContent = "";
  }
}

/**
 * حساب موحّد:
 * - الرصيد الحالي = مجموع القبض − مجموع الصرف (المصروفات تُطرح من الرصيد).
 */
function computeLedgerTotals(list) {
  let income = 0;
  let expense = 0;

  for (const item of list) {
    const raw = item && typeof item.amount === "number" ? item.amount : Number(item?.amount);
    const amt = Number.isFinite(raw) && raw > 0 ? raw : 0;
    if (item.type === "payment") {
      income += amt;
    } else if (item.type === "receipt") {
      expense += amt;
    }
  }

  const balance = income - expense;

  return { income, expense, balance };
}

function renderSummary() {
  const { income, expense, balance } = computeLedgerTotals(transactions);

  totalIncomeEl.textContent = formatNumber(income);
  totalExpenseEl.textContent = formatNumber(expense);
  balanceEl.textContent = formatBalance(balance);
  if (balanceSummaryCard) {
    balanceSummaryCard.classList.toggle("is-deficit", balance < 0);
    balanceSummaryCard.classList.toggle("is-surplus", balance > 0);
  }

  if (fundBreakdownEl) {
    fundBreakdownEl.innerHTML = `
      <strong>الرصيد الحالي</strong> = القبض <strong>${formatNumber(income)}</strong>
      − المصروفات <strong>${formatNumber(expense)}</strong>
      = <strong>${formatBalance(balance)}</strong>.
    `.replace(/\s+/g, " ");
  }

  formulaDetailEl.textContent = `${formatNumber(income)} − ${formatNumber(expense)} = ${formatBalance(
    balance
  )}`;
}

function filteredTransactions() {
  if (tableFilter === "all") {
    return transactions;
  }
  return transactions.filter((item) => item.type === tableFilter);
}

function renderTable() {
  const rows = filteredTransactions();

  if (!rows.length) {
    tbody.innerHTML = `
      <tr>
        <td colspan="6">لا توجد عمليات في هذا العرض.</td>
      </tr>
    `;
    return;
  }

  tbody.innerHTML = rows
    .map((item) => {
      const date = new Date(item.createdAt).toLocaleDateString("ar-EG");
      const amount = formatNumber(item.amount);
      const empLabel = item.employeeId
        ? escapeHtml(getEmployeeDisplayName(item.employeeId))
        : "—";
      return `
        <tr>
          <td>${date}</td>
          <td><span class="badge ${item.type}">${typeLabel[item.type] ?? item.type}</span></td>
          <td>${amount}</td>
          <td>${empLabel}</td>
          <td>${escapeHtml(item.note)}</td>
          <td>
            <button class="delete-row" data-delete-id="${item.id}" type="button">حذف</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

function saveTransactions() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(transactions));
}

function saveEmployees() {
  localStorage.setItem(EMPLOYEES_STORAGE_KEY, JSON.stringify(employees));
}

function loadEmployees() {
  try {
    const raw = localStorage.getItem(EMPLOYEES_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.filter(
      (e) =>
        e &&
        typeof e.id === "string" &&
        typeof e.name === "string" &&
        typeof e.createdAt === "string" &&
        (e.role === undefined || typeof e.role === "string")
    );
  } catch {
    return [];
  }
}

function getEmployeeDisplayName(employeeId) {
  const emp = employees.find((e) => e.id === employeeId);
  return emp ? emp.name : "موظف محذوف";
}

function fillEmployeeSelect() {
  if (!employeeIdSelect) {
    return;
  }
  const previous = employeeIdSelect.value;
  employeeIdSelect.innerHTML = '<option value="">— بدون ربط —</option>';
  const sorted = [...employees].sort((a, b) => a.name.localeCompare(b.name, "ar"));
  for (const emp of sorted) {
    const opt = document.createElement("option");
    opt.value = emp.id;
    opt.textContent = emp.role ? `${emp.name} (${emp.role})` : emp.name;
    employeeIdSelect.appendChild(opt);
  }
  if (previous && sorted.some((e) => e.id === previous)) {
    employeeIdSelect.value = previous;
  } else {
    employeeIdSelect.value = "";
  }
}

function computeEmployeeTotals(employeeId) {
  let payment = 0;
  let receipt = 0;
  let count = 0;
  for (const item of transactions) {
    if (item.employeeId !== employeeId) {
      continue;
    }
    count += 1;
    const raw = typeof item.amount === "number" ? item.amount : Number(item.amount);
    const amt = Number.isFinite(raw) && raw > 0 ? raw : 0;
    if (item.type === "payment") {
      payment += amt;
    } else if (item.type === "receipt") {
      receipt += amt;
    }
  }
  return { payment, receipt, count };
}

function unlinkEmployeeFromTransactions(employeeId) {
  let changed = false;
  transactions = transactions.map((tx) => {
    if (tx.employeeId === employeeId) {
      changed = true;
      return { ...tx, employeeId: null };
    }
    return tx;
  });
  if (changed) {
    saveTransactions();
  }
}

function renderEmployeesTable() {
  if (!employeesBody) {
    return;
  }
  if (!employees.length) {
    employeesBody.innerHTML = `
      <tr>
        <td colspan="6">لا يوجد موظفون بعد. أضف موظفاً من النموذج أعلاه ثم اربطه من صفحة الصندوق عند حفظ العملية.</td>
      </tr>
    `;
    return;
  }

  employeesBody.innerHTML = employees
    .map((emp) => {
      const { payment, receipt, count } = computeEmployeeTotals(emp.id);
      return `
        <tr>
          <td><strong>${escapeHtml(emp.name)}</strong></td>
          <td>${emp.role ? escapeHtml(emp.role) : "—"}</td>
          <td>${formatNumber(count)}</td>
          <td>${formatNumber(payment)}</td>
          <td>${formatNumber(receipt)}</td>
          <td>
            <button class="delete-row" type="button" data-delete-employee="${emp.id}">حذف</button>
          </td>
        </tr>
      `;
    })
    .join("");
}

/**
 * ترحيل لمرة واحدة إلى المخطط v3:
 * - قبض (داخل الصندوق) = payment
 * - صرف (خارج الصندوق) = receipt
 *
 * القديم: income/expense، أو receipt/payment حيث كان receipt = قبض و payment = صرف (معكوس عن الأسماء الإنجليزية الاعتيادية).
 */
function migrateSchemaV3(list) {
  const hasLegacyIncomeExpense = list.some(
    (item) => item && (item.type === "income" || item.type === "expense")
  );
  if (hasLegacyIncomeExpense) {
    return list.map((item) => {
      if (!item || typeof item.type !== "string") {
        return item;
      }
      if (item.type === "income") {
        return { ...item, type: "payment" };
      }
      if (item.type === "expense") {
        return { ...item, type: "receipt" };
      }
      return item;
    });
  }
  return list.map((item) => {
    if (!item || typeof item.type !== "string") {
      return item;
    }
    if (item.type === "receipt") {
      return { ...item, type: "payment" };
    }
    if (item.type === "payment") {
      return { ...item, type: "receipt" };
    }
    return item;
  });
}

/** إلغاء نوع الاستثمار: تحويل السجلات القديمة إلى قبض حتى لا تُفقد المبالغ */
function mergeInvestmentIntoPayment(list) {
  let changed = false;
  const next = list.map((item) => {
    if (item && item.type === "investment") {
      changed = true;
      return { ...item, type: "payment" };
    }
    return item;
  });
  return { list: next, changed };
}

function loadTransactions() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      if (!localStorage.getItem(STORAGE_SCHEMA_VERSION_KEY)) {
        localStorage.setItem(STORAGE_SCHEMA_VERSION_KEY, String(STORAGE_SCHEMA_VERSION));
      }
      return [];
    }
    let parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    const ver = parseInt(localStorage.getItem(STORAGE_SCHEMA_VERSION_KEY) || "0", 10);
    if (ver < STORAGE_SCHEMA_VERSION) {
      parsed = migrateSchemaV3(parsed);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
      localStorage.setItem(STORAGE_SCHEMA_VERSION_KEY, String(STORAGE_SCHEMA_VERSION));
    }
    const invMerge = mergeInvestmentIntoPayment(parsed);
    parsed = invMerge.list;
    if (invMerge.changed) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
    }
    return parsed.filter(
      (item) =>
        item &&
        typeof item.id === "string" &&
        (item.type === "receipt" || item.type === "payment") &&
        typeof item.amount === "number" &&
        typeof item.note === "string" &&
        typeof item.createdAt === "string" &&
        (item.employeeId == null ||
          item.employeeId === undefined ||
          (typeof item.employeeId === "string" && item.employeeId.length > 0))
    );
  } catch {
    return [];
  }
}

function formatNumber(value) {
  return new Intl.NumberFormat("ar-EG").format(value);
}

function formatBalance(value) {
  return new Intl.NumberFormat("ar-EG-u-nu-latn", { signDisplay: "exceptZero" }).format(value);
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
