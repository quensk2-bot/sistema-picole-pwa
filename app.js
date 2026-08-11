const STORAGE_KEY = "picole_app_v1";
const SETTINGS_KEY = "picole_app_settings_v1";
const APP_VERSION = "v3.4.1";
const BRAND_NAME = "Delícia da Ziany";
const BRAND_PHONE = "65 8467-9634";
const BRAND_ART_PATH = "assets/branding/delicia-da-ziany.png";
const BACKUP_SCHEMA_VERSION = 1;
const BACKUP_MAX_BYTES = 2 * 1024 * 1024;
const AUTO_BACKUP_DELAY_MS = 45000;

const initialState = {
  ingredients: [],
  recipes: [],
  productions: [],
  productsStock: [],
  financialEntries: [],
  sales: [],
  receivables: [],
  payables: [],
  stockAdjustments: [],
  losses: [],
  financialCycles: [],
  currentFinancialCycleId: null,
  backupInfo: {
    lastExportAt: null,
    recordsCount: 0,
    fileSizeBytes: 0
  },
  backupSync: {
    deviceId: "",
    lastLocalChangeAt: null,
    lastSuccessfulBackupAt: null,
    lastBackupHash: "",
    pending: false,
    status: "idle",
    lastAttemptAt: null,
    lastSizeBytes: 0,
    lastError: null
  }
};

const units = {
  g: { group: "mass", factor: 1 },
  kg: { group: "mass", factor: 1000 },
  ml: { group: "volume", factor: 1 },
  l: { group: "volume", factor: 1000 },
  un: { group: "unit", factor: 1 }
};

let state = loadState();
let settings = loadSettings();
let currentRecipeItems = [];
let promoPhotoUrl = "";
let promoPhotoFile = null;
let deferredInstallPrompt = null;
let backupDebounceTimer = null;
let suppressBackupAutoMark = false;
let lastLayoutWidth = window.innerWidth;
let backupSession = {
  authenticated: false,
  expiresAt: null,
  repoStatus: "nao_configurado",
  repoVisibility: "desconhecido"
};

const el = {
  views: document.querySelectorAll(".view"),
  tabs: document.querySelectorAll(".tab"),
  toast: document.getElementById("toast"),
  appVersionIndicator: document.getElementById("app-version-indicator"),

  installApp: document.getElementById("install-app"),
  updateApp: document.getElementById("update-app"),

  painelCards: document.getElementById("painel-cards"),
  lowStockList: document.getElementById("low-stock-list"),
  lowFlavorStockList: document.getElementById("low-flavor-stock-list"),
  recentSalesList: document.getElementById("recent-sales-list"),
  recentProductionList: document.getElementById("recent-production-list"),
  receivablesSummaryList: document.getElementById("receivables-summary-list"),
  payablesAlertsList: document.getElementById("payables-alerts-list"),

  ingredientForm: document.getElementById("ingredient-form"),
  ingredientId: document.getElementById("ingredient-id"),
  ingredientName: document.getElementById("ingredient-name"),
  ingredientBaseUnit: document.getElementById("ingredient-base-unit"),
  ingredientMin: document.getElementById("ingredient-min"),
  ingredientPackQty: document.getElementById("ingredient-pack-qty"),
  ingredientPackUnit: document.getElementById("ingredient-pack-unit"),
  ingredientPackCount: document.getElementById("ingredient-pack-count"),
  ingredientTotalPaid: document.getElementById("ingredient-total-paid"),
  ingredientPaymentMethod: document.getElementById("ingredient-payment-method"),
  ingredientSupplier: document.getElementById("ingredient-supplier"),
  ingredientDueDate: document.getElementById("ingredient-due-date"),
  ingredientNote: document.getElementById("ingredient-note"),
  ingredientDate: document.getElementById("ingredient-date"),
  ingredientCancel: document.getElementById("ingredient-cancel"),
  ingredientClear: document.getElementById("ingredient-clear"),
  ingredientsTableWrap: document.getElementById("ingredients-table-wrap"),

  recipeForm: document.getElementById("recipe-form"),
  recipeId: document.getElementById("recipe-id"),
  recipeName: document.getElementById("recipe-name"),
  recipeIngredientSelect: document.getElementById("recipe-ingredient-select"),
  recipeIngredientAmount: document.getElementById("recipe-ingredient-amount"),
  recipeIngredientUnit: document.getElementById("recipe-ingredient-unit"),
  addIngredientToRecipe: document.getElementById("add-ingredient-to-recipe"),
  recipeItems: document.getElementById("recipe-items"),
  recipeCancel: document.getElementById("recipe-cancel"),
  recipeClear: document.getElementById("recipe-clear"),
  recipesTableWrap: document.getElementById("recipes-table-wrap"),

  productionForm: document.getElementById("production-form"),
  productionRecipe: document.getElementById("production-recipe"),
  productionQty: document.getElementById("production-qty"),
  productionPreview: document.getElementById("production-preview"),
  productionClear: document.getElementById("production-clear"),
  productionsTableWrap: document.getElementById("productions-table-wrap"),

  productsStockWrap: document.getElementById("products-stock-wrap"),

  stockAdjustmentForm: document.getElementById("stock-adjustment-form"),
  adjustItem: document.getElementById("adjust-item"),
  adjustDirection: document.getElementById("adjust-direction"),
  adjustQty: document.getElementById("adjust-qty"),
  adjustReason: document.getElementById("adjust-reason"),
  adjustNote: document.getElementById("adjust-note"),
  adjustDate: document.getElementById("adjust-date"),
  adjustFinancial: document.getElementById("adjust-financial"),
  adjustFinancialFields: document.getElementById("adjust-financial-fields"),
  adjustFinancialType: document.getElementById("adjust-financial-type"),
  adjustFinancialCategory: document.getElementById("adjust-financial-category"),
  adjustFinancialAmount: document.getElementById("adjust-financial-amount"),
  adjustFinancialPayment: document.getElementById("adjust-financial-payment"),
  adjustClear: document.getElementById("adjust-clear"),

  lossForm: document.getElementById("loss-form"),
  lossProduct: document.getElementById("loss-product"),
  lossQty: document.getElementById("loss-qty"),
  lossReason: document.getElementById("loss-reason"),
  lossDate: document.getElementById("loss-date"),
  lossClear: document.getElementById("loss-clear"),

  adjustmentsTableWrap: document.getElementById("adjustments-table-wrap"),

  salesForm: document.getElementById("sales-form"),
  saleProduct: document.getElementById("sale-product"),
  saleQty: document.getElementById("sale-qty"),
  saleUnitPrice: document.getElementById("sale-unit-price"),
  saleDiscount: document.getElementById("sale-discount"),
  saleSubtotal: document.getElementById("sale-subtotal"),
  saleFinal: document.getElementById("sale-final"),
  salePayment: document.getElementById("sale-payment"),
  saleCustomer: document.getElementById("sale-customer"),
  saleNote: document.getElementById("sale-note"),
  saleDate: document.getElementById("sale-date"),
  saleClear: document.getElementById("sale-clear"),
  salesTableWrap: document.getElementById("sales-table-wrap"),
  salesFilterPeriod: document.getElementById("sales-filter-period"),
  salesFilterStart: document.getElementById("sales-filter-start"),
  salesFilterEnd: document.getElementById("sales-filter-end"),
  salesFilterFlavor: document.getElementById("sales-filter-flavor"),
  salesFilterPayment: document.getElementById("sales-filter-payment"),
  salesFilterCustomer: document.getElementById("sales-filter-customer"),

  receivablesTableWrap: document.getElementById("receivables-table-wrap"),

  financialCards: document.getElementById("financial-cards"),
  manualEntryForm: document.getElementById("manual-entry-form"),
  manualType: document.getElementById("manual-type"),
  manualCategory: document.getElementById("manual-category"),
  manualDescription: document.getElementById("manual-description"),
  manualAmount: document.getElementById("manual-amount"),
  manualPayment: document.getElementById("manual-payment"),
  manualDate: document.getElementById("manual-date"),
  manualNote: document.getElementById("manual-note"),
  manualPayLater: document.getElementById("manual-pay-later"),
  manualPayLaterFields: document.getElementById("manual-pay-later-fields"),
  manualSupplier: document.getElementById("manual-supplier"),
  manualDueDate: document.getElementById("manual-due-date"),
  manualClear: document.getElementById("manual-clear"),
  financialFilterPeriod: document.getElementById("financial-filter-period"),
  financialFilterStart: document.getElementById("financial-filter-start"),
  financialFilterEnd: document.getElementById("financial-filter-end"),
  financialResume: document.getElementById("financial-resume"),
  financialTableWrap: document.getElementById("financial-table-wrap"),
  financialCycleInfo: document.getElementById("financial-cycle-info"),
  financialCurrentCycleName: document.getElementById("financial-current-cycle-name"),
  financialSaveCycleName: document.getElementById("financial-save-cycle-name"),
  financialNewCycleName: document.getElementById("financial-new-cycle-name"),
  financialNewCycle: document.getElementById("financial-new-cycle"),
  financialCycleReport: document.getElementById("financial-cycle-report"),
  financialReportInfo: document.getElementById("financial-report-info"),

  payablesCards: document.getElementById("payables-cards"),
  payablesFilterStatus: document.getElementById("payables-filter-status"),
  payablesFilterSupplier: document.getElementById("payables-filter-supplier"),
  payablesFilterStart: document.getElementById("payables-filter-start"),
  payablesFilterEnd: document.getElementById("payables-filter-end"),
  payablesTableWrap: document.getElementById("payables-table-wrap"),

  payablePaymentModal: document.getElementById("payable-payment-modal"),
  payablePaymentForm: document.getElementById("payable-payment-form"),
  payablePaymentId: document.getElementById("payable-payment-id"),
  payablePaymentAmount: document.getElementById("payable-payment-amount"),
  payablePaymentDate: document.getElementById("payable-payment-date"),
  payablePaymentMethod: document.getElementById("payable-payment-method"),
  payablePaymentNote: document.getElementById("payable-payment-note"),
  payablePaymentCancel: document.getElementById("payable-payment-cancel"),

  promoForm: document.getElementById("promo-form"),
  promoProduct: document.getElementById("promo-product"),
  promoPrice: document.getElementById("promo-price"),
  promoAvailable: document.getElementById("promo-available"),
  promoTemplate: document.getElementById("promo-template"),
  promoMessage: document.getElementById("promo-message"),
  promoPhoto: document.getElementById("promo-photo"),
  promoGenerate: document.getElementById("promo-generate"),
  promoUseBrand: document.getElementById("promo-use-brand"),
  promoCopy: document.getElementById("promo-copy"),
  promoShare: document.getElementById("promo-share"),
  promoWhatsapp: document.getElementById("promo-whatsapp"),
  promoPreview: document.getElementById("promo-preview"),

  quickButtons: document.querySelectorAll("[data-quick-target]"),

  backupInfo: document.getElementById("backup-info"),
  exportBackup: document.getElementById("export-backup"),
  importBackup: document.getElementById("import-backup"),
  backupPassword: document.getElementById("backup-password"),
  backupLogin: document.getElementById("backup-login"),
  backupSaveNow: document.getElementById("backup-save-now"),
  backupList: document.getElementById("backup-list"),
  backupRestore: document.getElementById("backup-restore"),
  backupDelete: document.getElementById("backup-delete"),
  backupLogout: document.getElementById("backup-logout"),
  backupListSelect: document.getElementById("backup-list-select"),
  backupOnlineStatus: document.getElementById("backup-online-status"),

  confirmModal: document.getElementById("confirm-modal"),
  confirmTitle: document.getElementById("confirm-title"),
  confirmMessage: document.getElementById("confirm-message"),
  confirmOk: document.getElementById("confirm-ok"),
  confirmCancel: document.getElementById("confirm-cancel")
};

function uid() {
  return `${Date.now()}_${Math.random().toString(16).slice(2)}`;
}

function money(value) {
  return roundMoney(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function escapeHtml(value) {
  const chars = { "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" };
  return String(value ?? "").replace(/[&<>"']/g, (char) => chars[char]);
}

function roundMoney(value) {
  if (value == null || value === "") return 0;
  const n = Number(value);
  if (!Number.isFinite(n)) return NaN;
  return Math.round((n + Math.sign(n) * Number.EPSILON) * 100) / 100;
}

function formatQty(value, unit) {
  const n = Number(value || 0);
  const txt = n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
  return `${txt} ${unit}`;
}

function dateBR(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("pt-BR");
}

function dateInputToday() {
  return new Date().toISOString().slice(0, 10);
}

function datetimeLocalNow() {
  const d = new Date();
  const offset = d.getTimezoneOffset();
  const local = new Date(d.getTime() - offset * 60000);
  return local.toISOString().slice(0, 16);
}

function parseNumberInput(raw) {
  if (raw == null) return 0;
  let normalized = String(raw)
    .trim()
    .replace(/\s+/g, "")
    .replace(/R\$/gi, "")
    .replace(/[^0-9,.-]/g, "");
  if (!normalized) return 0;

  const hasComma = normalized.includes(",");
  const hasDot = normalized.includes(".");

  if (hasComma && hasDot) {
    const decimalSeparator = normalized.lastIndexOf(",") > normalized.lastIndexOf(".") ? "," : ".";
    const thousandsSeparator = decimalSeparator === "," ? "." : ",";
    normalized = normalized.replace(new RegExp(`\\${thousandsSeparator}`, "g"), "");
    if (decimalSeparator === ",") normalized = normalized.replace(/,/g, ".");
  } else if (hasComma) {
    const parts = normalized.split(",");
    const decimals = parts.pop();
    normalized = `${parts.join("")}.${decimals}`;
  } else if (hasDot) {
    const parts = normalized.split(".");
    const looksGrouped = parts.length > 2
      ? parts.slice(1).every((part) => part.length === 3)
      : parts[0] !== "0" && parts[1]?.length === 3;
    if (looksGrouped) {
      normalized = parts.join("");
    } else if (parts.length > 2) {
      const decimals = parts.pop();
      normalized = `${parts.join("")}.${decimals}`;
    }
  }

  const n = Number(normalized);
  return Number.isFinite(n) ? n : NaN;
}

function formatNumericInput(input) {
  if (!input || !input.value.trim()) return;
  const value = parseNumberInput(input.value);
  if (!Number.isFinite(value)) return;

  const format = input.dataset.numberFormat;
  const isWholeUnit = format === "quantity" && quantityInputUnit(input) === "un";
  const options = format === "money"
    ? { minimumFractionDigits: 2, maximumFractionDigits: 2 }
    : format === "integer" || isWholeUnit
      ? { maximumFractionDigits: Number.isInteger(value) ? 0 : 6 }
      : { minimumFractionDigits: 3, maximumFractionDigits: 3 };

  input.value = value.toLocaleString("pt-BR", options);
}

function quantityInputUnit(input) {
  if (!input) return "";
  if (input.id === "ingredient-min") return el.ingredientBaseUnit.value;
  if (input.id === "ingredient-pack-qty") return el.ingredientPackUnit.value;
  if (input.id === "recipe-ingredient-amount") return el.recipeIngredientUnit.value;
  if (input.id === "adjust-qty") {
    const [itemType, itemId] = (el.adjustItem.value || "").split(":");
    if (itemType === "ingredient") return getIngredientById(itemId)?.baseUnit || "";
    if (itemType === "product") return "un";
  }
  return "";
}

function syncQuantityInputPlaceholders() {
  [el.ingredientMin, el.ingredientPackQty, el.recipeIngredientAmount, el.adjustQty].forEach((input) => {
    input.placeholder = quantityInputUnit(input) === "un" ? "0" : "0,000";
  });
}

function fixedDecimalScale(input) {
  const format = input.dataset.numberFormat;
  if (format === "money") return 100;
  if (format === "quantity" && quantityInputUnit(input) !== "un") return 1000;
  return 0;
}

function renderFixedDecimalDigits(input, digits) {
  const scale = fixedDecimalScale(input);
  const cleanDigits = String(digits || "").replace(/\D/g, "").replace(/^0+(?=\d)/, "");
  const value = Number(cleanDigits || 0) / scale;
  input.dataset.maskDigits = cleanDigits;
  input.value = value.toLocaleString("pt-BR", {
    minimumFractionDigits: scale === 100 ? 2 : 3,
    maximumFractionDigits: scale === 100 ? 2 : 3
  });
  input.setSelectionRange?.(input.value.length, input.value.length);
}

function formatNumericInputWhileTyping(event) {
  const input = event.target.closest?.("[data-number-format]");
  if (!input) return;

  const scale = fixedDecimalScale(input);
  if (!scale) {
    formatNumericInput(input);
    return;
  }

  let digits = input.dataset.maskFresh === "true" ? "" : (input.dataset.maskDigits || "");
  const typedDigits = String(event.data || "").replace(/\D/g, "");

  if (event.inputType === "insertFromPaste") {
    digits = input.value.replace(/\D/g, "");
  } else if (event.inputType?.startsWith("delete")) {
    digits = digits.slice(0, -1);
  } else if (typedDigits) {
    digits += typedDigits;
  }

  input.dataset.maskFresh = "false";
  renderFixedDecimalDigits(input, digits);
}

function bindNumericInputFormatting() {
  document.querySelectorAll("[data-number-format]").forEach(formatNumericInput);
  document.addEventListener("focusin", (event) => {
    const input = event.target.closest?.("[data-number-format]");
    if (!input || !fixedDecimalScale(input)) return;
    input.dataset.maskDigits = "";
    input.dataset.maskFresh = "true";
    input.select?.();
  });
  document.addEventListener("input", (event) => {
    if (!event.isComposing) formatNumericInputWhileTyping(event);
  });
  document.addEventListener("keydown", (event) => {
    const input = event.target.closest?.("[data-number-format]");
    if (input && fixedDecimalScale(input) && [",", "."].includes(event.key)) event.preventDefault();
  });
  document.addEventListener("focusout", (event) => {
    const input = event.target.closest?.("[data-number-format]");
    if (!input) return;
    delete input.dataset.maskDigits;
    delete input.dataset.maskFresh;
    formatNumericInput(input);
  });
}

function toBaseUnit(quantity, unit) {
  const meta = units[unit];
  if (!meta) throw new Error("Unidade invalida");
  return Number(quantity) * meta.factor;
}

function areUnitsCompatible(baseUnit, inputUnit) {
  if (!units[baseUnit] || !units[inputUnit]) return false;
  return units[baseUnit].group === units[inputUnit].group;
}

function normalizeWholeUnitValue(value) {
  const quantity = Number(value || 0);
  if (!Number.isFinite(quantity) || Number.isInteger(quantity)) return quantity;
  return Math.round(quantity * 1000);
}

function isValidQuantityForUnit(value, unit) {
  return Number.isFinite(value) && (unit !== "un" || Number.isInteger(value));
}

function normalizeState(raw) {
  const data = raw && typeof raw === "object" ? raw : {};
  const normalized = {
    ...structuredClone(initialState),
    ...data,
    ingredients: Array.isArray(data.ingredients) ? data.ingredients : [],
    recipes: Array.isArray(data.recipes) ? data.recipes : [],
    productions: Array.isArray(data.productions) ? data.productions : [],
    productsStock: Array.isArray(data.productsStock) ? data.productsStock : [],
    financialEntries: Array.isArray(data.financialEntries) ? data.financialEntries : [],
    sales: Array.isArray(data.sales) ? data.sales : [],
    receivables: Array.isArray(data.receivables) ? data.receivables : [],
    payables: Array.isArray(data.payables) ? data.payables : [],
    stockAdjustments: Array.isArray(data.stockAdjustments) ? data.stockAdjustments : [],
    losses: Array.isArray(data.losses) ? data.losses : [],
    backupInfo: data.backupInfo || structuredClone(initialState.backupInfo)
  };

  // Corrige registros criados pela mascara antiga, que dividia tambem
  // quantidades inteiras (palitos, embalagens etc.) por 1.000.
  normalized.ingredients = normalized.ingredients.map((item) => {
    const ingredient = { ...item };
    if (ingredient.baseUnit === "un") {
      ingredient.minBase = normalizeWholeUnitValue(ingredient.minBase);
      ingredient.stockBase = normalizeWholeUnitValue(ingredient.stockBase);
      ingredient.lastBoughtQtyBase = normalizeWholeUnitValue(ingredient.lastBoughtQtyBase);
    }
    if (ingredient.lastPackUnit === "un") {
      ingredient.lastPackQty = normalizeWholeUnitValue(ingredient.lastPackQty);
    }
    return ingredient;
  });

  normalized.recipes = normalized.recipes.map((recipe) => ({
    ...recipe,
    items: Array.isArray(recipe.items)
      ? recipe.items.map((item) => {
        const ingredient = normalized.ingredients.find((candidate) => candidate.id === item.ingredientId);
        return ingredient?.baseUnit === "un"
          ? { ...item, qtyBase: normalizeWholeUnitValue(item.qtyBase) }
          : { ...item };
      })
      : []
  }));

  normalized.productsStock = normalized.productsStock.map((item) => ({
    recipeId: item.recipeId,
    name: item.name || "Sabor",
    produced: Number(item.produced || 0),
    sold: Number(item.sold || 0),
    current: Number(item.current || 0),
    costPerUnit: Number(item.costPerUnit || 0),
    salePrice: roundMoney(item.salePrice || 0),
    lastProductionAt: item.lastProductionAt || null
  }));

  normalized.financialEntries = normalized.financialEntries.map((entry) => ({
    id: entry.id || uid(),
    type: entry.type,
    category: entry.category || "outras_despesas",
    amount: roundMoney(entry.amount || 0),
    paymentMethod: entry.paymentMethod || "nao_informado",
    date: entry.date || new Date().toISOString(),
    description: entry.description || "",
    note: entry.note || "",
    sourceType: entry.sourceType || "legacy",
    sourceId: entry.sourceId || null,
    status: entry.status || "ativo",
    canceledAt: entry.canceledAt || null
  }));

  normalized.sales = normalized.sales.map((sale) => ({
    id: sale.id || uid(),
    recipeId: sale.recipeId,
    flavor: sale.flavor || "Sabor",
    qty: Number(sale.qty || 0),
    unitPrice: roundMoney(sale.unitPrice || 0),
    subtotal: roundMoney(sale.subtotal || 0),
    discount: roundMoney(sale.discount || 0),
    finalAmount: roundMoney(sale.finalAmount || 0),
    paymentMethod: sale.paymentMethod || "dinheiro",
    customerName: sale.customerName || "",
    note: sale.note || "",
    date: sale.date || new Date().toISOString(),
    status: sale.status || "ativa",
    cogs: roundMoney(sale.cogs || 0),
    grossProfit: roundMoney(sale.grossProfit || 0),
    received: Boolean(sale.received || sale.paymentMethod !== "fiado"),
    receivableId: sale.receivableId || null,
    financialEntryIds: Array.isArray(sale.financialEntryIds) ? sale.financialEntryIds : [],
    canceledAt: sale.canceledAt || null
  }));

  normalized.receivables = normalized.receivables.map((r) => ({
    id: r.id || uid(),
    saleId: r.saleId,
    customerName: r.customerName || "Cliente",
    date: r.date || new Date().toISOString(),
    amount: roundMoney(r.amount || 0),
    note: r.note || "",
    status: r.status || "aberto",
    paidAt: r.paidAt || null,
    paymentMethod: r.paymentMethod || null
  }));

  normalized.payables = normalized.payables.map((p) => {
    const originalAmount = roundMoney(p.originalAmount || 0);
    const paidAmount = roundMoney(p.paidAmount || 0);
    const pendingAmount = roundMoney(Math.max(0, Number(p.pendingAmount != null ? p.pendingAmount : originalAmount - paidAmount)));
    const payments = Array.isArray(p.payments) ? p.payments : [];
    return {
      id: p.id || uid(),
      originType: p.originType || "manual_expense",
      originId: p.originId || null,
      supplier: p.supplier || "",
      description: p.description || "Conta a pagar",
      purchaseDate: p.purchaseDate || new Date().toISOString(),
      dueDate: p.dueDate || p.purchaseDate || new Date().toISOString(),
      originalAmount,
      paidAmount,
      pendingAmount,
      status: p.status || "pendente",
      notes: p.notes || "",
      payments: payments.map((pay) => ({
        id: pay.id || uid(),
        amount: roundMoney(pay.amount || 0),
        date: pay.date || new Date().toISOString(),
        paymentMethod: pay.paymentMethod || "nao_informado",
        note: pay.note || "",
        financialEntryId: pay.financialEntryId || null,
        status: pay.status || "ativo",
        canceledAt: pay.canceledAt || null
      })),
      createdAt: p.createdAt || new Date().toISOString(),
      updatedAt: p.updatedAt || new Date().toISOString()
    };
  });

  normalized.stockAdjustments = normalized.stockAdjustments.map((a) => ({
    id: a.id || uid(),
    itemType: a.itemType,
    itemId: a.itemId,
    itemName: a.itemName || "Item",
    unit: a.unit || "un",
    direction: a.direction || "saida",
    qty: Number(a.qty || 0),
    reason: a.reason || "correcao",
    note: a.note || "",
    date: a.date || new Date().toISOString(),
    reflectedFinancial: Boolean(a.reflectedFinancial),
    financialEntryId: a.financialEntryId || null
  }));

  normalized.losses = normalized.losses.map((l) => ({
    id: l.id || uid(),
    recipeId: l.recipeId,
    flavor: l.flavor || "Sabor",
    qty: Number(l.qty || 0),
    reason: l.reason || "perda",
    date: l.date || new Date().toISOString(),
    estimatedCost: Number(l.estimatedCost || 0)
  }));

  const storedCycles = Array.isArray(data.financialCycles) ? data.financialCycles : [];
  normalized.financialCycles = storedCycles
    .filter((cycle) => cycle && Number.isFinite(new Date(cycle.startedAt).getTime()))
    .map((cycle, index) => ({
      id: String(cycle.id || `carteira_${index}_${new Date(cycle.startedAt).getTime()}`),
      name: String(cycle.name || `Carteira ${index + 1}`).trim().slice(0, 60) || `Carteira ${index + 1}`,
      startedAt: new Date(cycle.startedAt).toISOString(),
      endedAt: cycle.endedAt && Number.isFinite(new Date(cycle.endedAt).getTime())
        ? new Date(cycle.endedAt).toISOString()
        : null
    }))
    .sort((a, b) => new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime());

  if (!normalized.financialCycles.length) {
    const allDates = [
      ...normalized.financialEntries.map((entry) => entry.date),
      ...normalized.sales.map((sale) => sale.date),
      ...normalized.losses.map((loss) => loss.date)
    ].map((date) => new Date(date).getTime()).filter(Number.isFinite);
    const firstDate = allDates.length ? new Date(Math.min(...allDates)).toISOString() : new Date().toISOString();
    const legacyCutoff = data.financialCycleStartedAt
      && Number.isFinite(new Date(data.financialCycleStartedAt).getTime())
      ? new Date(data.financialCycleStartedAt).toISOString()
      : null;

    if (legacyCutoff && new Date(firstDate).getTime() < new Date(legacyCutoff).getTime()) {
      normalized.financialCycles.push({
        id: `carteira_anterior_${new Date(legacyCutoff).getTime()}`,
        name: "Histórico anterior",
        startedAt: firstDate,
        endedAt: legacyCutoff
      });
    }

    normalized.financialCycles.push({
      id: `carteira_inicial_${new Date(legacyCutoff || firstDate).getTime()}`,
      name: legacyCutoff ? "Carteira atual" : "Carteira inicial",
      startedAt: legacyCutoff || firstDate,
      endedAt: null
    });
  }

  const requestedCurrent = String(data.currentFinancialCycleId || "");
  const requestedCycle = normalized.financialCycles.find((cycle) => cycle.id === requestedCurrent && !cycle.endedAt);
  const lastOpenCycle = [...normalized.financialCycles].reverse().find((cycle) => !cycle.endedAt);
  const currentCycle = requestedCycle || lastOpenCycle || normalized.financialCycles[normalized.financialCycles.length - 1];
  currentCycle.endedAt = null;
  normalized.currentFinancialCycleId = currentCycle.id;

  normalized.backupInfo = {
    lastExportAt: normalized.backupInfo.lastExportAt || null,
    recordsCount: Number(normalized.backupInfo.recordsCount || 0),
    fileSizeBytes: Number(normalized.backupInfo.fileSizeBytes || 0)
  };

  normalized.backupSync = {
    deviceId: normalized.backupSync?.deviceId || "",
    lastLocalChangeAt: normalized.backupSync?.lastLocalChangeAt || null,
    lastSuccessfulBackupAt: normalized.backupSync?.lastSuccessfulBackupAt || null,
    lastBackupHash: normalized.backupSync?.lastBackupHash || "",
    pending: Boolean(normalized.backupSync?.pending),
    status: normalized.backupSync?.status || "idle",
    lastAttemptAt: normalized.backupSync?.lastAttemptAt || null,
    lastSizeBytes: Number(normalized.backupSync?.lastSizeBytes || 0),
    lastError: normalized.backupSync?.lastError || null
  };

  return normalized;
}

function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) {
      return {
        lastSalePayment: "dinheiro"
      };
    }
    const parsed = JSON.parse(raw);
    return {
      lastSalePayment: parsed.lastSalePayment || "dinheiro"
    };
  } catch {
    return {
      lastSalePayment: "dinheiro"
    };
  }
}

function saveSettings() {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return structuredClone(initialState);
    return normalizeState(JSON.parse(raw));
  } catch {
    return structuredClone(initialState);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  if (!suppressBackupAutoMark && state && state.backupSync) {
    markBackupPendingAndSchedule();
  }
}

function showToast(message) {
  el.toast.textContent = message;
  el.toast.classList.add("show");
  setTimeout(() => el.toast.classList.remove("show"), 2600);
}

function openView(viewId) {
  el.views.forEach((view) => view.classList.toggle("active", view.id === `view-${viewId}`));
  el.tabs.forEach((tab) => tab.classList.toggle("active", tab.dataset.view === viewId));
}

function focusSelector(selector) {
  const node = document.querySelector(selector);
  if (!node) return;
  node.focus();
  if (typeof node.scrollIntoView === "function") {
    node.scrollIntoView({ block: "center", behavior: "smooth" });
  }
}

function getIngredientById(id) {
  return state.ingredients.find((item) => item.id === id);
}

function getRecipeById(id) {
  return state.recipes.find((item) => item.id === id);
}

function getProductStockByRecipeId(recipeId) {
  return state.productsStock.find((item) => item.recipeId === recipeId);
}

function ingredientCostPerBase(ingredient) {
  if (!ingredient.lastPaid || !ingredient.lastBoughtQtyBase) return 0;
  return ingredient.lastPaid / ingredient.lastBoughtQtyBase;
}

function recipeCostPerUnit(recipe) {
  let total = 0;
  for (const item of recipe.items) {
    const ingredient = getIngredientById(item.ingredientId);
    if (!ingredient) continue;
    total += item.qtyBase * ingredientCostPerBase(ingredient);
  }
  return total;
}

function recipeMaxUnitsByStock(recipe) {
  if (!recipe.items.length) return 0;
  let max = Infinity;
  for (const item of recipe.items) {
    const ingredient = getIngredientById(item.ingredientId);
    if (!ingredient || item.qtyBase <= 0) return 0;
    max = Math.min(max, Math.floor(ingredient.stockBase / item.qtyBase));
  }
  return Number.isFinite(max) ? max : 0;
}

function daysOpen(iso) {
  const start = new Date(iso).getTime();
  const now = Date.now();
  return Math.max(0, Math.floor((now - start) / 86400000));
}

function isSameDay(iso, refDate = new Date()) {
  const d = new Date(iso);
  return d.toDateString() === refDate.toDateString();
}

function filterByPeriod(items, period, startDate, endDate, getDateFn) {
  const now = new Date();
  return items.filter((item) => {
    const date = new Date(getDateFn(item));
    if (period === "today") return date.toDateString() === now.toDateString();
    if (period === "7days") {
      const diff = (now.getTime() - date.getTime()) / 86400000;
      return diff >= 0 && diff <= 7;
    }
    if (period === "month") {
      return date.getMonth() === now.getMonth() && date.getFullYear() === now.getFullYear();
    }
    if (period === "custom") {
      if (!startDate || !endDate) return true;
      const start = new Date(`${startDate}T00:00:00`);
      const end = new Date(`${endDate}T23:59:59`);
      return date >= start && date <= end;
    }
    return true;
  });
}

function addFinancialEntry(entry) {
  const newEntry = {
    id: uid(),
    status: "ativo",
    canceledAt: null,
    sourceType: entry.sourceType || "manual",
    sourceId: entry.sourceId || null,
    paymentMethod: entry.paymentMethod || "nao_informado",
    note: entry.note || "",
    ...entry,
    amount: roundMoney(entry.amount)
  };
  state.financialEntries.push(newEntry);
  return newEntry;
}

function activeFinancialEntries() {
  return state.financialEntries.filter((entry) => entry.status !== "cancelado");
}

function activeSales() {
  return state.sales.filter((sale) => sale.status === "ativa");
}

function openReceivables() {
  return state.receivables.filter((r) => r.status === "aberto");
}

function daysDiffFromToday(isoDate) {
  const today = new Date();
  const startToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const d = new Date(isoDate);
  const target = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((target.getTime() - startToday.getTime()) / 86400000);
}

function payableComputedStatus(payable) {
  if (payable.status === "cancelada") return "cancelada";
  if (Number(payable.pendingAmount || 0) <= 0) return "paga";
  const dueDiff = daysDiffFromToday(payable.dueDate);
  if (dueDiff < 0) return "atrasada";
  if (dueDiff === 0) return "vencendo_hoje";
  return "pendente";
}

function recalcPayable(payable) {
  const paid = payable.payments
    .filter((p) => p.status !== "cancelado")
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  payable.paidAmount = roundMoney(paid);
  payable.pendingAmount = roundMoney(Math.max(0, Number(payable.originalAmount || 0) - payable.paidAmount));
  payable.status = payableComputedStatus(payable);
  payable.updatedAt = new Date().toISOString();
}

function getOpenPayables() {
  return state.payables.filter((p) => !["paga", "cancelada"].includes(payableComputedStatus(p)));
}

function urgencyRank(payable) {
  const status = payableComputedStatus(payable);
  if (status === "atrasada") return 0;
  if (status === "vencendo_hoje") return 1;
  if (status === "pendente") {
    const due = daysDiffFromToday(payable.dueDate);
    if (due <= 7) return 2;
    return 3;
  }
  if (status === "paga") return 4;
  return 5;
}

function payableStatusLabel(status) {
  if (status === "atrasada") return "atrasada";
  if (status === "vencendo_hoje") return "vencendo hoje";
  if (status === "paga") return "paga";
  if (status === "cancelada") return "cancelada";
  return "pendente";
}

function payableStatusClass(status) {
  if (status === "atrasada") return "badge-danger";
  if (status === "vencendo_hoje") return "badge-low";
  if (status === "paga") return "badge-ok";
  if (status === "cancelada") return "muted";
  return "badge-low";
}

function createPayable(payload) {
  const originalAmount = roundMoney(payload.originalAmount);
  const payable = {
    id: uid(),
    originType: payload.originType,
    originId: payload.originId,
    supplier: payload.supplier || "",
    description: payload.description || "Conta a pagar",
    purchaseDate: payload.purchaseDate,
    dueDate: payload.dueDate,
    originalAmount,
    paidAmount: 0,
    pendingAmount: originalAmount,
    status: "pendente",
    notes: payload.notes || "",
    payments: [],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  recalcPayable(payable);
  state.payables.push(payable);
  return payable;
}

function getLossesCost(period = "all", start = "", end = "") {
  const filtered = filterByPeriod(state.losses, period, start, end, (x) => x.date);
  return filtered.reduce((sum, item) => sum + item.estimatedCost, 0);
}

function isMobileCards() {
  return window.innerWidth < 640;
}

function isMobileCardsByWidth(width) {
  return width < 640;
}

function handleWindowResize() {
  const currentWidth = window.innerWidth;
  const previousIsMobile = isMobileCardsByWidth(lastLayoutWidth);
  const currentIsMobile = isMobileCardsByWidth(currentWidth);

  // Re-render em resize apenas quando cruza o breakpoint de layout.
  // Isso evita reset de formulario em mobile ao abrir teclado.
  if (previousIsMobile === currentIsMobile) {
    lastLayoutWidth = currentWidth;
    return;
  }

  lastLayoutWidth = currentWidth;
  renderAll();
}

function renderMobileCards(container, cards) {
  container.classList.add("mobile-card-wrap");
  container.innerHTML = `<div class="mobile-cards">${cards.map((rows) => {
    return `<article class="mobile-card">${rows.map((r) => `<div class="row"><div class="label">${r.label}</div><div class="value">${r.value}</div></div>`).join("")}</article>`;
  }).join("")}</div>`;
}

let confirmResolver = null;

function confirmAction(message, title = "Confirmar acao") {
  el.confirmTitle.textContent = title;
  el.confirmMessage.textContent = message;
  el.confirmModal.hidden = false;
  return new Promise((resolve) => {
    confirmResolver = resolve;
  });
}

function closeConfirmModal(result) {
  el.confirmModal.hidden = true;
  if (confirmResolver) {
    confirmResolver(result);
    confirmResolver = null;
  }
}

function resetIngredientForm() {
  el.ingredientForm.reset();
  el.ingredientId.value = "";
  el.ingredientDate.value = dateInputToday();
  el.ingredientBaseUnit.value = "g";
  el.ingredientPackUnit.value = "g";
  el.ingredientPaymentMethod.value = "dinheiro";
  el.ingredientDueDate.value = "";
}

function resetRecipeForm() {
  el.recipeForm.reset();
  el.recipeId.value = "";
  currentRecipeItems = [];
  renderCurrentRecipeItems();
  refreshIngredientOptions();
}

function syncRecipeUnitFromSelected() {
  const ingredient = getIngredientById(el.recipeIngredientSelect.value);
  if (!ingredient) return;
  el.recipeIngredientUnit.value = ingredient.baseUnit;
}

function resetSalesForm() {
  el.salesForm.reset();
  el.saleDate.value = datetimeLocalNow();
  if (el.saleProduct.options.length) {
    el.saleProduct.value = el.saleProduct.options[0].value;
  }
  el.salePayment.value = settings.lastSalePayment || "dinheiro";
  syncSalePriceFromStock();
  computeSaleTotals();
}

function resetManualEntryForm() {
  el.manualEntryForm.reset();
  el.manualDate.value = dateInputToday();
  el.manualPayLaterFields.hidden = true;
  el.manualDueDate.value = "";
}

function openPayablePaymentModal(payableId) {
  const payable = state.payables.find((p) => p.id === payableId);
  if (!payable) return;
  if (["paga", "cancelada"].includes(payableComputedStatus(payable))) return;
  el.payablePaymentId.value = payable.id;
  el.payablePaymentAmount.value = String(Number(payable.pendingAmount || 0)).replace(".", ",");
  formatNumericInput(el.payablePaymentAmount);
  el.payablePaymentDate.value = dateInputToday();
  el.payablePaymentMethod.value = "pix";
  el.payablePaymentNote.value = "";
  el.payablePaymentModal.hidden = false;
}

function closePayablePaymentModal() {
  el.payablePaymentModal.hidden = true;
}

function resetAdjustmentForm() {
  el.stockAdjustmentForm.reset();
  el.adjustDate.value = dateInputToday();
  el.adjustFinancialFields.hidden = true;
}

function resetLossForm() {
  el.lossForm.reset();
  el.lossDate.value = dateInputToday();
}

function refreshIngredientOptions() {
  const previous = el.recipeIngredientSelect.value;

  if (!state.ingredients.length) {
    el.recipeIngredientSelect.innerHTML = "<option value=''>Cadastre um ingrediente primeiro</option>";
    return;
  }

  const addedIds = new Set(currentRecipeItems.map((item) => item.ingredientId));
  const available = state.ingredients.filter((ing) => !addedIds.has(ing.id));

  if (!available.length) {
    el.recipeIngredientSelect.innerHTML = "<option value=''>Todos os ingredientes ja foram adicionados</option>";
    return;
  }

  el.recipeIngredientSelect.innerHTML = available
    .map((ing) => `<option value="${ing.id}">${ing.name} (${ing.baseUnit})</option>`)
    .join("");

  const keepSelected = available.some((ing) => ing.id === previous);
  el.recipeIngredientSelect.value = keepSelected ? previous : available[0].id;

  syncRecipeUnitFromSelected();
}

function refreshProductionRecipesOptions() {
  if (!state.recipes.length) {
    el.productionRecipe.innerHTML = "<option value=''>Cadastre uma receita primeiro</option>";
    return;
  }
  el.productionRecipe.innerHTML = state.recipes
    .map((recipe) => `<option value="${recipe.id}">${recipe.name}</option>`)
    .join("");
}

function refreshSalesProductOptions() {
  if (!state.productsStock.length) {
    el.saleProduct.innerHTML = "<option value=''>Sem estoque produzido</option>";
    return;
  }
  el.saleProduct.innerHTML = state.productsStock
    .map((item) => `<option value="${item.recipeId}">${item.name} (${item.current} un)</option>`)
    .join("");
}

function refreshPromoProductOptions() {
  if (!state.productsStock.length) {
    el.promoProduct.innerHTML = "<option value=''>Sem sabores com estoque</option>";
    return;
  }
  el.promoProduct.innerHTML = state.productsStock
    .map((item) => `<option value="${item.recipeId}">${item.name}</option>`)
    .join("");
}

function refreshLossProductOptions() {
  if (!state.productsStock.length) {
    el.lossProduct.innerHTML = "<option value=''>Sem estoque produzido</option>";
    return;
  }
  el.lossProduct.innerHTML = state.productsStock
    .map((item) => `<option value="${item.recipeId}">${item.name} (${item.current} un)</option>`)
    .join("");
}

function refreshSalesFlavorFilter() {
  const options = ["<option value='all'>todos</option>"];
  for (const item of state.productsStock) {
    options.push(`<option value="${item.recipeId}">${item.name}</option>`);
  }
  el.salesFilterFlavor.innerHTML = options.join("");
}

function refreshAdjustmentItems() {
  const opts = [];
  for (const ing of state.ingredients) {
    opts.push(`<option value="ingredient:${ing.id}">Ingrediente: ${ing.name} (${formatQty(ing.stockBase, ing.baseUnit)})</option>`);
  }
  for (const prod of state.productsStock) {
    opts.push(`<option value="product:${prod.recipeId}">Picole: ${prod.name} (${prod.current} un)</option>`);
  }
  el.adjustItem.innerHTML = opts.length ? opts.join("") : "<option value=''>Cadastre itens primeiro</option>";
}

function renderCurrentRecipeItems() {
  if (!currentRecipeItems.length) {
    el.recipeItems.innerHTML = "<li class='muted'>Nenhum ingrediente adicionado.</li>";
    return;
  }
  el.recipeItems.innerHTML = currentRecipeItems
    .map((item) => {
      const ingredient = getIngredientById(item.ingredientId);
      if (!ingredient) return "";
      return `<li>${ingredient.name}: ${item.qtyBase.toFixed(2).replace(".", ",")} ${ingredient.baseUnit} por picole <button class="inline delete" data-remove-recipe-item="${item.ingredientId}">Remover</button></li>`;
    })
    .join("");
}

function renderIngredients() {
  if (!state.ingredients.length) {
    el.ingredientsTableWrap.innerHTML = "<p class='muted'>Nenhum ingrediente cadastrado.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = state.ingredients.map((item) => {
      const cost = ingredientCostPerBase(item);
      const statusText = item.stockBase <= 0 ? "zerado" : item.stockBase <= item.minBase ? "baixo" : "normal";
      return [
        { label: "Nome", value: item.name },
        { label: "Estoque", value: formatQty(item.stockBase, item.baseUnit) },
        { label: "Minimo", value: formatQty(item.minBase, item.baseUnit) },
        { label: "Custo base", value: `${money(cost)} / ${item.baseUnit}` },
        { label: "Fornecedor", value: item.supplier || "-" },
        { label: "Status", value: statusText },
        {
          label: "Acoes",
          value: `<button class="inline" data-edit-ingredient="${item.id}">Editar</button><button class="inline delete" data-delete-ingredient="${item.id}">Excluir</button>`
        }
      ];
    });
    renderMobileCards(el.ingredientsTableWrap, cards);
    return;
  }

  el.ingredientsTableWrap.classList.remove("mobile-card-wrap");
  const rows = state.ingredients.map((item) => {
    const cost = ingredientCostPerBase(item);
    const statusClass = item.stockBase <= 0 ? "badge-danger" : item.stockBase <= item.minBase ? "badge-low" : "badge-ok";
    const statusText = item.stockBase <= 0 ? "zerado" : item.stockBase <= item.minBase ? "baixo" : "normal";
    return `
      <tr>
        <td>${item.name}</td>
        <td>${formatQty(item.stockBase, item.baseUnit)}</td>
        <td>${formatQty(item.minBase, item.baseUnit)}</td>
        <td>${money(cost)} / ${item.baseUnit}</td>
        <td>${item.supplier || "-"}</td>
        <td class="${statusClass}">${statusText}</td>
        <td>
          <button class="inline" data-edit-ingredient="${item.id}">Editar</button>
          <button class="inline delete" data-delete-ingredient="${item.id}">Excluir</button>
        </td>
      </tr>
    `;
  }).join("");

  el.ingredientsTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Nome</th>
          <th>Estoque atual</th>
          <th>Minimo</th>
          <th>Custo base</th>
          <th>Fornecedor</th>
          <th>Status</th>
          <th>Acoes</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderRecipes() {
  if (!state.recipes.length) {
    el.recipesTableWrap.innerHTML = "<p class='muted'>Nenhuma receita cadastrada.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = state.recipes.map((recipe) => {
      const costUnit = recipeCostPerUnit(recipe);
      const maxByStock = recipeMaxUnitsByStock(recipe);
      return [
        { label: "Sabor", value: recipe.name },
        { label: "Ingredientes", value: String(recipe.items.length) },
        { label: "Custo picole", value: money(costUnit) },
        { label: "Rendimento", value: `${maxByStock} un` },
        {
          label: "Acoes",
          value: `<button class="inline" data-edit-recipe="${recipe.id}">Editar</button><button class="inline delete" data-delete-recipe="${recipe.id}">Excluir</button>`
        }
      ];
    });
    renderMobileCards(el.recipesTableWrap, cards);
    return;
  }

  el.recipesTableWrap.classList.remove("mobile-card-wrap");
  const rows = state.recipes.map((recipe) => {
    const costUnit = recipeCostPerUnit(recipe);
    const maxByStock = recipeMaxUnitsByStock(recipe);
    return `
      <tr>
        <td>${recipe.name}</td>
        <td>${recipe.items.length}</td>
        <td>${money(costUnit)}</td>
        <td>${maxByStock} un</td>
        <td>
          <button class="inline" data-edit-recipe="${recipe.id}">Editar</button>
          <button class="inline delete" data-delete-recipe="${recipe.id}">Excluir</button>
        </td>
      </tr>
    `;
  }).join("");

  el.recipesTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Sabor / receita</th>
          <th>Ingredientes</th>
          <th>Custo por picole</th>
          <th>Rendimento possivel</th>
          <th>Acoes</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderProductionsTable() {
  if (!state.productions.length) {
    el.productionsTableWrap.innerHTML = "<p class='muted'>Sem producoes registradas.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = [...state.productions].reverse().map((p) => {
      const recipe = getRecipeById(p.recipeId);
      return [
        { label: "Data", value: dateBR(p.date) },
        { label: "Sabor", value: recipe ? recipe.name : "Receita" },
        { label: "Quantidade", value: `${p.qty} un` },
        { label: "Custo un", value: money(p.costPerUnit) },
        { label: "Custo total", value: money(p.totalCost) }
      ];
    });
    renderMobileCards(el.productionsTableWrap, cards);
    return;
  }

  el.productionsTableWrap.classList.remove("mobile-card-wrap");
  const rows = [...state.productions].reverse().map((p) => {
    const recipe = getRecipeById(p.recipeId);
    return `
      <tr>
        <td>${dateBR(p.date)}</td>
        <td>${recipe ? recipe.name : "Receita"}</td>
        <td>${p.qty} un</td>
        <td>${money(p.costPerUnit)}</td>
        <td>${money(p.totalCost)}</td>
      </tr>
    `;
  }).join("");

  el.productionsTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Sabor</th>
          <th>Quantidade</th>
          <th>Custo un</th>
          <th>Custo total</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderProductsStock() {
  if (!state.productsStock.length) {
    el.productsStockWrap.innerHTML = "<p class='muted'>Nenhuma producao registrada.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = state.productsStock.map((item) => {
      const margin = item.salePrice ? item.salePrice - item.costPerUnit : 0;
      const totalStockValue = item.current * item.costPerUnit;
      const statusText = item.current <= 0 ? "zerado" : item.current <= 5 ? "baixo" : "normal";
      return [
        { label: "Sabor", value: `${item.name} (${statusText})` },
        { label: "Qtd atual", value: `${item.current} un` },
        { label: "Produzida", value: `${item.produced} un` },
        { label: "Vendida", value: `${item.sold} un` },
        { label: "Custo medio", value: money(item.costPerUnit) },
        { label: "Preco venda", value: `<input inputmode="decimal" data-number-format="money" value="${roundMoney(item.salePrice || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}" data-sale-price-input="${item.recipeId}" /><button class="inline" data-save-sale-price="${item.recipeId}">Salvar</button>` },
        { label: "Lucro estimado", value: item.salePrice ? money(margin) : "-" },
        { label: "Valor estoque", value: money(totalStockValue) },
        { label: "Ultima producao", value: item.lastProductionAt ? dateBR(item.lastProductionAt) : "-" }
      ];
    });
    renderMobileCards(el.productsStockWrap, cards);
    return;
  }

  el.productsStockWrap.classList.remove("mobile-card-wrap");
  const rows = state.productsStock.map((item) => {
    const margin = item.salePrice ? item.salePrice - item.costPerUnit : 0;
    const totalStockValue = item.current * item.costPerUnit;
    const statusClass = item.current <= 0 ? "badge-danger" : item.current <= 5 ? "badge-low" : "badge-ok";
    const statusText = item.current <= 0 ? "zerado" : item.current <= 5 ? "baixo" : "normal";
    return `
      <tr>
        <td>${item.name}<div class="${statusClass}">${statusText}</div></td>
        <td>${item.current}</td>
        <td>${item.produced}</td>
        <td>${item.sold}</td>
        <td>${money(item.costPerUnit)}</td>
        <td>
          <input inputmode="decimal" data-number-format="money" value="${roundMoney(item.salePrice || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}" data-sale-price-input="${item.recipeId}" />
          <button class="inline" data-save-sale-price="${item.recipeId}">Salvar</button>
        </td>
        <td>${item.salePrice ? money(margin) : "-"}</td>
        <td>${money(totalStockValue)}</td>
        <td>${item.lastProductionAt ? dateBR(item.lastProductionAt) : "-"}</td>
      </tr>
    `;
  }).join("");

  el.productsStockWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Sabor</th>
          <th>Qtd atual</th>
          <th>Produzida</th>
          <th>Vendida</th>
          <th>Custo medio un</th>
          <th>Preco venda</th>
          <th>Lucro estimado un</th>
          <th>Valor total estoque</th>
          <th>Ultima producao</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderSalesTable() {
  const period = el.salesFilterPeriod.value;
  const start = el.salesFilterStart.value;
  const end = el.salesFilterEnd.value;
  const flavor = el.salesFilterFlavor.value;
  const payment = el.salesFilterPayment.value;
  const customer = el.salesFilterCustomer.value.trim().toLowerCase();

  let filtered = filterByPeriod(state.sales, period, start, end, (s) => s.date);
  if (flavor && flavor !== "all") filtered = filtered.filter((s) => s.recipeId === flavor);
  if (payment && payment !== "all") filtered = filtered.filter((s) => s.paymentMethod === payment);
  if (customer) filtered = filtered.filter((s) => (s.customerName || "").toLowerCase().includes(customer));

  if (!filtered.length) {
    el.salesTableWrap.innerHTML = "<p class='muted'>Nenhuma venda para os filtros.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = [...filtered].reverse().map((sale) => {
      const status = sale.status === "cancelada" ? "cancelada" : sale.paymentMethod === "fiado" && !sale.received ? "pendente" : "paga";
      return [
        { label: "Data", value: dateBR(sale.date) },
        { label: "Cliente", value: sale.customerName || "-" },
        { label: "Sabor", value: sale.flavor },
        { label: "Quantidade", value: `${sale.qty} un` },
        { label: "Valor", value: money(sale.finalAmount) },
        { label: "Pagamento", value: sale.paymentMethod },
        { label: "Situacao", value: status },
        { label: "Lucro", value: money(sale.grossProfit) },
        { label: "Acoes", value: sale.status === "ativa" ? `<button class="inline delete" data-cancel-sale="${sale.id}">Cancelar</button>` : "-" }
      ];
    });
    renderMobileCards(el.salesTableWrap, cards);
    return;
  }

  el.salesTableWrap.classList.remove("mobile-card-wrap");
  const rows = [...filtered].reverse().map((sale) => {
    const status = sale.status === "cancelada"
      ? "cancelada"
      : sale.paymentMethod === "fiado" && !sale.received
        ? "pendente"
        : "paga";
    const statusClass = status === "cancelada" ? "badge-danger" : status === "pendente" ? "badge-low" : "badge-ok";
    return `
      <tr>
        <td>${dateBR(sale.date)}</td>
        <td>${sale.customerName || "-"}</td>
        <td>${sale.flavor}</td>
        <td>${sale.qty}</td>
        <td>${money(sale.finalAmount)}</td>
        <td>${sale.paymentMethod}</td>
        <td class="${statusClass}">${status}</td>
        <td>${money(sale.grossProfit)}</td>
        <td>${sale.status === "ativa" ? `<button class="inline delete" data-cancel-sale="${sale.id}">Cancelar</button>` : "-"}</td>
      </tr>
    `;
  }).join("");

  el.salesTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Data</th>
          <th>Cliente</th>
          <th>Sabor</th>
          <th>Qtd</th>
          <th>Valor</th>
          <th>Pagamento</th>
          <th>Situacao</th>
          <th>Lucro estimado</th>
          <th>Acoes</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderReceivablesTable() {
  if (!state.receivables.length) {
    el.receivablesTableWrap.innerHTML = "<p class='muted'>Nenhuma conta a receber cadastrada.</p>";
    return;
  }

  const rowsData = [...state.receivables].reverse().map((r) => {
    const sameCustomerOpen = state.receivables
      .filter((x) => x.customerName === r.customerName && x.status === "aberto")
      .reduce((sum, x) => sum + x.amount, 0);
    return { r, sameCustomerOpen };
  });

  if (isMobileCards()) {
    const cards = rowsData.map(({ r, sameCustomerOpen }) => {
      return [
        { label: "Cliente", value: r.customerName },
        { label: "Data", value: dateBR(r.date) },
        { label: "Valor", value: money(r.amount) },
        { label: "Observacao", value: r.note || "-" },
        { label: "Dias em aberto", value: r.status === "aberto" ? String(daysOpen(r.date)) : "-" },
        { label: "Total cliente", value: money(sameCustomerOpen) },
        { label: "Situacao", value: r.status },
        {
          label: "Acoes",
          value: r.status === "aberto"
            ? `<select data-receivable-method="${r.id}"><option value="pix">Pix</option><option value="dinheiro">dinheiro</option><option value="cartao">cartao</option></select><button class="inline" data-receivable-paid="${r.id}">Marcar como pago</button>`
            : "-"
        }
      ];
    });
    renderMobileCards(el.receivablesTableWrap, cards);
    return;
  }

  el.receivablesTableWrap.classList.remove("mobile-card-wrap");
  const rows = rowsData.map(({ r, sameCustomerOpen }) => {
    const statusClass = r.status === "aberto" ? "badge-low" : r.status === "pago" ? "badge-ok" : "badge-danger";
    return `
      <tr>
        <td>${r.customerName}</td>
        <td>${dateBR(r.date)}</td>
        <td>${money(r.amount)}</td>
        <td>${r.note || "-"}</td>
        <td>${r.status === "aberto" ? daysOpen(r.date) : "-"}</td>
        <td>${money(sameCustomerOpen)}</td>
        <td class="${statusClass}">${r.status}</td>
        <td>
          ${r.status === "aberto"
            ? `<select data-receivable-method="${r.id}"><option value="pix">Pix</option><option value="dinheiro">dinheiro</option><option value="cartao">cartao</option></select><button class="inline" data-receivable-paid="${r.id}">Marcar como pago</button>`
            : "-"}
        </td>
      </tr>
    `;
  }).join("");

  el.receivablesTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Cliente</th>
          <th>Data venda</th>
          <th>Valor pendente</th>
          <th>Observacao</th>
          <th>Dias aberto</th>
          <th>Total por cliente</th>
          <th>Situacao</th>
          <th>Acoes</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function getFilteredPayables() {
  const statusFilter = el.payablesFilterStatus ? el.payablesFilterStatus.value : "all";
  const supplierFilter = (el.payablesFilterSupplier ? el.payablesFilterSupplier.value : "").trim().toLowerCase();
  const start = el.payablesFilterStart ? el.payablesFilterStart.value : "";
  const end = el.payablesFilterEnd ? el.payablesFilterEnd.value : "";

  let filtered = [...state.payables];

  if (supplierFilter) {
    filtered = filtered.filter((p) => (p.supplier || "").toLowerCase().includes(supplierFilter));
  }

  if (start || end) {
    const startDate = start ? new Date(`${start}T00:00:00`) : null;
    const endDate = end ? new Date(`${end}T23:59:59`) : null;
    filtered = filtered.filter((p) => {
      const due = new Date(p.dueDate);
      if (startDate && due < startDate) return false;
      if (endDate && due > endDate) return false;
      return true;
    });
  }

  if (statusFilter !== "all") {
    filtered = filtered.filter((p) => {
      const status = payableComputedStatus(p);
      if (statusFilter === "proximas") {
        const diff = daysDiffFromToday(p.dueDate);
        return status === "pendente" && diff > 0 && diff <= 7;
      }
      return status === statusFilter;
    });
  }

  return filtered.sort((a, b) => {
    const rank = urgencyRank(a) - urgencyRank(b);
    if (rank !== 0) return rank;
    return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
  });
}

function renderPayablesSection() {
  if (!el.payablesCards || !el.payablesTableWrap) return;

  for (const payable of state.payables) {
    recalcPayable(payable);
  }

  const now = new Date();
  const open = state.payables.filter((p) => !["paga", "cancelada"].includes(payableComputedStatus(p)));
  const totalPending = open.reduce((sum, p) => sum + p.pendingAmount, 0);
  const dueToday = open.filter((p) => daysDiffFromToday(p.dueDate) === 0).reduce((sum, p) => sum + p.pendingAmount, 0);
  const due7 = open
    .filter((p) => {
      const d = daysDiffFromToday(p.dueDate);
      return d >= 0 && d <= 7;
    })
    .reduce((sum, p) => sum + p.pendingAmount, 0);
  const overdue = open.filter((p) => daysDiffFromToday(p.dueDate) < 0).reduce((sum, p) => sum + p.pendingAmount, 0);
  const paidMonth = state.payables
    .flatMap((p) => p.payments.filter((x) => x.status !== "cancelado"))
    .filter((x) => {
      const d = new Date(x.date);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    })
    .reduce((sum, x) => sum + x.amount, 0);

  el.payablesCards.innerHTML = `
    <article class="kpi"><small>Total a pagar</small><strong>${money(totalPending)}</strong></article>
    <article class="kpi"><small>Vencendo hoje</small><strong>${money(dueToday)}</strong></article>
    <article class="kpi"><small>Proximos 7 dias</small><strong>${money(due7)}</strong></article>
    <article class="kpi"><small>Total atrasado</small><strong>${money(overdue)}</strong></article>
    <article class="kpi"><small>Total pago no mes</small><strong>${money(paidMonth)}</strong></article>
  `;

  const filtered = getFilteredPayables();
  if (!filtered.length) {
    el.payablesTableWrap.innerHTML = "<p class='muted'>Nenhuma conta a pagar para os filtros.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = filtered.map((p) => {
      const status = payableComputedStatus(p);
      const dueDiff = daysDiffFromToday(p.dueDate);
      const daysToDue = dueDiff >= 0 ? `${dueDiff}` : "-";
      const daysLate = dueDiff < 0 ? `${Math.abs(dueDiff)}` : "-";
      const paymentsHtml = p.payments.length
        ? p.payments.map((pay) => `${dateBR(pay.date)} ${money(pay.amount)} (${pay.status})`).join("<br />")
        : "-";
      const actions = status !== "cancelada" && status !== "paga"
        ? `<button class="inline" data-pay-payable="${p.id}">Pagar conta</button>`
        : "-";
      const cancelBtns = p.payments
        .filter((pay) => pay.status !== "cancelado")
        .map((pay) => `<button class="inline delete" data-cancel-payable-payment="${p.id}" data-payment-id="${pay.id}">Cancelar pagamento ${money(pay.amount)}</button>`)
        .join(" ");
      return [
        { label: "Fornecedor", value: p.supplier || "-" },
        { label: "Descricao", value: p.description },
        { label: "Data compra", value: dateBR(p.purchaseDate) },
        { label: "Vencimento", value: dateBR(p.dueDate) },
        { label: "Valor original", value: money(p.originalAmount) },
        { label: "Valor pago", value: money(p.paidAmount) },
        { label: "Valor pendente", value: money(p.pendingAmount) },
        { label: "Dias para vencer", value: daysToDue },
        { label: "Dias em atraso", value: daysLate },
        { label: "Situacao", value: `<span class="${payableStatusClass(status)}">${payableStatusLabel(status)}</span>` },
        { label: "Observacao", value: p.notes || "-" },
        { label: "Historico", value: paymentsHtml },
        { label: "Acoes", value: `${actions} ${cancelBtns}` }
      ];
    });
    renderMobileCards(el.payablesTableWrap, cards);
    return;
  }

  el.payablesTableWrap.classList.remove("mobile-card-wrap");
  const rows = filtered.map((p) => {
    const status = payableComputedStatus(p);
    const dueDiff = daysDiffFromToday(p.dueDate);
    const daysToDue = dueDiff >= 0 ? dueDiff : "-";
    const daysLate = dueDiff < 0 ? Math.abs(dueDiff) : "-";
    const history = p.payments.length
      ? p.payments.map((pay) => `${dateBR(pay.date)} ${money(pay.amount)} ${pay.paymentMethod} (${pay.status})`).join("<br />")
      : "-";
    const payButton = status !== "cancelada" && status !== "paga"
      ? `<button class="inline" data-pay-payable="${p.id}">Pagar conta</button>`
      : "-";
    const cancelButtons = p.payments
      .filter((pay) => pay.status !== "cancelado")
      .map((pay) => `<button class="inline delete" data-cancel-payable-payment="${p.id}" data-payment-id="${pay.id}">Cancelar ${money(pay.amount)}</button>`)
      .join(" ");
    return `
      <tr>
        <td>${p.supplier || "-"}</td>
        <td>${p.description}</td>
        <td>${dateBR(p.purchaseDate)}</td>
        <td>${dateBR(p.dueDate)}</td>
        <td>${money(p.originalAmount)}</td>
        <td>${money(p.paidAmount)}</td>
        <td>${money(p.pendingAmount)}</td>
        <td>${daysToDue}</td>
        <td>${daysLate}</td>
        <td class="${payableStatusClass(status)}">${payableStatusLabel(status)}</td>
        <td>${p.notes || "-"}</td>
        <td>${history}</td>
        <td>${payButton} ${cancelButtons}</td>
      </tr>
    `;
  }).join("");

  el.payablesTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Fornecedor</th>
          <th>Descricao</th>
          <th>Data compra</th>
          <th>Vencimento</th>
          <th>Valor original</th>
          <th>Valor pago</th>
          <th>Valor pendente</th>
          <th>Dias para vencer</th>
          <th>Dias atraso</th>
          <th>Situacao</th>
          <th>Observacao</th>
          <th>Historico pagamentos</th>
          <th>Acoes</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function renderPayablesAlerts() {
  if (!el.payablesAlertsList) return;
  const open = getOpenPayables();
  const alerts = [];

  const dueToday = open.filter((p) => daysDiffFromToday(p.dueDate) === 0);
  const next3 = open.filter((p) => {
    const d = daysDiffFromToday(p.dueDate);
    return d > 0 && d <= 3;
  });
  const overdue = open.filter((p) => daysDiffFromToday(p.dueDate) < 0);
  const totalPending = open.reduce((sum, p) => sum + p.pendingAmount, 0);

  for (const p of dueToday) {
    alerts.push(`<li><span class="badge-low">Hoje:</span> ${p.supplier || "Fornecedor"} - ${money(p.pendingAmount)} vence hoje.</li>`);
  }
  for (const p of next3) {
    const d = daysDiffFromToday(p.dueDate);
    alerts.push(`<li><span class="badge-low">Proximo:</span> ${money(p.pendingAmount)} de ${p.supplier || "fornecedor"} vence em ${d} dia(s).</li>`);
  }
  for (const p of overdue) {
    const d = Math.abs(daysDiffFromToday(p.dueDate));
    alerts.push(`<li><span class="badge-danger">Atrasada:</span> ${p.supplier || "Fornecedor"} com ${d} dia(s) de atraso.</li>`);
  }

  if (open.length) {
    alerts.push(`<li><span class="badge-low">Total pendente:</span> ${money(totalPending)}</li>`);
  }

  el.payablesAlertsList.innerHTML = alerts.length
    ? alerts.join("")
    : "<li class='muted'>Sem contas a pagar pendentes.</li>";
}

function handlePayablePaymentSubmit(event) {
  event.preventDefault();
  const payableId = el.payablePaymentId.value;
  const payable = state.payables.find((p) => p.id === payableId);
  if (!payable) return showToast("Conta nao encontrada.");

  const amount = roundMoney(parseNumberInput(el.payablePaymentAmount.value || 0));
  const date = el.payablePaymentDate.value;
  const method = el.payablePaymentMethod.value;
  const note = el.payablePaymentNote.value.trim();

  if (!Number.isFinite(amount) || amount <= 0) return showToast("Valor pago invalido.");
  if (amount > payable.pendingAmount) return showToast("Valor pago maior que o pendente.");
  if (!date) return showToast("Informe a data do pagamento.");

  const duplicate = payable.payments.some((pay) => pay.status !== "cancelado"
    && Number(pay.amount) === Number(amount)
    && pay.paymentMethod === method
    && String(pay.date).slice(0, 10) === date
    && (pay.note || "") === note);
  if (duplicate) return showToast("Pagamento identico ja registrado.");

  const paymentId = uid();
  const entry = addFinancialEntry({
    type: "saida",
    category: "conta_a_pagar",
    amount,
    paymentMethod: method,
    date: new Date(`${date}T12:00:00`).toISOString(),
    description: `Pagamento conta: ${payable.description}`,
    sourceType: "payable_payment",
    sourceId: paymentId,
    note
  });

  payable.payments.push({
    id: paymentId,
    amount,
    date: entry.date,
    paymentMethod: method,
    note,
    financialEntryId: entry.id,
    status: "ativo",
    canceledAt: null
  });

  recalcPayable(payable);
  saveState();
  closePayablePaymentModal();
  renderAll();
  showToast(payable.pendingAmount <= 0 ? "Conta paga com sucesso." : "Pagamento parcial registrado.");
}

async function cancelPayablePayment(payableId, paymentId) {
  const payable = state.payables.find((p) => p.id === payableId);
  if (!payable) return;
  const payment = payable.payments.find((p) => p.id === paymentId);
  if (!payment || payment.status === "cancelado") return;

  const ok = await confirmAction("Deseja cancelar este pagamento?", "Cancelar pagamento");
  if (!ok) return;

  payment.status = "cancelado";
  payment.canceledAt = new Date().toISOString();

  const entry = state.financialEntries.find((e) => e.id === payment.financialEntryId);
  if (entry) {
    entry.status = "cancelado";
    entry.canceledAt = new Date().toISOString();
  }

  recalcPayable(payable);
  saveState();
  renderAll();
  showToast("Pagamento cancelado e valor devolvido ao pendente.");
}

function handlePayablesTableClick(event) {
  const payableId = event.target.getAttribute("data-pay-payable");
  if (payableId) {
    openPayablePaymentModal(payableId);
    return;
  }

  const cancelPayableId = event.target.getAttribute("data-cancel-payable-payment");
  const paymentId = event.target.getAttribute("data-payment-id");
  if (cancelPayableId && paymentId) {
    cancelPayablePayment(cancelPayableId, paymentId);
  }
}

function renderAdjustmentsTable() {
  const rowsRaw = [
    ...state.stockAdjustments.map((a) => ({
      type: "Ajuste",
      date: a.date,
      item: `${a.itemType === "ingredient" ? "Ingrediente" : "Picole"}: ${a.itemName}`,
      movement: `${a.direction} ${formatQty(a.qty, a.unit)}`,
      reason: a.reason,
      note: a.note || "-",
      cost: "-"
    })),
    ...state.losses.map((l) => ({
      type: "Perda",
      date: l.date,
      item: `Picole: ${l.flavor}`,
      movement: `saida ${l.qty} un`,
      reason: l.reason,
      note: "-",
      cost: money(l.estimatedCost)
    }))
  ].sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  if (!rowsRaw.length) {
    el.adjustmentsTableWrap.innerHTML = "<p class='muted'>Sem ajustes ou perdas registrados.</p>";
    return;
  }

  if (isMobileCards()) {
    const cards = rowsRaw.map((r) => [
      { label: "Tipo", value: r.type },
      { label: "Data", value: dateBR(r.date) },
      { label: "Item", value: r.item },
      { label: "Movimento", value: r.movement },
      { label: "Motivo", value: r.reason },
      { label: "Observacao", value: r.note },
      { label: "Custo perda", value: r.cost }
    ]);
    renderMobileCards(el.adjustmentsTableWrap, cards);
    return;
  }

  el.adjustmentsTableWrap.classList.remove("mobile-card-wrap");
  const rows = rowsRaw.map((r) => `
    <tr>
      <td>${r.type}</td>
      <td>${dateBR(r.date)}</td>
      <td>${r.item}</td>
      <td>${r.movement}</td>
      <td>${r.reason}</td>
      <td>${r.note}</td>
      <td>${r.cost}</td>
    </tr>
  `).join("");

  el.adjustmentsTableWrap.innerHTML = `
    <table>
      <thead>
        <tr>
          <th>Tipo</th>
          <th>Data</th>
          <th>Item</th>
          <th>Movimento</th>
          <th>Motivo</th>
          <th>Observacao</th>
          <th>Custo perda</th>
        </tr>
      </thead>
      <tbody>${rows}</tbody>
    </table>
  `;
}

function aggregateBy(items, keyGetter, valueGetter) {
  const map = new Map();
  for (const item of items) {
    const key = keyGetter(item) || "nao informado";
    map.set(key, (map.get(key) || 0) + Number(valueGetter(item) || 0));
  }
  return [...map.entries()].sort((a, b) => b[1] - a[1]);
}

function resetQuantityForUnitChange(input) {
  if (!input) return;
  input.value = "";
  delete input.dataset.maskDigits;
  delete input.dataset.maskFresh;
  syncQuantityInputPlaceholders();
}

function getFinancialCycle(cycleId) {
  return state.financialCycles.find((cycle) => cycle.id === cycleId) || null;
}

function getCurrentFinancialCycle() {
  return getFinancialCycle(state.currentFinancialCycleId)
    || [...state.financialCycles].reverse().find((cycle) => !cycle.endedAt)
    || null;
}

function isInFinancialCycle(date, cycleId) {
  if (cycleId === "all") return true;
  const cycle = getFinancialCycle(cycleId);
  if (!cycle) return false;
  const itemTime = new Date(date).getTime();
  const startTime = new Date(cycle.startedAt).getTime();
  const endTime = cycle.endedAt ? new Date(cycle.endedAt).getTime() : Infinity;
  return Number.isFinite(itemTime) && itemTime >= startTime && itemTime < endTime;
}

function selectedFinancialReportId() {
  const selected = el.financialCycleReport.value;
  if (selected === "all" || getFinancialCycle(selected)) return selected;
  return state.currentFinancialCycleId;
}

function renderFinancialCycleControls() {
  const current = getCurrentFinancialCycle();
  if (!current) return;
  const previousReport = el.financialCycleReport.dataset.nextReport
    || el.financialCycleReport.value
    || state.currentFinancialCycleId;
  delete el.financialCycleReport.dataset.nextReport;

  el.financialCycleInfo.innerHTML = `Carteira atual: <strong>${escapeHtml(current.name)}</strong><br />Iniciada em: <strong>${dateBR(current.startedAt)}</strong>. Ao criar outra carteira, esta ficará disponível nos relatórios.`;
  if (document.activeElement !== el.financialCurrentCycleName) {
    el.financialCurrentCycleName.value = current.name;
  }

  const options = [...state.financialCycles]
    .reverse()
    .map((cycle) => `<option value="${escapeHtml(cycle.id)}">${escapeHtml(cycle.name)}${cycle.id === state.currentFinancialCycleId ? " (atual)" : ""}</option>`)
    .join("");
  el.financialCycleReport.innerHTML = `${options}<option value="all">Histórico completo</option>`;
  el.financialCycleReport.value = previousReport === "all" || getFinancialCycle(previousReport)
    ? previousReport
    : state.currentFinancialCycleId;
}

function saveCurrentFinancialCycleName() {
  const current = getCurrentFinancialCycle();
  const name = el.financialCurrentCycleName.value.trim();
  if (!current) return showToast("Carteira atual não encontrada.");
  if (!name) return showToast("Informe um nome para a carteira atual.");

  current.name = name.slice(0, 60);
  saveState();
  renderAll();
  showToast("Nome da carteira salvo.");
}

async function startNewFinancialCycle() {
  const current = getCurrentFinancialCycle();
  const name = el.financialNewCycleName.value.trim();
  if (!current) return showToast("Carteira atual não encontrada.");
  if (!name) return showToast("Informe o nome da nova carteira.");

  const ok = await confirmAction(
    `A carteira ${current.name} será encerrada e preservada nos relatórios. A nova carteira ${name} começará com os totais do ciclo em zero.`,
    "Criar nova carteira"
  );
  if (!ok) return;

  const startedAt = new Date().toISOString();
  current.endedAt = startedAt;
  const newCycle = {
    id: uid(),
    name: name.slice(0, 60),
    startedAt,
    endedAt: null
  };
  state.financialCycles.push(newCycle);
  state.currentFinancialCycleId = newCycle.id;
  el.financialNewCycleName.value = "";
  el.financialCycleReport.dataset.nextReport = newCycle.id;
  saveState();
  renderAll();
  showToast(`Carteira ${newCycle.name} iniciada.`);
}

function renderFinancialSection() {
  const allActiveEntries = activeFinancialEntries();
  const allSales = activeSales();
  const reportId = selectedFinancialReportId();
  const reportCycle = getFinancialCycle(reportId);
  el.financialReportInfo.textContent = reportId === "all"
    ? "Exibindo o relatório de todas as carteiras."
    : `Exibindo: ${reportCycle?.name || "Carteira"}${reportCycle?.endedAt ? " (encerrada)" : " (atual)"}.`;
  const activeEntries = allActiveEntries.filter((entry) => isInFinancialCycle(entry.date, reportId));
  const sales = allSales.filter((sale) => isInFinancialCycle(sale.date, reportId));
  const openRec = openReceivables().filter((receivable) => isInFinancialCycle(receivable.date, reportId));
  const openPayables = getOpenPayables().filter((payable) => isInFinancialCycle(payable.purchaseDate, reportId));
  const cycleLosses = state.losses.filter((loss) => isInFinancialCycle(loss.date, reportId));

  const entriesIn = activeEntries.filter((e) => e.type === "entrada").reduce((sum, e) => sum + e.amount, 0);
  const exits = activeEntries.filter((e) => e.type === "saida").reduce((sum, e) => sum + e.amount, 0);
  const salesTotal = sales.reduce((sum, s) => sum + s.finalAmount, 0);
  const fiadoTotal = sales.filter((s) => s.paymentMethod === "fiado").reduce((sum, s) => sum + s.finalAmount, 0);
  const receivableTotal = openRec.reduce((sum, r) => sum + r.amount, 0);
  const cogs = sales.reduce((sum, s) => sum + s.cogs, 0);
  const lossesCost = cycleLosses.reduce((sum, loss) => sum + loss.estimatedCost, 0);
  const gross = salesTotal - cogs;
  const extraExpenses = activeEntries.filter((e) => e.type === "saida" && e.category !== "compra_insumo").reduce((sum, e) => sum + e.amount, 0);
  const net = gross - extraExpenses - lossesCost;
  const payablePending = openPayables.reduce((sum, p) => sum + p.pendingAmount, 0);
  const payableOverdue = openPayables.filter((p) => daysDiffFromToday(p.dueDate) < 0).reduce((sum, p) => sum + p.pendingAmount, 0);
  const payable7days = openPayables
    .filter((p) => {
      const d = daysDiffFromToday(p.dueDate);
      return d >= 0 && d <= 7;
    })
    .reduce((sum, p) => sum + p.pendingAmount, 0);
  const cashBalance = entriesIn - exits;
  const projectedBalance = cashBalance - payablePending;

  el.financialCards.innerHTML = `
    <article class="kpi"><small>Entradas recebidas</small><strong>${money(entriesIn)}</strong></article>
    <article class="kpi"><small>Saidas</small><strong>${money(exits)}</strong></article>
    <article class="kpi"><small>Saldo de caixa</small><strong>${money(cashBalance)}</strong></article>
    <article class="kpi"><small>Vendas realizadas</small><strong>${money(salesTotal)}</strong></article>
    <article class="kpi"><small>Vendido no fiado</small><strong>${money(fiadoTotal)}</strong></article>
    <article class="kpi"><small>Valor a receber</small><strong>${money(receivableTotal)}</strong></article>
    <article class="kpi"><small>Contas a pagar pendentes</small><strong>${money(payablePending)}</strong></article>
    <article class="kpi"><small>Contas atrasadas</small><strong>${money(payableOverdue)}</strong></article>
    <article class="kpi"><small>Previsao saida 7 dias</small><strong>${money(payable7days)}</strong></article>
    <article class="kpi"><small>Saldo projetado</small><strong>${money(projectedBalance)}</strong></article>
    <article class="kpi"><small>Custo prod. vendidos</small><strong>${money(cogs)}</strong></article>
    <article class="kpi"><small>Perdas estimadas</small><strong>${money(lossesCost)}</strong></article>
    <article class="kpi"><small>Lucro bruto estimado</small><strong>${money(gross)}</strong></article>
    <article class="kpi"><small>Lucro liquido estimado</small><strong>${money(net)}</strong></article>
  `;

  const period = el.financialFilterPeriod.value;
  const start = el.financialFilterStart.value;
  const end = el.financialFilterEnd.value;
  const entriesFiltered = filterByPeriod(activeEntries, period, start, end, (x) => x.date);
  const salesFiltered = filterByPeriod(sales, period, start, end, (x) => x.date);
  const payablePaymentsFiltered = entriesFiltered
    .filter((x) => x.sourceType === "payable_payment" && x.type === "saida")
    .reduce((sum, x) => sum + x.amount, 0);

  const byPay = aggregateBy(entriesFiltered, (x) => x.paymentMethod, (x) => x.amount);
  const byCat = aggregateBy(entriesFiltered.filter((x) => x.type === "saida"), (x) => x.category, (x) => x.amount);
  const byFlavor = aggregateBy(salesFiltered, (x) => x.flavor, (x) => x.finalAmount);
  const byClient = aggregateBy(salesFiltered.filter((x) => x.customerName), (x) => x.customerName, (x) => x.finalAmount);
  const byDay = aggregateBy(entriesFiltered, (x) => new Date(x.date).toLocaleDateString("pt-BR"), (x) => x.amount);
  const byMonth = aggregateBy(entriesFiltered, (x) => {
    const d = new Date(x.date);
    return `${String(d.getMonth() + 1).padStart(2, "0")}/${d.getFullYear()}`;
  }, (x) => x.amount);

  function listToHtml(title, rows) {
    const total = rows.reduce((sum, r) => sum + r[1], 0) || 1;
    return `
      <article class="resume-item">
        <small>${title}</small>
        ${rows.slice(0, 5).map((r) => `<div>${r[0]}: ${money(r[1])}<div class="bar"><span style="width:${Math.min(100, (r[1] / total) * 100)}%"></span></div></div>`).join("") || "<div class='muted'>Sem dados.</div>"}
      </article>
    `;
  }

  el.financialResume.innerHTML =
    `<article class="resume-item"><small>Pagamentos de contas no periodo</small><div>${money(payablePaymentsFiltered)}</div></article>` +
    listToHtml("Por forma de pagamento", byPay) +
    listToHtml("Por categoria de despesa", byCat) +
    listToHtml("Por sabor vendido", byFlavor) +
    listToHtml("Por cliente", byClient) +
    listToHtml("Por dia", byDay) +
    listToHtml("Por mes", byMonth);

  if (isMobileCards()) {
    const cards = [...entriesFiltered].reverse().map((entry) => [
      { label: "Data", value: dateBR(entry.date) },
      { label: "Tipo", value: entry.type },
      { label: "Categoria", value: entry.category },
      { label: "Descricao", value: entry.description || "-" },
      { label: "Pagamento", value: entry.paymentMethod || "-" },
      { label: "Valor", value: money(entry.amount) },
      { label: "Status", value: entry.status },
      { label: "Origem", value: entry.sourceType || "-" }
    ]);
    renderMobileCards(el.financialTableWrap, cards);
    return;
  }

  el.financialTableWrap.classList.remove("mobile-card-wrap");
  const rows = [...entriesFiltered].reverse().map((entry) => `
    <tr>
      <td>${dateBR(entry.date)}</td>
      <td>${entry.type}</td>
      <td>${entry.category}</td>
      <td>${entry.description || "-"}</td>
      <td>${entry.paymentMethod || "-"}</td>
      <td>${money(entry.amount)}</td>
      <td>${entry.status}</td>
      <td>${entry.sourceType || "-"}</td>
    </tr>
  `).join("");

  el.financialTableWrap.innerHTML = entriesFiltered.length
    ? `
      <table>
        <thead>
          <tr>
            <th>Data</th>
            <th>Tipo</th>
            <th>Categoria</th>
            <th>Descricao</th>
            <th>Pagamento</th>
            <th>Valor</th>
            <th>Status</th>
            <th>Origem</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    `
    : "<p class='muted'>Sem movimentacoes no periodo.</p>";
}

function renderPainel() {
  const currentCycleId = state.currentFinancialCycleId;
  const entries = activeFinancialEntries().filter((entry) => isInFinancialCycle(entry.date, currentCycleId));
  const sales = activeSales().filter((sale) => isInFinancialCycle(sale.date, currentCycleId));
  const openRec = openReceivables();
  const openPayables = getOpenPayables();

  const salesToday = sales.filter((s) => isSameDay(s.date)).reduce((sum, s) => sum + s.finalAmount, 0);
  const cashToday = entries.filter((e) => e.type === "entrada" && isSameDay(e.date)).reduce((sum, e) => sum + e.amount, 0);
  const expToday = entries.filter((e) => e.type === "saida" && isSameDay(e.date)).reduce((sum, e) => sum + e.amount, 0);
  const cogsToday = sales.filter((s) => isSameDay(s.date)).reduce((sum, s) => sum + s.cogs, 0);
  const lossToday = state.losses
    .filter((loss) => isInFinancialCycle(loss.date, currentCycleId) && isSameDay(loss.date))
    .reduce((sum, loss) => sum + loss.estimatedCost, 0);
  const extraExpToday = entries.filter((e) => e.type === "saida" && e.category !== "compra_insumo" && isSameDay(e.date)).reduce((sum, e) => sum + e.amount, 0);
  const profitDay = salesToday - cogsToday - extraExpToday - lossToday;
  const stockQty = state.productsStock.reduce((sum, p) => sum + p.current, 0);
  const pending = openRec.reduce((sum, r) => sum + r.amount, 0);
  const payablesPending = openPayables.reduce((sum, p) => sum + p.pendingAmount, 0);

  el.painelCards.innerHTML = `
    <article class="kpi"><small>Vendas de hoje</small><strong>${money(salesToday)}</strong></article>
    <article class="kpi"><small>Dinheiro recebido hoje</small><strong>${money(cashToday)}</strong></article>
    <article class="kpi"><small>Despesas de hoje</small><strong>${money(expToday)}</strong></article>
    <article class="kpi"><small>Saldo do dia</small><strong>${money(cashToday - expToday)}</strong></article>
    <article class="kpi"><small>Lucro estimado do dia</small><strong>${money(profitDay)}</strong></article>
    <article class="kpi"><small>Perdas do dia</small><strong>${money(lossToday)}</strong></article>
    <article class="kpi"><small>Picoles em estoque</small><strong>${stockQty} un</strong></article>
    <article class="kpi"><small>Contas a receber</small><strong>${money(pending)}</strong></article>
    <article class="kpi"><small>Contas a pagar</small><strong>${money(payablesPending)}</strong></article>
  `;

  const lowIng = state.ingredients.filter((i) => i.stockBase <= i.minBase);
  el.lowStockList.innerHTML = lowIng.length
    ? lowIng.map((i) => `<li>${i.name}: ${formatQty(i.stockBase, i.baseUnit)}</li>`).join("")
    : "<li class='muted'>Nenhum ingrediente com estoque baixo.</li>";

  const lowFlavors = state.productsStock.filter((p) => p.current <= 5);
  el.lowFlavorStockList.innerHTML = lowFlavors.length
    ? lowFlavors.map((p) => `<li>${p.name}: <span class="${p.current <= 0 ? "badge-danger" : "badge-low"}">${p.current} un</span></li>`).join("")
    : "<li class='muted'>Sem alertas de sabor.</li>";

  const recentSales = [...state.sales].slice(-5).reverse();
  el.recentSalesList.innerHTML = recentSales.length
    ? recentSales.map((s) => `<li>${s.flavor} ${s.qty} un - ${money(s.finalAmount)} - ${s.status}</li>`).join("")
    : "<li class='muted'>Sem vendas registradas.</li>";

  const recentProd = [...state.productions].slice(-5).reverse();
  el.recentProductionList.innerHTML = recentProd.length
    ? recentProd.map((p) => {
      const recipe = getRecipeById(p.recipeId);
      return `<li>${recipe ? recipe.name : "Receita"}: ${p.qty} un em ${dateBR(p.date)}</li>`;
    }).join("")
    : "<li class='muted'>Sem producao recente.</li>";

  const recByClient = aggregateBy(openRec, (r) => r.customerName, (r) => r.amount);
  el.receivablesSummaryList.innerHTML = recByClient.length
    ? recByClient.map((r) => `<li>${r[0]}: ${money(r[1])}</li>`).join("")
    : "<li class='muted'>Nenhum valor pendente.</li>";

  renderPayablesAlerts();
}

function renderProductionPreview() {
  const recipeId = el.productionRecipe.value;
  const qty = parseNumberInput(el.productionQty.value || 0);
  const recipe = getRecipeById(recipeId);
  if (!recipe) {
    el.productionPreview.innerHTML = "Selecione uma receita.";
    return;
  }

  const max = recipeMaxUnitsByStock(recipe);
  const costUn = recipeCostPerUnit(recipe);
  const totalCost = costUn * qty;

  if (!qty) {
    el.productionPreview.innerHTML = `Custo por unidade: ${money(costUn)}. Maximo possivel agora: ${max} un.`;
    return;
  }

  if (qty > max) {
    const missing = recipe.items.map((item) => {
      const ingredient = getIngredientById(item.ingredientId);
      if (!ingredient) return null;
      const required = item.qtyBase * qty;
      if (required <= ingredient.stockBase) return null;
      return `${ingredient.name}: faltam ${formatQty(required - ingredient.stockBase, ingredient.baseUnit)}`;
    }).filter(Boolean).join("; ");

    el.productionPreview.innerHTML = `<span class="badge-danger">Estoque insuficiente.</span> Maximo: ${max} un. ${missing}`;
    return;
  }

  el.productionPreview.innerHTML = `<span class="badge-ok">Estoque suficiente.</span> Custo por unidade: ${money(costUn)}. Custo total: ${money(totalCost)}.`;
}

function syncSalePriceFromStock() {
  const stock = getProductStockByRecipeId(el.saleProduct.value);
  if (!stock) return;
  const fallback = stock.salePrice > 0 ? stock.salePrice : stock.costPerUnit;
  el.saleUnitPrice.value = fallback.toFixed(2).replace(".", ",");
  formatNumericInput(el.saleUnitPrice);
}

function computeSaleTotals() {
  const qty = parseNumberInput(el.saleQty.value || 0);
  const unit = parseNumberInput(el.saleUnitPrice.value || 0);
  const discount = parseNumberInput(el.saleDiscount.value || 0);
  const subtotal = roundMoney((Number.isFinite(qty) ? qty : 0) * (Number.isFinite(unit) ? unit : 0));
  const finalValue = roundMoney(Math.max(0, subtotal - (Number.isFinite(discount) ? discount : 0)));
  el.saleSubtotal.value = money(subtotal);
  el.saleFinal.value = money(finalValue);
  return { subtotal, finalValue };
}

function upsertProductStock(recipe, qty, costPerUnit) {
  const existing = getProductStockByRecipeId(recipe.id);
  if (existing) {
    const totalCurrentCost = existing.costPerUnit * existing.current;
    const newCost = costPerUnit * qty;
    existing.produced += qty;
    existing.current += qty;
    existing.costPerUnit = existing.current > 0 ? (totalCurrentCost + newCost) / existing.current : costPerUnit;
    existing.lastProductionAt = new Date().toISOString();
    return;
  }

  state.productsStock.push({
    recipeId: recipe.id,
    name: recipe.name,
    produced: qty,
    sold: 0,
    current: qty,
    costPerUnit,
    salePrice: 0,
    lastProductionAt: new Date().toISOString()
  });
}

async function handleIngredientSubmit(event) {
  event.preventDefault();
  const id = el.ingredientId.value || uid();
  const name = el.ingredientName.value.trim();
  const baseUnit = el.ingredientBaseUnit.value;
  const minBase = parseNumberInput(el.ingredientMin.value || 0);
  const packQty = parseNumberInput(el.ingredientPackQty.value || 0);
  const packUnit = el.ingredientPackUnit.value;
  const packCount = parseNumberInput(el.ingredientPackCount.value || 0);
  const totalPaid = roundMoney(parseNumberInput(el.ingredientTotalPaid.value || 0));
  const paymentMethod = el.ingredientPaymentMethod.value;
  const supplier = el.ingredientSupplier.value.trim();
  const dueDate = el.ingredientDueDate.value;
  const note = el.ingredientNote.value.trim();
  const date = el.ingredientDate.value;
  const purchaseRef = uid();

  if (!name) return showToast("Informe o nome do ingrediente.");
  if (!areUnitsCompatible(baseUnit, packUnit)) return showToast("Unidade da embalagem nao combina com a unidade de controle.");
  if (!Number.isFinite(minBase) || minBase < 0) return showToast("Quantidade minima invalida.");
  if (!isValidQuantityForUnit(minBase, baseUnit)) return showToast("Quantidade minima em unidades deve ser um numero inteiro.");
  if (!isValidQuantityForUnit(packQty, packUnit)) return showToast("Quantidade por embalagem em unidades deve ser um numero inteiro.");
  if (!Number.isInteger(packCount) || packCount <= 0) return showToast("Quantidade de embalagens deve ser um numero inteiro maior que zero.");

  const boughtQtyBase = toBaseUnit(packQty * packCount, packUnit);
  if (!Number.isFinite(boughtQtyBase) || boughtQtyBase <= 0) return showToast("Quantidade comprada precisa ser maior que zero.");
  if (!Number.isFinite(totalPaid) || totalPaid < 0) return showToast("Valor pago invalido.");
  if (!["dinheiro", "pix", "cartao", "compra_fiada"].includes(paymentMethod)) return showToast("Forma de pagamento invalida.");
  if (paymentMethod === "compra_fiada") {
    if (!supplier) return showToast("Informe o fornecedor para compra fiada.");
    if (!dueDate) return showToast("Informe a data de vencimento para compra fiada.");
    if (!(totalPaid > 0)) return showToast("Valor da compra fiada deve ser maior que zero.");
  }

  const existingIndex = state.ingredients.findIndex((item) => item.id === id);
  if (existingIndex >= 0) {
    state.ingredients[existingIndex].name = name;
    state.ingredients[existingIndex].baseUnit = baseUnit;
    state.ingredients[existingIndex].minBase = minBase;
    state.ingredients[existingIndex].stockBase += boughtQtyBase;
    state.ingredients[existingIndex].lastPackQty = packQty;
    state.ingredients[existingIndex].lastPackUnit = packUnit;
    state.ingredients[existingIndex].lastPackCount = packCount;
    state.ingredients[existingIndex].lastBoughtQtyBase = boughtQtyBase;
    state.ingredients[existingIndex].lastPaid = totalPaid;
    state.ingredients[existingIndex].supplier = supplier;
    state.ingredients[existingIndex].purchaseDate = date;
    state.ingredients[existingIndex].lastPurchasePaymentMethod = paymentMethod;
    state.ingredients[existingIndex].lastPurchaseNote = note;
    state.ingredients[existingIndex].lastPurchaseRef = purchaseRef;
  } else {
    state.ingredients.push({
      id,
      name,
      baseUnit,
      minBase,
      stockBase: boughtQtyBase,
      lastPackQty: packQty,
      lastPackUnit: packUnit,
      lastPackCount: packCount,
      lastBoughtQtyBase: boughtQtyBase,
      lastPaid: totalPaid,
      supplier,
      purchaseDate: date,
      lastPurchasePaymentMethod: paymentMethod,
      lastPurchaseNote: note,
      lastPurchaseRef: purchaseRef
    });
  }

  if (paymentMethod === "compra_fiada") {
    createPayable({
      originType: "ingredient_purchase",
      originId: purchaseRef,
      supplier,
      description: `Compra de insumo: ${name}`,
      purchaseDate: new Date(`${date}T12:00:00`).toISOString(),
      dueDate: new Date(`${dueDate}T12:00:00`).toISOString(),
      originalAmount: totalPaid,
      notes: note
    });
  } else {
    addFinancialEntry({
      type: "saida",
      category: "compra_insumo",
      amount: totalPaid,
      paymentMethod,
      date: new Date(`${date}T12:00:00`).toISOString(),
      description: `Compra de insumo: ${name}`,
      sourceType: "ingredient_purchase",
      sourceId: purchaseRef,
      note
    });
  }

  saveState();
  resetIngredientForm();
  renderAll();
  showToast(paymentMethod === "compra_fiada"
    ? "Ingrediente salvo, estoque atualizado e conta a pagar criada."
    : "Ingrediente salvo e compra registrada no financeiro.");
}

function handleRecipeAddIngredient() {
  const select = document.querySelector("#recipe-ingredient-select");
  const ingredientId = select ? String(select.value || "") : "";
  const amount = parseNumberInput(el.recipeIngredientAmount.value || 0);
  const unit = el.recipeIngredientUnit.value;
  const ingredient = getIngredientById(ingredientId);

  if (!ingredientId) return showToast("Selecione um ingrediente.");
  if (!ingredient) return showToast("Selecione um ingrediente valido.");
  if (!areUnitsCompatible(ingredient.baseUnit, unit)) return showToast("Unidade informada nao combina com o ingrediente.");
  if (!Number.isFinite(amount) || amount <= 0) return showToast("Quantidade por picole precisa ser maior que zero.");
  if (!isValidQuantityForUnit(amount, unit)) return showToast("Quantidade em unidades deve ser um numero inteiro.");

  const already = currentRecipeItems.find((item) => String(item.ingredientId) === ingredientId);
  if (already) {
    return showToast("Ingrediente ja adicionado. Remova e adicione novamente, se precisar.");
  }

  const qtyBase = toBaseUnit(amount, unit);
  currentRecipeItems.push({ ingredientId, qtyBase });

  el.recipeIngredientAmount.value = "";
  refreshIngredientOptions();
  renderCurrentRecipeItems();
}

function handleRecipeSubmit(event) {
  event.preventDefault();
  const id = el.recipeId.value || uid();
  const name = el.recipeName.value.trim();
  if (!name) return showToast("Informe o nome da receita.");
  if (!currentRecipeItems.length) return showToast("Adicione ao menos um ingrediente na receita.");

  const payload = { id, name, items: currentRecipeItems.map((item) => ({ ...item })) };
  const existingIndex = state.recipes.findIndex((item) => item.id === id);
  if (existingIndex >= 0) state.recipes[existingIndex] = payload;
  else state.recipes.push(payload);

  saveState();
  resetRecipeForm();
  renderAll();
  showToast("Receita salva com sucesso.");
}

function handleProductionSubmit(event) {
  event.preventDefault();
  const recipeId = el.productionRecipe.value;
  const qty = parseNumberInput(el.productionQty.value || 0);
  const recipe = getRecipeById(recipeId);

  if (!recipe) return showToast("Selecione uma receita.");
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) return showToast("Informe uma quantidade inteira valida.");

  const max = recipeMaxUnitsByStock(recipe);
  if (qty > max) {
    renderProductionPreview();
    return showToast(`Estoque insuficiente. Maximo possivel: ${max} un.`);
  }

  const costPerUnit = recipeCostPerUnit(recipe);
  for (const item of recipe.items) {
    const ingredient = getIngredientById(item.ingredientId);
    ingredient.stockBase -= item.qtyBase * qty;
  }

  state.productions.push({
    id: uid(),
    recipeId,
    qty,
    date: new Date().toISOString(),
    totalCost: roundMoney(costPerUnit * qty),
    costPerUnit
  });

  upsertProductStock(recipe, qty, costPerUnit);
  saveState();
  el.productionForm.reset();
  renderAll();
  showToast("Producao registrada e ingredientes baixados do estoque.");
}

function handleSaleSubmit(event) {
  event.preventDefault();
  const stock = getProductStockByRecipeId(el.saleProduct.value);
  const qty = parseNumberInput(el.saleQty.value || 0);
  const unitPrice = roundMoney(parseNumberInput(el.saleUnitPrice.value || 0));
  const discount = roundMoney(parseNumberInput(el.saleDiscount.value || 0));
  const paymentMethod = el.salePayment.value;
  const customerName = el.saleCustomer.value.trim();
  const note = el.saleNote.value.trim();
  const date = el.saleDate.value;

  if (!stock) return showToast("Selecione um sabor valido.");
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) return showToast("Quantidade invalida.");
  if (qty > stock.current) return showToast("Venda acima do estoque disponivel.");
  if (!Number.isFinite(unitPrice) || unitPrice < 0) return showToast("Preco unitario invalido.");

  const subtotal = roundMoney(qty * unitPrice);
  if (!Number.isFinite(discount) || discount < 0 || discount > subtotal) return showToast("Desconto invalido.");
  const finalAmount = roundMoney(subtotal - discount);

  if (paymentMethod === "fiado" && !customerName) return showToast("Para venda fiada, informe o nome do cliente.");

  settings.lastSalePayment = paymentMethod;
  saveSettings();

  const sale = {
    id: uid(),
    recipeId: stock.recipeId,
    flavor: stock.name,
    qty,
    unitPrice,
    subtotal,
    discount,
    finalAmount,
    paymentMethod,
    customerName,
    note,
    date: new Date(date).toISOString(),
    status: "ativa",
    cogs: roundMoney(qty * stock.costPerUnit),
    grossProfit: roundMoney(finalAmount - qty * stock.costPerUnit),
    received: paymentMethod !== "fiado",
    receivableId: null,
    financialEntryIds: [],
    canceledAt: null
  };

  stock.current -= qty;
  stock.sold += qty;

  if (paymentMethod === "fiado") {
    const rec = {
      id: uid(),
      saleId: sale.id,
      customerName,
      date: sale.date,
      amount: finalAmount,
      note,
      status: "aberto",
      paidAt: null,
      paymentMethod: null
    };
    state.receivables.push(rec);
    sale.receivableId = rec.id;
  } else {
    const entry = addFinancialEntry({
      type: "entrada",
      category: "venda",
      amount: finalAmount,
      paymentMethod,
      date: sale.date,
      description: `Venda de ${sale.flavor} (${sale.qty} un)`,
      sourceType: "sale",
      sourceId: sale.id
    });
    sale.financialEntryIds.push(entry.id);
  }

  state.sales.push(sale);
  saveState();
  resetSalesForm();
  renderAll();
  showToast("Venda registrada com sucesso.");
}

async function cancelSale(saleId) {
  const sale = state.sales.find((s) => s.id === saleId);
  if (!sale || sale.status !== "ativa") return;

  const ok = await confirmAction("Deseja cancelar esta venda?", "Cancelar venda");
  if (!ok) return;

  const stock = getProductStockByRecipeId(sale.recipeId);
  if (stock) {
    stock.current += sale.qty;
    stock.sold = Math.max(0, stock.sold - sale.qty);
  }

  sale.status = "cancelada";
  sale.canceledAt = new Date().toISOString();
  sale.grossProfit = 0;

  for (const entryId of sale.financialEntryIds) {
    const entry = state.financialEntries.find((e) => e.id === entryId);
    if (entry) {
      entry.status = "cancelado";
      entry.canceledAt = new Date().toISOString();
    }
  }

  if (sale.receivableId) {
    const rec = state.receivables.find((r) => r.id === sale.receivableId);
    if (rec && rec.status === "aberto") rec.status = "cancelado";
  }

  saveState();
  renderAll();
  showToast("Venda cancelada com devolucao ao estoque.");
}

function markReceivablePaid(receivableId, paymentMethod) {
  const rec = state.receivables.find((r) => r.id === receivableId);
  if (!rec || rec.status !== "aberto") return;
  if (!["dinheiro", "pix", "cartao"].includes(paymentMethod)) return showToast("Forma de pagamento invalida.");

  rec.status = "pago";
  rec.paidAt = new Date().toISOString();
  rec.paymentMethod = paymentMethod;

  const sale = state.sales.find((s) => s.id === rec.saleId);
  const entry = addFinancialEntry({
    type: "entrada",
    category: "recebimento_fiado",
    amount: rec.amount,
    paymentMethod,
    date: rec.paidAt,
    description: `Recebimento fiado: ${rec.customerName}`,
    sourceType: "receivable",
    sourceId: rec.id
  });

  if (sale) {
    sale.received = true;
    sale.financialEntryIds.push(entry.id);
  }

  saveState();
  renderAll();
  showToast("Fiado marcado como pago e entrada financeira registrada.");
}

function handleManualEntrySubmit(event) {
  event.preventDefault();
  const type = el.manualType.value;
  const category = el.manualCategory.value;
  const description = el.manualDescription.value.trim();
  const amount = roundMoney(parseNumberInput(el.manualAmount.value || 0));
  const paymentMethod = el.manualPayment.value;
  const date = el.manualDate.value;
  const note = el.manualNote.value.trim();
  const payLater = Boolean(el.manualPayLater.checked);
  const supplier = el.manualSupplier.value.trim();
  const dueDate = el.manualDueDate.value;

  if (!description) return showToast("Descricao obrigatoria.");
  if (!Number.isFinite(amount) || amount <= 0) return showToast("Valor deve ser maior que zero.");

  if (payLater) {
    if (type !== "saida") return showToast("Pagar depois somente para despesas (saida).");
    if (!dueDate) return showToast("Informe a data de vencimento.");

    createPayable({
      originType: "manual_expense",
      originId: uid(),
      supplier,
      description,
      purchaseDate: new Date(`${date}T12:00:00`).toISOString(),
      dueDate: new Date(`${dueDate}T12:00:00`).toISOString(),
      originalAmount: amount,
      notes: note || `Categoria: ${category}`
    });

    saveState();
    resetManualEntryForm();
    renderAll();
    return showToast("Conta a pagar criada. O caixa sera reduzido no pagamento.");
  }

  addFinancialEntry({
    type,
    category,
    amount,
    paymentMethod,
    date: new Date(`${date}T12:00:00`).toISOString(),
    description,
    note,
    sourceType: "manual",
    sourceId: null
  });

  saveState();
  resetManualEntryForm();
  renderAll();
  showToast("Lancamento manual salvo.");
}

function handleStockAdjustmentSubmit(event) {
  event.preventDefault();
  const itemRef = el.adjustItem.value;
  const [itemType, itemId] = (itemRef || "").split(":");
  const direction = el.adjustDirection.value;
  const qty = parseNumberInput(el.adjustQty.value || 0);
  const reason = el.adjustReason.value;
  const note = el.adjustNote.value.trim();
  const date = el.adjustDate.value;
  const reflectFinancial = el.adjustFinancial.checked;

  if (!itemType || !itemId) return showToast("Selecione um item para ajuste.");
  if (!["entrada", "saida"].includes(direction)) return showToast("Tipo de ajuste invalido.");
  if (!Number.isFinite(qty) || qty <= 0) return showToast("Quantidade invalida.");

  let itemName = "";
  let unit = "un";

  if (itemType === "ingredient") {
    const ing = getIngredientById(itemId);
    if (!ing) return showToast("Ingrediente nao encontrado.");
    itemName = ing.name;
    unit = ing.baseUnit;
    if (!isValidQuantityForUnit(qty, unit)) return showToast("Quantidade em unidades deve ser um numero inteiro.");
    if (direction === "saida" && qty > ing.stockBase) return showToast("Ajuste invalido: estoque de ingrediente insuficiente.");
    ing.stockBase = direction === "entrada" ? ing.stockBase + qty : ing.stockBase - qty;
  } else if (itemType === "product") {
    const prod = getProductStockByRecipeId(itemId);
    if (!prod) return showToast("Sabor nao encontrado.");
    itemName = prod.name;
    unit = "un";
    if (!Number.isInteger(qty)) return showToast("Quantidade de picoles deve ser um numero inteiro.");
    if (direction === "saida" && qty > prod.current) return showToast("Ajuste invalido: estoque de picole insuficiente.");
    prod.current = direction === "entrada" ? prod.current + qty : prod.current - qty;
    if (direction === "entrada") prod.produced += qty;
    else prod.sold += qty;
  } else {
    return showToast("Tipo de item invalido.");
  }

  let financialEntryId = null;
  if (reflectFinancial) {
    const finType = el.adjustFinancialType.value;
    const finCategory = (el.adjustFinancialCategory.value || "ajuste_estoque").trim();
    const finAmount = roundMoney(parseNumberInput(el.adjustFinancialAmount.value || 0));
    const finPayment = el.adjustFinancialPayment.value;

    if (!Number.isFinite(finAmount) || finAmount <= 0) return showToast("Valor financeiro do ajuste invalido.");

    const entry = addFinancialEntry({
      type: finType,
      category: finCategory,
      amount: finAmount,
      paymentMethod: finPayment,
      date: new Date(`${date}T12:00:00`).toISOString(),
      description: `Ajuste de estoque: ${itemName}`,
      sourceType: "stock_adjustment",
      sourceId: itemId,
      note
    });
    financialEntryId = entry.id;
  }

  state.stockAdjustments.push({
    id: uid(),
    itemType,
    itemId,
    itemName,
    unit,
    direction,
    qty,
    reason,
    note,
    date: new Date(`${date}T12:00:00`).toISOString(),
    reflectedFinancial: reflectFinancial,
    financialEntryId
  });

  saveState();
  resetAdjustmentForm();
  renderAll();
  showToast("Ajuste de estoque registrado.");
}

function handleLossSubmit(event) {
  event.preventDefault();
  const recipeId = el.lossProduct.value;
  const qty = parseNumberInput(el.lossQty.value || 0);
  const reason = el.lossReason.value.trim();
  const date = el.lossDate.value;

  const stock = getProductStockByRecipeId(recipeId);
  if (!stock) return showToast("Selecione um sabor valido.");
  if (!Number.isFinite(qty) || qty <= 0 || !Number.isInteger(qty)) return showToast("Quantidade perdida invalida.");
  if (qty > stock.current) return showToast("Perda invalida: quantidade maior que o estoque atual.");
  if (!reason) return showToast("Informe o motivo da perda.");

  stock.current -= qty;
  stock.sold += qty;

  const estimatedCost = roundMoney(qty * stock.costPerUnit);
  state.losses.push({
    id: uid(),
    recipeId,
    flavor: stock.name,
    qty,
    reason,
    date: new Date(`${date}T12:00:00`).toISOString(),
    estimatedCost
  });

  state.stockAdjustments.push({
    id: uid(),
    itemType: "product",
    itemId: stock.recipeId,
    itemName: stock.name,
    unit: "un",
    direction: "saida",
    qty,
    reason: `perda: ${reason}`,
    note: "",
    date: new Date(`${date}T12:00:00`).toISOString(),
    reflectedFinancial: false,
    financialEntryId: null
  });

  saveState();
  resetLossForm();
  renderAll();
  showToast(`Perda registrada. Custo estimado: ${money(estimatedCost)}.`);
}

async function handleIngredientsTableClick(event) {
  const editId = event.target.getAttribute("data-edit-ingredient");
  const deleteId = event.target.getAttribute("data-delete-ingredient");

  if (editId) {
    const ingredient = getIngredientById(editId);
    if (!ingredient) return;

    el.ingredientId.value = ingredient.id;
    el.ingredientName.value = ingredient.name;
    el.ingredientBaseUnit.value = ingredient.baseUnit;
    el.ingredientMin.value = ingredient.minBase;
    el.ingredientPackQty.value = ingredient.lastPackQty;
    el.ingredientPackUnit.value = ingredient.lastPackUnit;
    el.ingredientPackCount.value = 1;
    el.ingredientTotalPaid.value = ingredient.lastPaid;
    el.ingredientPaymentMethod.value = ingredient.lastPurchasePaymentMethod || "dinheiro";
    el.ingredientSupplier.value = ingredient.supplier || "";
    el.ingredientDueDate.value = "";
    el.ingredientNote.value = ingredient.lastPurchaseNote || "";
    el.ingredientDate.value = ingredient.purchaseDate ? ingredient.purchaseDate.slice(0, 10) : dateInputToday();
    el.ingredientForm.querySelectorAll("[data-number-format]").forEach(formatNumericInput);
    openView("ingredientes");
    return showToast("Modo edicao ativo. Ao salvar, soma nova compra no estoque.");
  }

  if (deleteId) {
    const inRecipes = state.recipes.some((r) => r.items.some((i) => i.ingredientId === deleteId));
    if (inRecipes) return showToast("Nao pode excluir ingrediente usado em receita.");

    const ok = await confirmAction("Deseja excluir este ingrediente?", "Excluir ingrediente");
    if (!ok) return;

    state.ingredients = state.ingredients.filter((item) => item.id !== deleteId);
    saveState();
    renderAll();
    showToast("Ingrediente excluido.");
  }
}

async function handleRecipesTableClick(event) {
  const editId = event.target.getAttribute("data-edit-recipe");
  const deleteId = event.target.getAttribute("data-delete-recipe");

  if (editId) {
    const recipe = getRecipeById(editId);
    if (!recipe) return;
    el.recipeId.value = recipe.id;
    el.recipeName.value = recipe.name;
    currentRecipeItems = recipe.items.map((item) => ({ ...item }));
    renderCurrentRecipeItems();
    refreshIngredientOptions();
    openView("receitas");
    return showToast("Receita carregada para edicao.");
  }

  if (deleteId) {
    const usedInStock = state.productsStock.some((item) => item.recipeId === deleteId && item.produced > 0);
    if (usedInStock) return showToast("Nao pode excluir receita que ja teve producao.");

    const ok = await confirmAction("Deseja excluir esta receita?", "Excluir receita");
    if (!ok) return;

    state.recipes = state.recipes.filter((item) => item.id !== deleteId);
    saveState();
    renderAll();
    showToast("Receita excluida.");
  }
}

function handleRecipeItemsClick(event) {
  const removeId = event.target.getAttribute("data-remove-recipe-item");
  if (!removeId) return;
  currentRecipeItems = currentRecipeItems.filter((item) => item.ingredientId !== removeId);
  renderCurrentRecipeItems();
}

function handleProductsStockClick(event) {
  const recipeId = event.target.getAttribute("data-save-sale-price");
  if (!recipeId) return;

  const input = document.querySelector(`[data-sale-price-input="${recipeId}"]`);
  const value = roundMoney(parseNumberInput(input ? input.value : 0));
  if (!Number.isFinite(value) || value < 0) return showToast("Preco de venda invalido.");

  const stock = getProductStockByRecipeId(recipeId);
  if (!stock) return;
  stock.salePrice = value;
  saveState();
  renderAll();
  showToast("Preco de venda atualizado.");
}

function handleSalesTableClick(event) {
  const saleId = event.target.getAttribute("data-cancel-sale");
  if (saleId) cancelSale(saleId);
}

function handleReceivablesTableClick(event) {
  const receivableId = event.target.getAttribute("data-receivable-paid");
  if (!receivableId) return;
  const select = document.querySelector(`[data-receivable-method="${receivableId}"]`);
  const paymentMethod = select ? select.value : "pix";
  markReceivablePaid(receivableId, paymentMethod);
}

const promoTemplates = {
  producao: "🍦 Delícia da Ziany\n\nProducao fresquinha de hoje!\n\nSabor: [SABOR]\nValor: [PRECO]\n[QTD]\n\nPedidos: 65 8467-9634",
  novo: "✨ Delícia da Ziany\n\nTemos novidade!\nChegou o picole de [SABOR].\n\nValor: [PRECO]\n\nPedidos: 65 8467-9634",
  ultimas: "⚠️ Ultimas unidades\n\nPicole de [SABOR] por [PRECO].\n[QTD]\n\nDelícia da Ziany | 65 8467-9634",
  encomendas: "📦 Encomendas abertas\n\nDelícia da Ziany\nSabor: [SABOR]\nValor: [PRECO]\n\nPedidos: 65 8467-9634",
  promocao: "🔥 Promocao\n\nPicole de [SABOR] por [PRECO].\n[QTD]\n\nDelícia da Ziany\n65 8467-9634"
};

function useBrandArtOnPromo() {
  promoPhotoUrl = BRAND_ART_PATH;
  promoPhotoFile = null;
  renderPromoPreview();
  showToast("Arte da marca aplicada na postagem.");
}

function generatePromoMessage() {
  const stock = getProductStockByRecipeId(el.promoProduct.value);
  if (!stock) return showToast("Selecione um sabor para divulgar.");
  const price = parseNumberInput(el.promoPrice.value || 0);
  const qty = parseNumberInput(el.promoAvailable.value || 0);
  const base = promoTemplates[el.promoTemplate.value] || promoTemplates.producao;
  const qtyText = qty > 0 ? `Quantidade disponivel: ${qty} un` : "";
  const message = base
    .replace("[SABOR]", stock.name)
    .replace("[PRECO]", money(price))
    .replace("[QTD]", qtyText)
    .replace(/\n\n\n/g, "\n\n");
  el.promoMessage.value = message;
  renderPromoPreview();
}

function renderPromoPreview() {
  const text = el.promoMessage.value || `Gere uma mensagem da ${BRAND_NAME} para visualizar.`;
  const imageHtml = promoPhotoUrl ? `<img src="${promoPhotoUrl}" alt="Foto da divulgacao" />` : "";
  el.promoPreview.innerHTML = `${imageHtml}<pre>${text}</pre>`;
}

async function copyPromoMessage() {
  const text = el.promoMessage.value.trim();
  if (!text) return showToast("Nao ha mensagem para copiar.");
  try {
    await navigator.clipboard.writeText(text);
    showToast("Mensagem copiada.");
  } catch {
    showToast("Nao foi possivel copiar automaticamente.");
  }
}

async function sharePromo() {
  const text = el.promoMessage.value.trim();
  if (!text) return showToast("Gere uma mensagem antes de compartilhar.");

  if (!navigator.share) {
    showToast("Compartilhamento nativo indisponivel. Use copiar ou WhatsApp.");
    return;
  }

  try {
    if (promoPhotoFile && navigator.canShare && navigator.canShare({ files: [promoPhotoFile] })) {
      await navigator.share({ text, files: [promoPhotoFile], title: "Divulgacao de picole" });
    } else {
      await navigator.share({ text, title: "Divulgacao de picole" });
      if (promoPhotoFile) showToast("Mensagem enviada. Anexe a foto manualmente se necessario.");
    }
  } catch {
    showToast("Compartilhamento cancelado ou indisponivel.");
  }
}

function openWhatsAppPromo() {
  const text = el.promoMessage.value.trim();
  if (!text) return showToast("Gere uma mensagem antes de abrir o WhatsApp.");
  const url = `https://wa.me/?text=${encodeURIComponent(text)}`;
  window.open(url, "_blank");
}

function syncPromoPriceFromStock() {
  const stock = getProductStockByRecipeId(el.promoProduct.value);
  if (!stock) return;
  const price = stock.salePrice > 0 ? stock.salePrice : stock.costPerUnit;
  el.promoPrice.value = price.toFixed(2).replace(".", ",");
  el.promoAvailable.value = stock.current;
  formatNumericInput(el.promoPrice);
  formatNumericInput(el.promoAvailable);
  renderPromoPreview();
}

function countAllRecords() {
  const payablePayments = state.payables.reduce((sum, p) => sum + (Array.isArray(p.payments) ? p.payments.length : 0), 0);
  return state.ingredients.length +
    state.recipes.length +
    state.productions.length +
    state.productsStock.length +
    state.financialEntries.length +
    state.sales.length +
    state.receivables.length +
    state.payables.length +
    payablePayments +
    state.stockAdjustments.length +
    state.losses.length;
}

function renderBackupInfo() {
  const info = state.backupInfo || initialState.backupInfo;
  const when = info.lastExportAt ? dateBR(info.lastExportAt) : "-";
  const sizeKB = info.fileSizeBytes ? `${(info.fileSizeBytes / 1024).toFixed(1).replace(".", ",")} KB` : "-";
  el.backupInfo.innerHTML = `
    Ultimo backup exportado: <strong>${when}</strong><br />
    Registros no backup: <strong>${info.recordsCount || 0}</strong><br />
    Tamanho aproximado: <strong>${sizeKB}</strong>
  `;
}

function exportBackup() {
  const payload = JSON.stringify(state, null, 2);
  const blob = new Blob([payload], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `backup_picole_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);

  state.backupInfo = {
    lastExportAt: new Date().toISOString(),
    recordsCount: countAllRecords(),
    fileSizeBytes: blob.size
  };

  saveState();
  renderBackupInfo();
  showToast("Backup exportado.");
}

function importBackup(event) {
  const file = event.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = () => {
    try {
      const parsed = JSON.parse(String(reader.result));
      if (!parsed || typeof parsed !== "object") throw new Error();
      state = normalizeState(parsed);
      saveState();
      renderAll();
      showToast("Backup importado com sucesso.");
    } catch {
      showToast("Arquivo de backup invalido.");
    } finally {
      el.importBackup.value = "";
    }
  };
  reader.readAsText(file);
}

function ensureDeviceId() {
  if (state.backupSync.deviceId) return state.backupSync.deviceId;
  state.backupSync.deviceId = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  suppressBackupAutoMark = true;
  saveState();
  suppressBackupAutoMark = false;
  return state.backupSync.deviceId;
}

function compactBackupData() {
  return {
    ingredients: state.ingredients,
    recipes: state.recipes,
    productions: state.productions,
    productsStock: state.productsStock,
    financialEntries: state.financialEntries,
    sales: state.sales,
    receivables: state.receivables,
    payables: state.payables,
    adjustments: state.stockAdjustments,
    losses: state.losses,
    financialCycles: state.financialCycles,
    currentFinancialCycleId: state.currentFinancialCycleId
  };
}

async function sha256Hex(text) {
  const encoded = new TextEncoder().encode(text);
  const hash = await crypto.subtle.digest("SHA-256", encoded);
  const arr = Array.from(new Uint8Array(hash));
  return arr.map((b) => b.toString(16).padStart(2, "0")).join("");
}

function buildBackupPayload(source = "automatic") {
  return {
    app: BRAND_NAME,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    createdAt: new Date().toISOString(),
    source,
    deviceId: ensureDeviceId(),
    data: compactBackupData()
  };
}

function validateBackupPayload(payload) {
  if (!payload || typeof payload !== "object") return false;
  if (payload.app !== BRAND_NAME) return false;
  if (Number(payload.schemaVersion) !== BACKUP_SCHEMA_VERSION) return false;
  if (!payload.data || typeof payload.data !== "object") return false;
  const keys = [
    "ingredients",
    "recipes",
    "productions",
    "productsStock",
    "financialEntries",
    "sales",
    "receivables",
    "payables",
    "adjustments",
    "losses"
  ];
  return keys.every((k) => Array.isArray(payload.data[k]));
}

function applyBackupSyncPatch(patch) {
  state.backupSync = {
    ...state.backupSync,
    ...patch
  };
  suppressBackupAutoMark = true;
  saveState();
  suppressBackupAutoMark = false;
  renderBackupOnlineStatus();
}

function backupStatusLabel(status) {
  if (status === "saving") return "Salvando";
  if (status === "pending") return "Alteracoes pendentes";
  if (status === "offline") return "Sem internet";
  if (status === "error") return "Erro no backup";
  if (status === "expired") return "Sessao expirada";
  if (status === "protected") return "Protegido";
  return "Inativo";
}

function toDateTimeBR(iso) {
  if (!iso) return "-";
  return new Date(iso).toLocaleString("pt-BR");
}

function renderBackupOnlineStatus(message = "") {
  if (!el.backupOnlineStatus) return;

  const s = state.backupSync || initialState.backupSync;
  const auth = backupSession.authenticated ? "sim" : "nao";
  const integration = backupSession.repoStatus || "desconhecido";
  const visibility = backupSession.repoVisibility || "desconhecido";
  const protectedState = backupStatusLabel(s.status || "idle");
  const pending = s.pending ? "sim" : "nao";
  const err = s.lastError || "-";
  const size = s.lastSizeBytes ? `${(s.lastSizeBytes / 1024).toFixed(1).replace(".", ",")} KB` : "-";
  const extra = message ? `<br />Mensagem: <strong>${message}</strong>` : "";

  el.backupOnlineStatus.innerHTML = `
    Estado: <strong>${protectedState}</strong><br />
    Sessao ativa: <strong>${auth}</strong><br />
    Integracao: <strong>${integration}</strong><br />
    Repositorio: <strong>${visibility}</strong><br />
    Ultimo backup: <strong>${toDateTimeBR(s.lastSuccessfulBackupAt)}</strong><br />
    Ultima tentativa: <strong>${toDateTimeBR(s.lastAttemptAt)}</strong><br />
    Alteracoes pendentes: <strong>${pending}</strong><br />
    Tamanho ultimo backup: <strong>${size}</strong><br />
    Dispositivo: <strong>${s.deviceId || "-"}</strong><br />
    Erro: <strong>${err}</strong>
    ${extra}
  `;

  const canUse = backupSession.authenticated;
  if (el.backupSaveNow) el.backupSaveNow.disabled = !canUse;
  if (el.backupList) el.backupList.disabled = !canUse;
  if (el.backupRestore) el.backupRestore.disabled = !canUse;
  if (el.backupDelete) el.backupDelete.disabled = !canUse;
  if (el.backupLogout) el.backupLogout.disabled = !canUse;
}

async function backupApi(path, options = {}) {
  const res = await fetch(path, {
    credentials: "include",
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  let payload = null;
  try {
    payload = await res.json();
  } catch {
    payload = null;
  }

  if (!res.ok) {
    const err = new Error(payload?.error || "Falha na API de backup.");
    err.statusCode = res.status;
    throw err;
  }
  return payload;
}

function clearBackupPasswordInput() {
  if (el.backupPassword) el.backupPassword.value = "";
}

async function fetchBackupStatus() {
  try {
    const status = await backupApi("/api/backup/status", { method: "GET" });
    backupSession.authenticated = Boolean(status.authenticated);
    backupSession.expiresAt = status.expiresAt || null;
    backupSession.repoStatus = status.repoStatus || "desconhecido";
    backupSession.repoVisibility = status.repoVisibility || "desconhecido";

    if (status.lastBackup) {
      applyBackupSyncPatch({
        lastSuccessfulBackupAt: status.lastBackup.createdAt || state.backupSync.lastSuccessfulBackupAt,
        status: backupSession.authenticated ? "protected" : state.backupSync.status
      });
    }

    renderBackupOnlineStatus();
  } catch {
    renderBackupOnlineStatus("API offline no momento.");
  }
}

async function loginBackupSession() {
  const password = (el.backupPassword?.value || "").trim();
  if (!password) {
    showToast("Informe a senha do backup.");
    return;
  }

  try {
    const data = await backupApi("/api/backup/login", {
      method: "POST",
      body: JSON.stringify({ password })
    });
    backupSession.authenticated = Boolean(data.authenticated);
    backupSession.expiresAt = data.expiresAt || null;
    clearBackupPasswordInput();
    applyBackupSyncPatch({ status: "protected", lastError: null });
    showToast("Sessao de backup iniciada.");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha no login do backup.";
    applyBackupSyncPatch({ status: "error", lastError: msg });
    showToast(msg);
  }
}

async function logoutBackupSession() {
  try {
    await backupApi("/api/backup/logout", { method: "POST", body: JSON.stringify({}) });
  } catch {
    // ignora falha de logout remoto
  }
  backupSession.authenticated = false;
  backupSession.expiresAt = null;
  applyBackupSyncPatch({ status: "idle" });
  renderBackupOnlineStatus("Sessao encerrada.");
  showToast("Sessao encerrada.");
}

async function doBackupSave(source = "manual") {
  if (!backupSession.authenticated) {
    applyBackupSyncPatch({ status: "expired", pending: true });
    renderBackupOnlineStatus("Sessao expirada. Entre novamente.");
    return;
  }

  if (!navigator.onLine) {
    applyBackupSyncPatch({ status: "offline", pending: true, lastError: "Sem internet." });
    return;
  }

  const payloadObj = buildBackupPayload(source);
  if (!validateBackupPayload(payloadObj)) {
    applyBackupSyncPatch({ status: "error", lastError: "Estrutura de backup invalida." });
    return;
  }

  const payload = JSON.stringify(payloadObj);
  const sizeBytes = new Blob([payload]).size;
  if (sizeBytes > BACKUP_MAX_BYTES) {
    applyBackupSyncPatch({ status: "error", lastError: "Backup excede o tamanho maximo permitido." });
    return;
  }

  const hash = await sha256Hex(payload);
  if (hash === state.backupSync.lastBackupHash && source !== "manual") {
    applyBackupSyncPatch({ pending: false, status: "protected" });
    return;
  }

  applyBackupSyncPatch({
    status: "saving",
    pending: true,
    lastAttemptAt: new Date().toISOString(),
    lastError: null
  });

  try {
    await backupApi("/api/backup/save", {
      method: "POST",
      body: JSON.stringify({ backup: payloadObj })
    });

    applyBackupSyncPatch({
      status: "protected",
      pending: false,
      lastSuccessfulBackupAt: new Date().toISOString(),
      lastBackupHash: hash,
      lastSizeBytes: sizeBytes,
      lastError: null
    });
    renderBackupOnlineStatus("Backup enviado.");
    if (source === "manual") showToast("Backup enviado com sucesso.");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao enviar backup.";
    const statusCode = err && typeof err === "object" ? err.statusCode : 0;
    const status = statusCode === 401 ? "expired" : "error";
    applyBackupSyncPatch({ status, pending: true, lastError: msg });
    renderBackupOnlineStatus(msg);
    if (source === "manual") showToast(msg);
  }
}

function scheduleAutoBackup() {
  if (backupDebounceTimer) {
    clearTimeout(backupDebounceTimer);
  }
  backupDebounceTimer = setTimeout(() => {
    doBackupSave("automatic");
  }, AUTO_BACKUP_DELAY_MS);
}

function markBackupPendingAndSchedule() {
  applyBackupSyncPatch({
    pending: true,
    status: navigator.onLine ? "pending" : "offline",
    lastLocalChangeAt: new Date().toISOString()
  });
  scheduleAutoBackup();
}

async function listRemoteBackups() {
  if (!backupSession.authenticated) {
    showToast("Entre no backup para listar arquivos.");
    return;
  }
  try {
    const data = await backupApi("/api/backup/list", { method: "GET" });
    const files = Array.isArray(data.items) ? data.items : [];
    el.backupListSelect.innerHTML = "";
    if (!files.length) {
      el.backupListSelect.innerHTML = '<option value="">Sem backups encontrados</option>';
    } else {
      files.forEach((item) => {
        const opt = document.createElement("option");
        const dt = item.createdAt ? new Date(item.createdAt).toLocaleString("pt-BR") : "-";
        opt.value = item.id;
        opt.textContent = `${dt} | ${(Number(item.size || 0) / 1024).toFixed(1).replace(".", ",")} KB | ${item.name}`;
        el.backupListSelect.appendChild(opt);
      });
    }
    renderBackupOnlineStatus("Lista atualizada.");
    showToast("Backups carregados.");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao listar backups.";
    applyBackupSyncPatch({ status: "error", lastError: msg });
    showToast(msg);
  }
}

async function restoreRemoteBackup() {
  if (!backupSession.authenticated) {
    showToast("Entre no backup para restaurar.");
    return;
  }
  const id = el.backupListSelect?.value || "";
  if (!id) {
    showToast("Selecione um backup para restaurar.");
    return;
  }

  try {
    const res = await backupApi(`/api/backup/restore?id=${encodeURIComponent(id)}`, { method: "GET" });
    const payload = res?.backup;
    if (!validateBackupPayload(payload)) {
      throw new Error("Backup remoto invalido.");
    }

    const labelDate = payload.createdAt ? new Date(payload.createdAt).toLocaleString("pt-BR") : "-";
    const labelDevice = payload.deviceId || "-";
    const ok = await confirmAction(
      `Backup: ${labelDate} | Dispositivo: ${labelDevice}. Confirmar restauracao?`,
      "Restaurar backup"
    );
    if (!ok) return;

    const before = JSON.stringify(state, null, 2);
    const backupName = `before_restore_${new Date().toISOString().replace(/[:.]/g, "-")}.json`;
    const blob = new Blob([before], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = backupName;
    a.click();
    URL.revokeObjectURL(url);

    const remoteData = payload.data || {};
    state = normalizeState({
      ...state,
      ingredients: remoteData.ingredients || [],
      recipes: remoteData.recipes || [],
      productions: remoteData.productions || [],
      productsStock: remoteData.productsStock || [],
      financialEntries: remoteData.financialEntries || [],
      sales: remoteData.sales || [],
      receivables: remoteData.receivables || [],
      payables: remoteData.payables || [],
      stockAdjustments: remoteData.adjustments || [],
      losses: remoteData.losses || [],
      financialCycles: remoteData.financialCycles || [],
      currentFinancialCycleId: remoteData.currentFinancialCycleId || null
    });

    saveState();
    renderAll();
    markBackupPendingAndSchedule();
    showToast("Backup restaurado. Copia local anterior exportada.");
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao restaurar backup.";
    applyBackupSyncPatch({ status: "error", lastError: msg });
    showToast(msg);
  }
}

async function deleteRemoteBackup() {
  if (!backupSession.authenticated) {
    showToast("Entre no backup para excluir.");
    return;
  }
  const id = el.backupListSelect?.value || "";
  if (!id) {
    showToast("Selecione um backup para excluir.");
    return;
  }
  const ok = await confirmAction("Deseja excluir o backup selecionado?", "Excluir backup");
  if (!ok) return;

  try {
    await backupApi(`/api/backup/delete?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    showToast("Backup excluido.");
    await listRemoteBackups();
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Falha ao excluir backup.";
    applyBackupSyncPatch({ status: "error", lastError: msg });
    showToast(msg);
  }
}

function renderAll() {
  refreshIngredientOptions();
  refreshProductionRecipesOptions();
  refreshSalesProductOptions();
  refreshPromoProductOptions();
  refreshLossProductOptions();
  refreshSalesFlavorFilter();
  refreshAdjustmentItems();

  renderCurrentRecipeItems();
  renderIngredients();
  renderRecipes();
  renderProductionsTable();
  renderProductsStock();
  renderSalesTable();
  renderReceivablesTable();
  renderPayablesSection();
  renderAdjustmentsTable();
  renderFinancialCycleControls();
  renderFinancialSection();
  renderPainel();
  renderProductionPreview();
  renderPromoPreview();
  renderBackupInfo();
  renderBackupOnlineStatus();
  computeSaleTotals();
}

function onQuickActionClick(event) {
  const button = event.currentTarget;
  const target = button.getAttribute("data-quick-target");
  const focus = button.getAttribute("data-focus");
  if (!target) return;
  openView(target);
  if (focus) {
    setTimeout(() => focusSelector(focus), 80);
  }
}

async function registerServiceWorker() {
  if (!("serviceWorker" in navigator)) return;

  try {
    const reg = await navigator.serviceWorker.register("/service-worker.js");

    function showUpdateButton(waitingWorker) {
      if (!waitingWorker) return;
      el.updateApp.hidden = false;
      el.updateApp.onclick = () => {
        waitingWorker.postMessage({ type: "SKIP_WAITING" });
      };
      showToast("Existe uma atualizacao disponivel.");
    }

    if (reg.waiting) showUpdateButton(reg.waiting);

    reg.addEventListener("updatefound", () => {
      const newWorker = reg.installing;
      if (!newWorker) return;
      newWorker.addEventListener("statechange", () => {
        if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
          showUpdateButton(newWorker);
        }
      });
    });

    navigator.serviceWorker.addEventListener("controllerchange", () => {
      window.location.reload();
    });
  } catch {
    showToast("Falha ao ativar modo offline.");
  }
}

function bindEvents() {
  bindNumericInputFormatting();
  el.tabs.forEach((tab) => tab.addEventListener("click", () => openView(tab.dataset.view)));

  el.quickButtons.forEach((btn) => btn.addEventListener("click", onQuickActionClick));

  el.confirmOk.addEventListener("click", () => closeConfirmModal(true));
  el.confirmCancel.addEventListener("click", () => closeConfirmModal(false));
  el.confirmModal.addEventListener("click", (event) => {
    if (event.target === el.confirmModal) closeConfirmModal(false);
  });

  el.ingredientForm.addEventListener("submit", handleIngredientSubmit);
  el.ingredientBaseUnit.addEventListener("change", () => resetQuantityForUnitChange(el.ingredientMin));
  el.ingredientPackUnit.addEventListener("change", () => resetQuantityForUnitChange(el.ingredientPackQty));
  el.ingredientCancel.addEventListener("click", resetIngredientForm);
  el.ingredientClear.addEventListener("click", resetIngredientForm);
  el.ingredientsTableWrap.addEventListener("click", handleIngredientsTableClick);

  el.addIngredientToRecipe.addEventListener("click", handleRecipeAddIngredient);
  el.recipeIngredientSelect.addEventListener("change", () => {
    syncRecipeUnitFromSelected();
    resetQuantityForUnitChange(el.recipeIngredientAmount);
  });
  el.recipeIngredientUnit.addEventListener("change", () => resetQuantityForUnitChange(el.recipeIngredientAmount));
  el.recipeForm.addEventListener("submit", handleRecipeSubmit);
  el.recipeCancel.addEventListener("click", resetRecipeForm);
  el.recipeClear.addEventListener("click", resetRecipeForm);
  el.recipeItems.addEventListener("click", handleRecipeItemsClick);
  el.recipesTableWrap.addEventListener("click", handleRecipesTableClick);

  el.productionForm.addEventListener("submit", handleProductionSubmit);
  el.productionRecipe.addEventListener("change", renderProductionPreview);
  el.productionQty.addEventListener("input", renderProductionPreview);
  el.productionClear.addEventListener("click", () => {
    el.productionForm.reset();
    renderProductionPreview();
  });

  el.productsStockWrap.addEventListener("click", handleProductsStockClick);

  el.stockAdjustmentForm.addEventListener("submit", handleStockAdjustmentSubmit);
  el.adjustItem.addEventListener("change", () => resetQuantityForUnitChange(el.adjustQty));
  el.adjustFinancial.addEventListener("change", () => {
    el.adjustFinancialFields.hidden = !el.adjustFinancial.checked;
  });
  el.adjustClear.addEventListener("click", resetAdjustmentForm);

  el.lossForm.addEventListener("submit", handleLossSubmit);
  el.lossClear.addEventListener("click", resetLossForm);

  el.salesForm.addEventListener("submit", handleSaleSubmit);
  el.saleProduct.addEventListener("change", () => {
    syncSalePriceFromStock();
    computeSaleTotals();
  });
  el.saleQty.addEventListener("input", computeSaleTotals);
  el.saleUnitPrice.addEventListener("input", computeSaleTotals);
  el.saleDiscount.addEventListener("input", computeSaleTotals);
  el.saleClear.addEventListener("click", resetSalesForm);

  el.salesTableWrap.addEventListener("click", handleSalesTableClick);

  [el.salesFilterPeriod, el.salesFilterStart, el.salesFilterEnd, el.salesFilterFlavor, el.salesFilterPayment].forEach((node) => {
    node.addEventListener("change", renderSalesTable);
  });
  el.salesFilterCustomer.addEventListener("input", renderSalesTable);

  el.receivablesTableWrap.addEventListener("click", handleReceivablesTableClick);

  el.manualEntryForm.addEventListener("submit", handleManualEntrySubmit);
  el.manualPayLater.addEventListener("change", () => {
    el.manualPayLaterFields.hidden = !el.manualPayLater.checked;
  });
  el.manualClear.addEventListener("click", resetManualEntryForm);
  el.financialSaveCycleName.addEventListener("click", saveCurrentFinancialCycleName);
  el.financialNewCycle.addEventListener("click", startNewFinancialCycle);
  el.financialCycleReport.addEventListener("change", renderFinancialSection);

  [el.financialFilterPeriod, el.financialFilterStart, el.financialFilterEnd].forEach((node) => {
    node.addEventListener("change", renderFinancialSection);
  });

  [el.payablesFilterStatus, el.payablesFilterStart, el.payablesFilterEnd].forEach((node) => {
    node.addEventListener("change", renderPayablesSection);
  });
  el.payablesFilterSupplier.addEventListener("input", renderPayablesSection);
  el.payablesTableWrap.addEventListener("click", handlePayablesTableClick);

  el.payablePaymentForm.addEventListener("submit", handlePayablePaymentSubmit);
  el.payablePaymentCancel.addEventListener("click", closePayablePaymentModal);
  el.payablePaymentModal.addEventListener("click", (event) => {
    if (event.target === el.payablePaymentModal) closePayablePaymentModal();
  });

  el.promoProduct.addEventListener("change", syncPromoPriceFromStock);
  el.promoTemplate.addEventListener("change", generatePromoMessage);
  el.promoMessage.addEventListener("input", renderPromoPreview);
  el.promoGenerate.addEventListener("click", generatePromoMessage);
  el.promoUseBrand.addEventListener("click", useBrandArtOnPromo);
  el.promoCopy.addEventListener("click", copyPromoMessage);
  el.promoShare.addEventListener("click", sharePromo);
  el.promoWhatsapp.addEventListener("click", openWhatsAppPromo);
  el.promoPhoto.addEventListener("change", (event) => {
    const file = event.target.files && event.target.files[0];
    if (!file) {
      promoPhotoFile = null;
      promoPhotoUrl = "";
      renderPromoPreview();
      return;
    }
    promoPhotoFile = file;
    promoPhotoUrl = URL.createObjectURL(file);
    renderPromoPreview();
  });

  el.exportBackup.addEventListener("click", exportBackup);
  el.importBackup.addEventListener("change", importBackup);
  el.backupLogin.addEventListener("click", loginBackupSession);
  el.backupSaveNow.addEventListener("click", () => doBackupSave("manual"));
  el.backupList.addEventListener("click", listRemoteBackups);
  el.backupRestore.addEventListener("click", restoreRemoteBackup);
  el.backupDelete.addEventListener("click", deleteRemoteBackup);
  el.backupLogout.addEventListener("click", logoutBackupSession);

  window.addEventListener("online", () => {
    if (state.backupSync.pending) {
      doBackupSave("automatic");
    }
  });
  window.addEventListener("offline", () => {
    applyBackupSyncPatch({ status: "offline", pending: true, lastError: "Sem internet." });
  });

  window.addEventListener("resize", handleWindowResize);

  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferredInstallPrompt = event;
    el.installApp.hidden = false;
  });

  el.installApp.addEventListener("click", async () => {
    if (!deferredInstallPrompt) return;
    deferredInstallPrompt.prompt();
    await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    el.installApp.hidden = true;
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    el.installApp.hidden = true;
    showToast("Aplicativo instalado.");
  });
}

function init() {
  resetIngredientForm();
  resetRecipeForm();
  resetSalesForm();
  resetManualEntryForm();
  resetAdjustmentForm();
  resetLossForm();

  bindEvents();
  syncQuantityInputPlaceholders();
  ensureDeviceId();
  renderAll();
  fetchBackupStatus();

  if (state.backupSync.pending && navigator.onLine) {
    doBackupSave("automatic");
  }

  registerServiceWorker();

  if (el.appVersionIndicator) {
    el.appVersionIndicator.textContent = `Versao: ${APP_VERSION}`;
  }

  setTimeout(() => {
    focusSelector("#ingredient-name");
  }, 200);

  // Versao atual para diagnostico.
  console.info(`${BRAND_NAME} ${APP_VERSION}`);
}

init();
