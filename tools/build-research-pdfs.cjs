'use strict';

const path = require('node:path');
const fs = require('node:fs/promises');
const { chromium } = require('playwright');
const data = require('../dist/research-data.js');

const output = path.resolve(__dirname, '../dist/assets/research');
const authors = new Map(data.analysts.map(person => [person.id,person.name]));
const recommendations = new Map(data.recommendations.map(item => [item.reportId,item]));
const esc = value => String(value).replace(/[&<>"']/g,char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const notes = {
 daily:['Compare these observations with the next briefing to distinguish session-specific flows from changes in the broader market trend.','Bandingkan pengamatan ini dengan laporan berikutnya untuk membedakan arus transaksi harian dari perubahan tren pasar.'],
 equity:['Reassess the earnings and valuation case if operating margins, cost of capital or guidance move outside the assumptions in this note.','Tinjau kembali proyeksi laba dan valuasi jika margin, biaya modal, atau panduan manajemen keluar dari asumsi dalam laporan ini.'],
 sector:['Compare the case across issuers with different cost structures and distribution networks. Sector conditions can affect each company differently.','Bandingkan skenario antar emiten dengan struktur biaya dan distribusi yang berbeda. Kondisi sektor dapat memengaruhi setiap perusahaan secara berbeda.'],
 economy:['Separate seasonal effects from persistent changes before drawing a conclusion from one release. These example indicators do not represent official statistics.','Pisahkan pengaruh musiman dari perubahan yang bertahan sebelum menarik kesimpulan dari satu rilis. Indikator contoh ini bukan statistik resmi.'],
 fixed:['Run a parallel yield-shift scenario alongside a curve-steepening scenario. Compare duration, carry and liquidity when revisiting exposure.','Uji perubahan imbal hasil paralel dan skenario kurva yang lebih curam. Bandingkan durasi, carry, dan likuiditas sebelum meninjau eksposur.'],
 strategy:['Use the themes as scenarios with explicit review conditions. Revisit the exposures after earnings revisions or a meaningful change in market breadth.','Gunakan tema sebagai skenario dengan kondisi peninjauan yang jelas. Tinjau eksposur setelah revisi laba atau perubahan penting dalam partisipasi pasar.'],
};

function html(report) {
 const id = report.language==='id', lang = id?'id-ID':'en-GB', l = (en,indonesian) => id?indonesian:en;
 const amount = (n,digits=0) => Number(n).toLocaleString(lang,{maximumFractionDigits:digits});
 const reportDate = new Intl.DateTimeFormat(lang,{dateStyle:'long',timeZone:'UTC'}).format(new Date(report.date));
 const rec = recommendations.get(report.id), chart = data.chartData[report.chart];
 const demo = l('Illustrative research, ratings and prices. No official Mirae Asset recommendations.','Riset, rekomendasi, dan harga ilustratif. Bukan rekomendasi resmi Mirae Asset.');
 return `<!doctype html><html lang="${report.language}"><head><meta charset="utf-8"><title>${esc(report.title)}</title><style>
 body{font:12.5px/1.6 Arial,sans-serif;color:#20262d;margin:0}header{border-top:4px solid #dc680d;padding-top:18px}
 .brand{font-size:14px;font-weight:700;color:#8d4407}.meta{font-size:11px;color:#4b5865}
 h1{font-size:29px;line-height:1.18;margin:10px 0 12px}h2{font-size:15px;margin:19px 0 5px}
 p{margin:3px 0 7px}ul{padding-left:16px;margin:0}li{padding:2px 0}
 .note{margin:14px 0;padding:9px 11px;background:#f4f1ee}table{border-collapse:collapse;width:100%}
 th,td{border-bottom:1px solid #d9dce0;text-align:left;padding:3px 5px}th{color:#3e4650}
 footer{color:#4b5865;font-size:10px;border-top:1px solid #d9dce0;margin-top:26px;padding-top:9px}
 </style></head><body>
 <header><div class="brand">MAPS Desktop Research</div><h1>${esc(report.title)}</h1>
 <div class="meta">${esc(data.categories[report.category][id?1:0])} · ${esc(authors.get(report.analyst))} · ${esc(reportDate)} · ${id?'Bahasa Indonesia':'English'}</div>
 ${report.tickers.length?`<div class="meta">${esc(report.tickers.join(' · '))}</div>`:''}</header>
 <p class="note">${esc(demo)}</p>
 <h2>${l('Executive summary','Ringkasan eksekutif')}</h2><p>${esc(report.summary)}</p>
 <h2>${l('Key findings','Temuan utama')}</h2><ul>${report.highlights.map(text=>`<li>${esc(text)}</li>`).join('')}</ul>
 ${rec?`<h2>${l('Illustrative valuation','Valuasi ilustratif')}</h2><p>${rec.rating} · ${l('Reference','Acuan')} Rp${amount(rec.price)} · ${l('Target','Target')} Rp${amount(rec.target)} · ${amount(rec.upside,1)}%</p>`:''}
 ${chart?`<h2>${esc(chart.title[id?1:0])}</h2><table><thead><tr><th>${l('Period','Periode')}</th><th>${l('Sample value','Nilai contoh')} (${chart.unit})</th></tr></thead>
 <tbody>${chart.points.map(([period,value])=>`<tr><td>${esc(period)}</td><td>${amount(value,2)}</td></tr>`).join('')}</tbody></table>`:''}
 <h2>${l('What to monitor','Hal yang perlu dipantau')}</h2><p>${esc(notes[report.category][id?1:0])}</p>
 <footer>${l('MAPS Desktop demo report · 1','Laporan demo MAPS Desktop · 1')}</footer></body></html>`;
}

async function build() {
 await fs.mkdir(output,{recursive:true});
 const browser = await chromium.launch({channel:process.env.MAPS_PDF_BROWSER||'chrome',headless:true});
 try {
  const page = await browser.newPage();
  for (const report of data.reports) {
   await page.setContent(html(report));
   await page.pdf({
    path:path.join(output,report.id+'.pdf'),format:'A4',printBackground:true,
    margin:{top:'17mm',left:'18mm',right:'18mm',bottom:'16mm'},
   });
  }
 } finally {
  await browser.close();
 }
}

build().catch(error=>{console.error(error.message);process.exitCode=1;});
