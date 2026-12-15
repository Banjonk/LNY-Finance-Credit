let allProducts = [];
let currentCategory = 'all';

const CATEGORY_LABELS = {
  credit_card: 'บัตรเครดิต',
  personal_loan: 'บัตรกดเงินสด & สินเชื่อบุคคล',
  car_loan: 'สินเชื่อทะเบียนรถยนต์',
  home_loan: 'สินเชื่อบ้าน & รีไฟแนนซ์'
};

document.addEventListener('DOMContentLoaded', () => {
  initFilters();
  initLoanCalculator();
  loadProducts();
});

async function loadProducts() {
  if (Array.isArray(window.LNY_AFFILIATES) && window.LNY_AFFILIATES.length > 0) {
    allProducts = window.LNY_AFFILIATES;
    renderCards();
  }

  if (window.location.protocol.startsWith('http')) {
    try {
      const res = await fetch(`database/affiliates.json?v=${Date.now()}`);
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data) && data.length > 0) {
          allProducts = data;
          renderCards();
        }
      }
    } catch (e) {
      console.log('Loaded from local JS database.');
    }
  }
}

function renderCards() {
  const grid = document.getElementById('dealsGrid');
  const keyword = document.getElementById('searchInput').value.trim().toLowerCase();

  const filtered = allProducts.filter(item => {
    const matchCat = currentCategory === 'all' || item.category === currentCategory;
    const text = `${item.name} ${item.highlight} ${item.desc} ${item.badge} ${CATEGORY_LABELS[item.category] || ''}`.toLowerCase();
    const matchKey = !keyword || text.includes(keyword);
    return matchCat && matchKey;
  });

  document.getElementById('resultCount').textContent = `แสดง ${filtered.length} รายการ`;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-12 text-slate-400">ไม่พบผลิตภัณฑ์การเงินที่ค้นหา ลองพิมพ์คำว่า บัตรเครดิต, กดเงินสด, KTC, ttb หรือ กรุงศรี</div>`;
    return;
  }

  grid.innerHTML = filtered.map(item => `
    <article class="glass-card rounded-2xl p-5 flex flex-col justify-between">
      <div class="space-y-3">
        <div class="flex items-start justify-between gap-2">
          <span class="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-amber-400/15 text-amber-300 border border-amber-400/30">
            ${item.badge}
          </span>
          <span class="text-[11px] text-slate-400">${CATEGORY_LABELS[item.category] || ''}</span>
        </div>

        <div>
          <h3 class="text-base font-bold text-white leading-snug">${item.name}</h3>
          <p class="text-xs font-medium text-cyan-400 mt-1">${item.highlight}</p>
        </div>

        <p class="text-xs text-slate-300 leading-relaxed">${item.desc}</p>

        <div class="text-[11px] bg-slate-950/90 border border-amber-500/25 rounded-lg p-2.5 text-amber-200/90 leading-relaxed">
          ⚠️ ${item.botWarning}
        </div>
      </div>

      <div class="pt-4 mt-4 border-t border-slate-800">
        <a href="${item.url}" target="_blank" rel="nofollow sponsored noopener"
          class="w-full inline-flex items-center justify-center gap-1.5 py-2.5 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs transition shadow-md">
          สมัครผ่านเว็บไซต์ทางการ →
        </a>
      </div>
    </article>
  `).join('');
}

function initFilters() {
  document.getElementById('searchInput').addEventListener('input', renderCards);
  document.querySelectorAll('.cat-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.cat;
      document.querySelectorAll('.cat-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === currentCategory));
      renderCards();
    });
  });
}

function initLoanCalculator() {
  document.getElementById('calcLoanBtn').addEventListener('click', () => {
    const amount = parseFloat(document.getElementById('loanAmount').value) || 0;
    const annualRate = parseFloat(document.getElementById('interestRate').value) || 0;
    const months = parseInt(document.getElementById('loanMonths').value, 10) || 1;

    const monthlyRate = (annualRate / 100) / 12;
    let monthlyPayment = 0;

    if (monthlyRate === 0) {
      monthlyPayment = amount / months;
    } else {
      monthlyPayment = (amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
    }

    const totalPayment = monthlyPayment * months;
    document.getElementById('loanResult').innerHTML =
      `ผ่อนชำระประมาณ <strong class="text-amber-400">~${Math.round(monthlyPayment).toLocaleString()} บาท/เดือน</strong> (ยอดชำระรวมโดยประมาณ ${Math.round(totalPayment).toLocaleString()} บาท)`;
  });
}