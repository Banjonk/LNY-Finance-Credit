// scripts/run_pipeline.js - LNY Finance & Credit Sentinel + Banner Crawler Bot
const fs = require('fs');
const path = require('path');
const https = require('https');
const http = require('http');
const { sendLineMessage } = require('./line_notifier');

const DB_DIR = path.join(__dirname, '..', 'database');
const AFFILIATES_JSON = path.join(DB_DIR, 'affiliates.json');
const AFFILIATES_JS = path.join(DB_DIR, 'affiliates.js');

function crawlLinkAndBanner(url, maxRedirects = 6) {
  return new Promise((resolve) => {
    if (maxRedirects <= 0) return resolve({ ok: true, status: 302, bannerUrl: '' });
    const client = url.startsWith('https') ? https : http;
    const req = client.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml'
      },
      timeout: 15000
    }, (res) => {
      if ([301, 302, 307, 308].includes(res.statusCode) && res.headers.location) {
        const nextUrl = new URL(res.headers.location, url).href;
        res.resume();
        return resolve(crawlLinkAndBanner(nextUrl, maxRedirects - 1));
      }

      let html = '';
      res.setEncoding('utf8');
      res.on('data', chunk => { if (html.length < 120000) html += chunk; });
      res.on('end', () => {
        let bannerUrl = '';
        const ogMatch = html.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]+content=["']([^"']+)["']/i)
                     || html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:image|twitter:image)["']/i);
        if (ogMatch && ogMatch[1]) {
          try {
            bannerUrl = new URL(ogMatch[1], url).href;
          } catch (e) {}
        }
        resolve({
          ok: res.statusCode >= 200 && res.statusCode < 400,
          status: res.statusCode,
          bannerUrl
        });
      });
    });
    req.on('error', () => resolve({ ok: false, status: 'ERR', bannerUrl: '' }));
    req.on('timeout', () => { req.destroy(); resolve({ ok: false, status: 'TIMEOUT', bannerUrl: '' }); });
  });
}

async function main() {
  console.log('🚀 เริ่มรัน LNY Finance & Credit Bot (เช็กลิงก์ + ดึงแบนเนอร์ธนาคาร)...');
  const nowThai = new Date().toLocaleString('th-TH', { timeZone: 'Asia/Bangkok' });

  const products = JSON.parse(fs.readFileSync(AFFILIATES_JSON, 'utf8'));
  let okCount = 0;
  let bannerCount = 0;
  const brokenList = [];

  for (const item of products) {
    console.log(`🔍 ตรวจสอบ: ${item.name}...`);
    const result = await crawlLinkAndBanner(item.url);
    item.lastChecked = nowThai;
    item.linkActive = result.ok;
    if (result.bannerUrl && result.bannerUrl.startsWith('http')) {
      item.bannerUrl = result.bannerUrl;
    }
    if (item.bannerUrl) bannerCount++;

    if (result.ok) {
      okCount++;
    } else {
      brokenList.push(`${item.name} (${result.status})`);
    }
  }

  fs.writeFileSync(AFFILIATES_JSON, JSON.stringify(products, null, 2), 'utf8');
  fs.writeFileSync(AFFILIATES_JS, `// Auto-updated by LNY Finance Sentinel Bot (${nowThai})\nwindow.LNY_AFFILIATES = ${JSON.stringify(products, null, 2)};\n`, 'utf8');

  let report = `💳 รายงาน LNY Finance & Credit Bot\n`;
  report += `🕒 เวลา: ${nowThai}\n`;
  report += `✅ ลิงก์พร้อมใช้งาน: ${okCount}/${products.length} รายการ\n`;
  report += `🖼️ ดึงภาพแบนเนอร์ธนาคาร: ${bannerCount}/${products.length} รายการ\n`;
  if (brokenList.length > 0) {
    report += `🚨 ลิงก์มีปัญหา (${brokenList.length}):\n- ${brokenList.join('\n- ')}`;
  } else {
    report += `🎉 ทุกลิงก์ทำงานปกติ 100%`;
  }

  console.log(report);
  await sendLineMessage(report);
}

main();
