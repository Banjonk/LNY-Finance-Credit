let allProducts = [];
let currentCategory = 'all';
let currentBank = 'all';
let currentPage = 1;

const CATEGORY_LABELS = {
  credit_card: 'บัตรเครดิต',
  personal_loan: 'กดเงินสด & สินเชื่อ',
  car_loan: 'สินเชื่อทะเบียนรถ',
  home_loan: 'สินเชื่อบ้าน'
};

// โลโก้ทางการ + ธีมสีประจำธนาคาร (แสดงทันทีและเป็น Fallback หากดึงแบนเนอร์ไม่ได้)
const BANK_BRANDS = {
  ttb: {
    label: 'ttb bank',
    domain: 'ttbbank.com',
    gradient: 'from-[#002D63] via-[#0050F0] to-[#FF6600]',
    badgeColor: 'bg-blue-600 text-white'
  },
  krungsri: {
    label: 'Krungsri',
    domain: 'krungsri.com',
    gradient: 'from-[#422006] via-[#713f12] to-[#eab308]',
    badgeColor: 'bg-amber-400 text-slate-950'
  },
  lh: {
    label: 'LH Bank',
    domain: 'lhbank.co.th',
    gradient: 'from-[#064e3b] via-[#047857] to-[#10b981]',
    badgeColor: 'bg-emerald-500 text-slate-950'
  },
  ktc: {
    label: 'KTC',
    domain: 'ktc.co.th',
    gradient: 'from-[#7f1d1d] via-[#b91c1c] to-[#ef4444]',
    badgeColor: 'bg-red-600 text-white'
  },
  uob: {
    label: 'UOB Thailand',
    domain: 'uob.co.th',
    gradient: 'from-[#172554] via-[#1e3a8a] to-[#dc2626]',
    badgeColor: 'bg-blue-800 text-white'
  },
  kasikorn: {
    label: 'Kasikorn Leasing',
    domain: 'kasikornbank.com',
    gradient: 'from-[#052e16] via-[#15803d] to-[#22c55e]',
    badgeColor: 'bg-green-600 text-white'
  },
  lotus: {
    label: "Lotus's Money Plus",
    domain: 'lotussmoney.com',
    gradient: 'from-[#064e3b] via-[#0d9488] to-[#facc15]',
    badgeColor: 'bg-teal-500 text-slate-950'
  },
  srisawad: {
    label: 'ศรีสวัสดิ์ เงินติดล้อ',
    domain: 'sawad.co.th',
    gradient: 'from-[#1e1b4b] via-[#3730a3] to-[#f59e0b]',
    badgeColor: 'bg-indigo-600 text-white'
  },
  kashjoy: {
    label: 'Kashjoy',
    domain: 'kashjoy.com',
    gradient: 'from-[#4c1d95] via-[#6d28d9] to-[#ec4899]',
    badgeColor: 'bg-purple-600 text-white'
  },
  turbo: {
    label: 'เงินเทอร์โบ',
    domain: 'turbo.co.th',
    gradient: 'from-[#7c2d12] via-[#c2410c] to-[#f97316]',
    badgeColor: 'bg-orange-500 text-white'
  }
};

function detectBankKey(item) {
  const id = (item.id || '').toLowerCase();
  const name = (item.name || '').toLowerCase();
  if (id.includes('ttb') || name.includes('ttb')) return 'ttb';
  if (id.includes('krungsri') || id.includes('car4cash') || name.includes('กรุงศรี')) return 'krungsri';
  if (id.includes('lh-') || name.includes('lh bank')) return 'lh';
  if (id.includes('ktc') || name.includes('ktc')) return 'ktc';
  if (id.includes('uob') || name.includes('uob')) return 'uob';
  if (id.includes('kasikorn') || name.includes('kasikorn')) return 'kasikorn';
  if (id.includes('lotus') || name.includes('lotus')) return 'lotus';
  if (id.includes('srisawad') || name.includes('ศรีสวัสดิ์')) return 'srisawad';
  if (id.includes('kashjoy') || name.includes('kashjoy')) return 'kashjoy';
  if (id.includes('turbo') || name.includes('เทอร์โบ')) return 'turbo';
  return 'krungsri';
}

function getItemsPerPage() {
  const w = window.innerWidth;
  const isLandscape = window.innerWidth > window.innerHeight;
  if (w < 1024 && !isLandscape) return 4; // มือถือแนวตั้ง: 2 คอลัมน์ x 2 แถว = 4 การ์ด/หน้า
  if (w < 1024 && isLandscape) return 6;  // มือถือแนวนอน: 3 คอลัมน์ x 2 แถว = 6 การ์ด/หน้า
  return 9;                               // Desktop: 3 คอลัมน์ x 3 แถว = 9 การ์ด/หน้า
}

document.addEventListener('DOMContentLoaded', () => {
  initFilters();
  initLoanCalculator();
  loadProducts();
  window.addEventListener('resize', () => renderCards());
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
    } catch (e) {}
  }
}

function renderCards() {
  const grid = document.getElementById('dealsGrid');
  const keyword = document.getElementById('searchInput').value.trim().toLowerCase();

  const filtered = allProducts.filter(item => {
    const matchCat = currentCategory === 'all' || item.category === currentCategory;
    const bankKey = detectBankKey(item);
    let matchBank = true;
    if (currentBank === 'nonbank') {
      matchBank = ['kasikorn', 'lotus', 'srisawad', 'kashjoy', 'turbo'].includes(bankKey);
    } else if (currentBank !== 'all') {
      matchBank = bankKey === currentBank;
    }

    const text = `${item.name} ${item.highlight} ${item.desc} ${item.badge} ${CATEGORY_LABELS[item.category] || ''}`.toLowerCase();
    const matchKey = !keyword || text.includes(keyword);
    return matchCat && matchBank && matchKey;
  });

  const perPage = getItemsPerPage();
  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  if (currentPage > totalPages) currentPage = totalPages;

  const startIdx = (currentPage - 1) * perPage;
  const pageItems = filtered.slice(startIdx, startIdx + perPage);

  document.getElementById('resultCount').textContent = `${filtered.length} รายการ`;
  document.getElementById('pageIndicator').textContent = `หน้า ${currentPage} / ${totalPages}`;

  if (filtered.length === 0) {
    grid.innerHTML = `<div class="col-span-full text-center py-10 text-xs text-slate-400">ไม่พบผลิตภัณฑ์ตามเงื่อนไขที่เลือก ลองกดปุ่ม "ทั้งหมด" หรือเปลี่ยนธนาคาร</div>`;
    document.getElementById('paginationBar').innerHTML = '';
    return;
  }

  grid.innerHTML = pageItems.map(item => {
    const bankKey = detectBankKey(item);
    const brand = BANK_BRANDS[bankKey] || BANK_BRANDS.ttb;
    const clearbitLogo = `https://logo.clearbit.com/${brand.domain}`;
    const googleFavicon = `https://www.google.com/s2/favicons?domain=${brand.domain}&sz=128`;
    const bannerImg = item.bannerUrl || '';

    return `
      <article class="glass-card rounded-xl sm:rounded-2xl overflow-hidden flex flex-col justify-between">
        <div>
          <!-- ส่วนภาพโฆษณา / โลโก้ธนาคาร -->
          <div class="bank-banner-box bg-gradient-to-r ${brand.gradient}">
            ${bannerImg
              ? `<img src="${bannerImg}" alt="${item.name}" class="bank-banner-img" onerror="this.style.display='none'; this.nextElementSibling.style.display='flex';" />`
              : ''
            }
            <div class="${bannerImg ? 'hidden' : 'flex'} items-center gap-2.5 px-3 py-2">
              <img src="${clearbitLogo}" alt="${brand.label}"
                onerror="this.onerror=null; this.src='${googleFavicon}';"
                class="w-9 h-9 sm:w-11 sm:h-11 rounded-xl bg-white p-1.5 object-contain shadow-md shrink-0" />
              <div class="text-left">
                <p class="text-[11px] sm:text-xs font-bold text-white drop-shadow leading-tight">${brand.label}</p>
                <p class="text-[9px] sm:text-[10px] text-white/85 line-clamp-1">${item.badge}</p>
              </div>
            </div>
            <span class="absolute top-1.5 right-1.5 px-2 py-0.5 rounded text-[9px] font-bold bg-slate-950/80 text-amber-300 backdrop-blur-sm">
              ${CATEGORY_LABELS[item.category] || ''}
            </span>
          </div>

          <!-- เนื้อหาการ์ด -->
          <div class="p-2.5 sm:p-4 space-y-1.5 sm:space-y-2">
            <h3 class="text-xs sm:text-sm font-bold text-white leading-snug line-clamp-2">${item.name}</h3>
            <p class="text-[11px] sm:text-xs font-medium text-cyan-400 leading-snug line-clamp-2">${item.highlight}</p>
            <p class="hidden sm:block text-[11px] text-slate-300 leading-relaxed line-clamp-2">${item.desc}</p>

            <div class="text-[9px] sm:text-[10px] bg-slate-950/90 border border-amber-500/25 rounded-lg p-1.5 sm:p-2 text-amber-200/90 leading-snug line-clamp-2">
              ⚠️ ${item.botWarning}
            </div>
          </div>
        </div>

        <div class="px-2.5 pb-2.5 sm:px-4 sm:pb-4 pt-1">
          <a href="${item.url}" target="_blank" rel="nofollow sponsored noopener"
            class="w-full inline-flex items-center justify-center py-2 px-2.5 rounded-lg sm:rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[11px] sm:text-xs transition shadow">
            สมัครผ่านเว็บไซต์ทางการ →
          </a>
        </div>
      </article>
    `;
  }).join('');

  renderPagination(totalPages);
}

function renderPagination(totalPages) {
  const bar = document.getElementById('paginationBar');
  if (totalPages <= 1) {
    bar.innerHTML = '';
    return;
  }

  let html = `
    <button onclick="goToPage(${currentPage - 1})" ${currentPage === 1 ? 'disabled' : ''}
      class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-900 text-slate-200 disabled:opacity-40">
      ← ก่อนหน้า
    </button>
  `;

  for (let i = 1; i <= totalPages; i++) {
    const activeClass = i === currentPage
      ? 'bg-amber-400 text-slate-950 border-amber-400 font-bold'
      : 'bg-slate-900 text-slate-300 border-slate-700 hover:border-amber-400/50';
    html += `<button onclick="goToPage(${i})" class="w-8 h-8 rounded-lg text-xs border ${activeClass}">${i}</button>`;
  }

  html += `
    <button onclick="goToPage(${currentPage + 1})" ${currentPage === totalPages ? 'disabled' : ''}
      class="px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-700 bg-slate-900 text-slate-200 disabled:opacity-40">
      ถัดไป →
    </button>
  `;
  bar.innerHTML = html;
}

window.goToPage = function(page) {
  currentPage = page;
  renderCards();
  document.getElementById('catalogSection').scrollIntoView({ behavior: 'smooth' });
};

function initFilters() {
  document.getElementById('searchInput').addEventListener('input', () => {
    currentPage = 1;
    renderCards();
  });

  document.querySelectorAll('#categoryMenu .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentCategory = btn.dataset.cat;
      currentPage = 1;
      document.querySelectorAll('#categoryMenu .filter-btn').forEach(b => b.classList.toggle('active', b.dataset.cat === currentCategory));
      document.getElementById('activeFilterTitle').textContent = btn.textContent.trim();
      renderCards();
    });
  });

  document.querySelectorAll('#bankMenu .filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      currentBank = btn.dataset.bank;
      currentPage = 1;
      document.querySelectorAll('#bankMenu .filter-btn').forEach(b => b.classList.toggle('active', b.dataset.bank === currentBank));
      renderCards();
    });
  });

  const toggleBtn = document.getElementById('toggleCalcBtn');
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      document.getElementById('calcBody').classList.toggle('hidden');
    });
  }
}

function initLoanCalculator() {
  document.getElementById('calcLoanBtn').addEventListener('click', () => {
    const amount = parseFloat(document.getElementById('loanAmount').value) || 0;
    const annualRate = parseFloat(document.getElementById('interestRate').value) || 0;
    const months = parseInt(document.getElementById('loanMonths').value, 10) || 1;
    const monthlyRate = (annualRate / 100) / 12;

    const monthlyPayment = monthlyRate === 0
      ? amount / months
      : (amount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -months));
    const totalPayment = monthlyPayment * months;

    document.getElementById('loanResult').innerHTML =
      `ผ่อน <strong class="text-amber-400">~${Math.round(monthlyPayment).toLocaleString()} บ./เดือน</strong> (รวม ${Math.round(totalPayment).toLocaleString()} บ.)`;
  });
}
