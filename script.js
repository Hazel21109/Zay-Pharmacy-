const STORAGE_KEY_MEDS = 'zay_pharmacy_meds_3digit';
const STORAGE_KEY_SALES = 'zay_pharmacy_sales_3digit';

const defaultMedicines = [
  { id: 1, barcode: '001', name: 'Carvid 6.25mg', category: 'နှလုံးဆေး', stock: 12, unit: 'ကတ်', cost: 2500, price: 3200 },
  { id: 2, barcode: '002', name: 'Carvid 12.5mg', category: 'နှလုံးဆေး', stock: 8, unit: 'ကတ်', cost: 3800, price: 4600 },
  { id: 3, barcode: '003', name: 'Paracetamol 500mg', category: 'အကိုက်အခဲပျောက်ဆေး', stock: 30, unit: 'ကတ်', cost: 500, price: 800 },
  { id: 4, barcode: '004', name: 'Amoxicillin 500mg', category: 'ပဋိဇီဝဆေး', stock: 15, unit: 'ကတ်', cost: 1800, price: 2400 },
  { id: 5, barcode: '005', name: 'Vitamin C 500mg', category: 'ဗီတာမင်', stock: 20, unit: 'ဗူး', cost: 3000, price: 4000 },
  { id: 6, barcode: '006', name: 'Omeprazole 20mg', category: 'အစာအိမ်ဆေး', stock: 18, unit: 'ကတ်', cost: 1200, price: 1700 }
];

let medicines = JSON.parse(localStorage.getItem(STORAGE_KEY_MEDS)) || defaultMedicines;
let salesLog = JSON.parse(localStorage.getItem(STORAGE_KEY_SALES)) || [];

// Barcode ကို ၃ လုံးတည်း (001, 002, 003...) အစဉ်လိုက် ပြန်စီပေးသည့် Function
function format3Digit(num) {
  return String(num).padStart(3, '0').slice(-3);
}

function reorderCodes() {
  medicines = medicines.map((m, idx) => ({
    ...m,
    order: idx + 1,
    barcode: m.barcode && /^\d{1,3}$/.test(m.barcode.trim())
      ? format3Digit(m.barcode.trim())
      : format3Digit(idx + 1)
  }));
}

reorderCodes();

// DOM Elements
const medicineGrid = document.getElementById('medicineGrid');
const salesLogBody = document.getElementById('salesLogBody');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');

const totalItemsEl = document.getElementById('totalItems');
const totalCostEl = document.getElementById('totalCost');
const totalRevenueEl = document.getElementById('totalRevenue');
const netProfitEl = document.getElementById('netProfit');
const realizedProfitEl = document.getElementById('realizedProfit');

const addModal = document.getElementById('addModal');
const modalTitle = document.getElementById('modalTitle');
const addMedicineForm = document.getElementById('addMedicineForm');
const editMedIdInput = document.getElementById('editMedId');
const medNameInput = document.getElementById('medName');
const medBarcodeInput = document.getElementById('medBarcode');
const medCategoryInput = document.getElementById('medCategory');
const medStockInput = document.getElementById('medStock');
const medUnitInput = document.getElementById('medUnit');
const medCostInput = document.getElementById('medCost');
const medPriceInput = document.getElementById('medPrice');
const liveProfitPreview = document.getElementById('liveProfitPreview');
const printArea = document.getElementById('printArea');

function saveData() {
  reorderCodes();
  localStorage.setItem(STORAGE_KEY_MEDS, JSON.stringify(medicines));
  localStorage.setItem(STORAGE_KEY_SALES, JSON.stringify(salesLog));
}

function formatMMK(num) {
  return Number(num).toLocaleString('en-US') + ' ကျပ်';
}

function getNextBarcode() {
  return format3Digit(medicines.length + 1);
}

function updateSummary() {
  const totalTypes = medicines.length;
  const totalStock = medicines.reduce((sum, m) => sum + Number(m.stock), 0);
  const invCost = medicines.reduce((sum, m) => sum + Number(m.cost) * Number(m.stock), 0);
  const invRev = medicines.reduce((sum, m) => sum + Number(m.price) * Number(m.stock), 0);
  const netPnL = invRev - invCost;
  const realizedPnL = salesLog.reduce((sum, s) => sum + Number(s.profit), 0);

  totalItemsEl.textContent = `${totalTypes} မျိုး / ${totalStock} ခု`;
  totalCostEl.textContent = formatMMK(invCost);
  totalRevenueEl.textContent = formatMMK(invRev);

  netProfitEl.textContent = (netPnL >= 0 ? '+' : '') + formatMMK(netPnL);
  netProfitEl.className = 'summary-value ' + (netPnL > 0 ? 'profit-text' : netPnL < 0 ? 'loss-text' : '');

  realizedProfitEl.textContent = (realizedPnL >= 0 ? '+' : '') + formatMMK(realizedPnL);
  realizedProfitEl.className = 'summary-value ' + (realizedPnL > 0 ? 'profit-text' : realizedPnL < 0 ? 'loss-text' : '');
}

function renderBarcodes() {
  if (typeof JsBarcode === 'undefined') return;
  document.querySelectorAll('.barcode-svg').forEach((svg) => {
    const code = svg.dataset.code;
    if (code) {
      JsBarcode(svg, code, {
        format: 'CODE128',
        lineColor: '#14532d',
        width: 2,
        height: 36,
        displayValue: true,
        fontSize: 13,
        margin: 4
      });
    }
  });
}

function renderMedicines() {
  const query = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;

  // "1" ရိုက်လျှင် "001" ကိုလည်း တိုက်ရိုက် ရှာတွေ့စေရန်
  const normalizedQuery = /^\d{1,3}$/.test(query) ? format3Digit(query) : query;

  const exactMatches = medicines.filter((m) => (m.barcode || '').toLowerCase() === normalizedQuery);

  const filtered =
    query && exactMatches.length > 0
      ? exactMatches.filter((m) => cat === 'all' || m.category === cat)
      : medicines.filter((m) => {
          const matchBarcode = (m.barcode || '').toLowerCase().includes(normalizedQuery);
          const matchName = m.name.toLowerCase().includes(query);
          const matchCat = cat === 'all' || m.category === cat;
          return (matchBarcode || matchName) && matchCat;
        });

  if (filtered.length === 0) {
    medicineGrid.innerHTML = '<p style="color:#6b7280;">ရှာဖွေထားသော Barcode သို့မဟုတ် ဆေးမရှိပါ။</p>';
    return;
  }

  medicineGrid.innerHTML = filtered
    .map((m) => {
      const unitProfit = m.price - m.cost;
      const totalProfit = unitProfit * m.stock;
      const badgeClass = unitProfit > 0 ? 'pnl-profit' : unitProfit < 0 ? 'pnl-loss' : 'pnl-even';
      const label = unitProfit > 0 ? 'အမြတ်' : unitProfit < 0 ? 'အရှုံး' : 'အရင်း';

      return `
        <article class="med-card">
          <div class="med-header">
            <div class="med-title-wrap">
              <span class="order-badge">${m.barcode}</span>
              <h3 class="med-title">${m.name}</h3>
            </div>
            <span class="category-badge">${m.category}</span>
          </div>

          <div class="barcode-box">
            <svg class="barcode-svg" data-code="${m.barcode}"></svg>
          </div>

          <div class="stock-row">
            <span>လက်ကျန် (${m.unit})</span>
            <div class="stock-controls">
              <button class="stock-btn" onclick="changeStock(${m.id}, -1)">-</button>
              <span class="stock-num">${m.stock}</span>
              <button class="stock-btn" onclick="changeStock(${m.id}, 1)">+</button>
            </div>
          </div>

          <div class="price-grid">
            <div class="price-field">
              <label>ဝယ်ဈေး (ကျပ်)</label>
              <input type="number" min="0" value="${m.cost}" onchange="updatePrice(${m.id}, 'cost', this.value)" />
            </div>
            <div class="price-field">
              <label>ရောင်းဈေး (ကျပ်)</label>
              <input type="number" min="0" value="${m.price}" onchange="updatePrice(${m.id}, 'price', this.value)" />
            </div>
          </div>

          <div class="pnl-badge ${badgeClass}">
            ${label}: ${formatMMK(unitProfit)} / စုစုပေါင်း: ${formatMMK(totalProfit)}
          </div>

          <div class="card-actions">
            <button class="btn btn-green btn-sm" onclick="sellOne(${m.id})">ရောင်းမည် (1 ${m.unit})</button>
            <button class="btn btn-outline btn-sm" onclick="editMed(${m.id})">ပြင်ဆင်မည်</button>
            <button class="btn btn-danger btn-sm" onclick="deleteMed(${m.id})">ဖျက်မည်</button>
          </div>
        </article>
      `;
    })
    .join('');

  renderBarcodes();
}

function renderSalesLog() {
  if (salesLog.length === 0) {
    salesLogBody.innerHTML = '<tr><td colspan="7" style="text-align:center;color:#6b7280;">အရောင်းမှတ်တမ်း မရှိသေးပါ။</td></tr>';
    return;
  }

  salesLogBody.innerHTML = salesLog
    .map((s, idx) => {
      const pClass = s.profit > 0 ? 'profit-text' : s.profit < 0 ? 'loss-text' : '';
      return `
        <tr>
          <td><strong>${idx + 1}</strong></td>
          <td>${s.time}</td>
          <td>${s.name}<br /><small style="color:#6b7280;">Barcode: ${s.barcode || ''}</small></td>
          <td>${formatMMK(s.cost)}</td>
          <td>${formatMMK(s.price)}</td>
          <td class="${pClass}" style="font-weight:700;">${s.profit >= 0 ? '+' : ''}${formatMMK(s.profit)}</td>
          <td><button class="btn btn-outline btn-sm" onclick="printSingleReceipt(${s.id})">ဘောင်ချာထုတ်</button></td>
        </tr>
      `;
    })
    .join('');
}

window.changeStock = function (id, delta) {
  const med = medicines.find((m) => m.id === id);
  if (!med) return;
  med.stock = Math.max(0, med.stock + delta);
  saveData();
  renderMedicines();
  updateSummary();
};

window.updatePrice = function (id, field, value) {
  const med = medicines.find((m) => m.id === id);
  if (!med) return;
  med[field] = Math.max(0, Number(value) || 0);
  saveData();
  renderMedicines();
  updateSummary();
};

window.editMed = function (id) {
  const med = medicines.find((m) => m.id === id);
  if (!med) return;
  modalTitle.textContent = `ဆေးပြင်ဆင်ရန် (Barcode: ${med.barcode})`;
  editMedIdInput.value = med.id;
  medNameInput.value = med.name;
  medBarcodeInput.value = med.barcode;
  medCategoryInput.value = med.category;
  medStockInput.value = med.stock;
  medUnitInput.value = med.unit;
  medCostInput.value = med.cost;
  medPriceInput.value = med.price;
  updateLivePreview();
  addModal.classList.add('show');
};

window.sellOne = function (id) {
  const med = medicines.find((m) => m.id === id);
  if (!med || med.stock <= 0) {
    alert('လက်ကျန်ဆေး မရှိတော့ပါ။');
    return;
  }
  med.stock -= 1;
  const sale = {
    id: Date.now(),
    barcode: med.barcode,
    time: new Date().toLocaleString('my-MM'),
    name: `${med.name} (1 ${med.unit})`,
    cost: med.cost,
    price: med.price,
    profit: med.price - med.cost
  };
  salesLog.push(sale);
  saveData();
  renderMedicines();
  renderSalesLog();
  updateSummary();
};

window.deleteMed = function (id) {
  if (!confirm('ဤဆေးကို စာရင်းမှ ဖျက်မှာ သေချာပါသလား?')) return;
  medicines = medicines.filter((m) => m.id !== id);
  medicines = medicines.map((m, idx) => ({
    ...m,
    barcode: format3Digit(idx + 1)
  }));
  saveData();
  renderMedicines();
  updateSummary();
};

window.printSingleReceipt = function (saleId) {
  const s = salesLog.find((item) => item.id === saleId);
  if (!s) return;
  printArea.innerHTML = `
    <div class="receipt-box">
      <div class="receipt-center">
        <h2>Zay Pharmacy</h2>
        <p>သနပ်ပင်လမ်း၊ နန်းတော်ရာရပ်ကွက်၊ ပဲခူးမြို့</p>
        <p>ဖုန်း - 095380215</p>
      </div>
      <hr class="receipt-hr" />
      <div class="receipt-line"><span>အချိန်</span><span>${s.time}</span></div>
      <div class="receipt-line"><span>ဆေးအမည်</span><span>${s.name}</span></div>
      <div class="receipt-line"><span>Barcode</span><span>${s.barcode}</span></div>
      <hr class="receipt-hr" />
      <div class="receipt-line"><strong>ကျသင့်ငွေ</strong><strong>${formatMMK(s.price)}</strong></div>
      <hr class="receipt-hr" />
      <p class="receipt-center">ဝယ်ယူအားပေးမှုကို ကျေးဇူးတင်ပါသည်။</p>
    </div>
  `;
  window.print();
};

document.getElementById('printSummaryBtn').addEventListener('click', () => {
  const totalSales = salesLog.reduce((sum, s) => sum + s.price, 0);
  const totalProfit = salesLog.reduce((sum, s) => sum + s.profit, 0);
  const rows = salesLog
    .map((s, idx) => `<div class="receipt-line"><span>${idx + 1}. ${s.name}</span><span>${formatMMK(s.price)}</span></div>`)
    .join('');

  printArea.innerHTML = `
    <div class="receipt-box">
      <div class="receipt-center">
        <h2>Zay Pharmacy</h2>
        <p>အရောင်းအနှစ်ချုပ်ဘောင်ချာ</p>
        <p>သနပ်ပင်လမ်း၊ နန်းတော်ရာရပ်ကွက်၊ ပဲခူးမြို့</p>
        <p>ဖုန်း - 095380215</p>
      </div>
      <hr class="receipt-hr" />
      ${rows || '<p class="receipt-center">အရောင်းမှတ်တမ်း မရှိပါ</p>'}
      <hr class="receipt-hr" />
      <div class="receipt-line"><strong>စုစုပေါင်းရောင်းရငွေ</strong><strong>${formatMMK(totalSales)}</strong></div>
      <div class="receipt-line"><strong>စုစုပေါင်းအမြတ်/အရှုံး</strong><strong>${formatMMK(totalProfit)}</strong></div>
    </div>
  `;
  window.print();
});

document.getElementById('clearLogBtn').addEventListener('click', () => {
  if (!confirm('အရောင်းမှတ်တမ်းအားလုံးကို ဖျက်မှာ သေချာပါသလား?')) return;
  salesLog = [];
  saveData();
  renderSalesLog();
  updateSummary();
});

document.querySelectorAll('.tab-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach((b) => b.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach((p) => p.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById(btn.dataset.tab + 'Section').classList.add('active');
  });
});

function updateLivePreview() {
  const diff = (Number(medPriceInput.value) || 0) - (Number(medCostInput.value) || 0);
  liveProfitPreview.textContent = `တစ်ယူနစ် အမြတ်/အရှုံး: ${diff >= 0 ? '+' : ''}${formatMMK(diff)}`;
  liveProfitPreview.className = 'profit-preview ' + (diff > 0 ? 'profit-text' : diff < 0 ? 'loss-text' : '');
}

document.getElementById('openModalBtn').addEventListener('click', () => {
  modalTitle.textContent = 'ဆေးအသစ်ထည့်ရန်';
  editMedIdInput.value = '';
  addMedicineForm.reset();
  medBarcodeInput.value = getNextBarcode();
  updateLivePreview();
  addModal.classList.add('show');
});

document.getElementById('closeModalBtn').addEventListener('click', () => addModal.classList.remove('show'));
document.getElementById('cancelModalBtn').addEventListener('click', () => addModal.classList.remove('show'));
medCostInput.addEventListener('input', updateLivePreview);
medPriceInput.addEventListener('input', updateLivePreview);

addMedicineForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const editId = Number(editMedIdInput.value);
  const enteredRaw = medBarcodeInput.value.trim();
  const formattedCode = enteredRaw ? format3Digit(enteredRaw) : getNextBarcode();

  if (editId) {
    const med = medicines.find((m) => m.id === editId);
    if (med) {
      med.name = medNameInput.value.trim();
      med.barcode = formattedCode;
      med.category = medCategoryInput.value;
      med.stock = Number(medStockInput.value) || 0;
      med.unit = medUnitInput.value.trim() || 'ကတ်';
      med.cost = Number(medCostInput.value) || 0;
      med.price = Number(medPriceInput.value) || 0;
    }
  } else {
    const newMed = {
      id: Date.now(),
      barcode: formattedCode,
      name: medNameInput.value.trim(),
      category: medCategoryInput.value,
      stock: Number(medStockInput.value) || 0,
      unit: medUnitInput.value.trim() || 'ကတ်',
      cost: Number(medCostInput.value) || 0,
      price: Number(medPriceInput.value) || 0
    };
    medicines.push(newMed);
  }

  // Barcode ၃ လုံး အစီအစဉ်အတိုင်း (001, 002, 003...) ပြန်စီမည်
  medicines.sort((a, b) => Number(a.barcode) - Number(b.barcode) || a.id - b.id);

  saveData();
  renderMedicines();
  updateSummary();
  addMedicineForm.reset();
  editMedIdInput.value = '';
  addModal.classList.remove('show');
});

searchInput.addEventListener('input', renderMedicines);
categoryFilter.addEventListener('change', renderMedicines);

renderMedicines();
renderSalesLog();
updateSummary();