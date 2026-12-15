// scripts/run_pipeline.js - LNY Finance & Credit Nightly Sentinel Bot
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { sendLineMessage } = require('./line_notifier');

const DB_DIR = path.join(__dirname, '..', 'database');
const AFFILIATES_JSON = path.join(DB_DIR, 'affiliates.json');
const AFFILIATES_JS = path.join(DB_DIR, 'affiliates.js');

function checkUrlStatus(url, maxRedirects = 6) {
  return new Promise((resolve) => {
    if (maxRedirects <= 0) return resolve({ ok: true, status: 302 });
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36'
      },
      timeout: 15000
    }, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        const nextUrl = new URL(res.headers.location, url).href;
        res.resume();
        return resolve(checkUrlStatus(nextUrl, maxRedirects - 1));
      }
      res.resume();
      resolve({ ok: res.statusCode >= 200 && res.statusCode < 400, status: res.statusCode });
    });
    req.on('error', () => resolve({ ok: false, status: 'ERR' }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, status: 'TIMEOUT' }); });
  });
}

async function main() {
  console.log('🚀 เริ่มรัน LNY Finance & Credit Sentinel Bot...');
  const nowThai = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  const products = JSON.parse(fs.readFileSync(AFFILIATES_JSON, 'utf8'));
  let okCount = 0;
  const brokenList = [];

  for (const item of products) {
    console.log(`🔍 ตรวจสอบลิงก์: ${item.name}...`);
    const result = await checkUrlStatus(item.url);
    item.lastChecked = nowThai;
    item.linkActive = result.ok;
    if (result.ok) {
      okCount++;
    } else {
      brokenList.push(`${item.name} (${result.status})`);
    }
  }

  fs.writeFileSync(AFFILIATES_JSON, JSON.stringify(products, null, 2), 'utf8');
  fs.writeFileSync(AFFILIATES_JS, `// Auto-checked by LNY Finance Sentinel Bot (${nowThai})\nwindow.LNY_AFFILIATES = ${JSON.stringify(products, null, 2)};\n`, 'utf8');

  let report = `💳 รายงาน LNY Finance & Credit Bot\n`;
  report += `🕒 เวลา: ${nowThai}\n`;
  report += `✅ ลิงก์สมัครสินเชื่อ/บัตรพร้อมใช้งาน: ${okCount}/${products.length} รายการ\n`;
  if (brokenList.length > 0) {
    report += `🚨 ลิงก์มีปัญหา (${brokenList.length}):\n- ${brokenList.join('\n- ')}`;
  } else {
    report += `🎉 ทุกลิงก์ผลิตภัณฑ์การเงินทำงานปกติ 100%`;
  }

  console.log(report);
  await sendLineMessage(report);
}

main();