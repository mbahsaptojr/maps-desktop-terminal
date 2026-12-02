'use strict';
(() => {
  const labels = new Map(`
Action=Tindakan
Actions=Tindakan
Action Type=Jenis transaksi
Account=Akun
Account settings=Pengaturan akun
Account balance=Saldo akun
Accept=Terima
Add=Tambah
Add broker=Tambah broker
Add stock=Tambah saham
Add Stocks=Tambah saham
Add widget=Tambah widget
Add Watchlist=Tambah daftar pantau
Add to Watchlist=Tambah ke daftar pantau
Advanced Settings=Pengaturan lanjutan
All=Semua
All Market=Semua pasar
All Stocks=Semua saham
All Time=Semua waktu
All Watchlist=Semua daftar pantau
Amount=Jumlah
Apply=Terapkan
Ask=Jual
Average=Rata-rata
Avg=Rata-rata
Avg price=Harga rata-rata
Avg. price=Harga rata-rata
Avg NAV=NAB rata-rata
Balance lot=Saldo lot
Back=Kembali
Back to Order=Kembali ke pesanan
Bid=Beli
Block=Blokir
Bonds & Mutual Funds=Obligasi & reksa dana
Browse all=Lihat semua
Buy Val=Nilai beli
Calendar month=Bulan kalender
Call Warrant=Waran beli
Cancel Order=Batalkan pesanan
Candle Search=Pencarian pola lilin
Cash=Kas
Cash on Hand=Saldo kas
Change=Perubahan
Changes=Perubahan
Chart=Grafik
Chart and actions=Grafik dan tindakan
Clear=Hapus
Clear All=Hapus semua
Clear filters=Hapus filter
Close=Tutup
Closing auction=Lelang penutupan
Company=Emiten
Company overview=Ringkasan emiten
Concentration=Konsentrasi
Continue Learning=Lanjut belajar
Control=Kontrol
Coupon=Kupon
Coupon Rate=Tingkat kupon
Coupon Income (YTD)=Pendapatan kupon tahun berjalan
Current=Saat ini
Customize=Sesuaikan
Daily=Harian
Daily activity broker=Aktivitas broker harian
Date=Tanggal
Day=Hari
Delete=Hapus
Delete workspace=Hapus ruang kerja
Description=Deskripsi
Details=Detail
Distribution=Distribusi
Done=Selesai
Edit=Ubah
Empty=Kosong
Equity=Ekuitas
Execution=Eksekusi
Exercise amount=Jumlah pelaksanaan
Exit without saving=Keluar tanpa menyimpan
Exponential=Eksponensial
Favorite=Favorit
Favorites=Favorit
Feed source=Sumber linimasa
Filled=Terpenuhi
Fill and Kill (FAK)=Isi dan batalkan sisa (FAK)
Financial statements=Laporan keuangan
Find a stock=Cari saham
Foreign=Asing
Forever=Selamanya
Freq=Frekuensi
From My Watchlist=Dari daftar pantau saya
Gainers=Penguatan
Good For Day=Berlaku hari ini
Good Till Cancelled=Berlaku sampai dibatalkan
Gross weighted avg=Rata-rata bruto tertimbang
Hidden=Disembunyikan
High=Tertinggi
High Shareholding Concentration=Konsentrasi kepemilikan saham tinggi
How this is calculated=Cara perhitungan
In My Portfolio=Di portofolio saya
Income statement=Laporan laba rugi
Indicator=Indikator
Indicators=Indikator
Initial price=Harga awal
Instrument=Instrumen
Invested=Modal investasi
Investor Type=Jenis investor
IPO Price=Harga IPO
Issuer=Emiten
Key Stats=Statistik utama
Keyboard shortcuts=Pintasan keyboard
Last=Terakhir
Last Price=Harga terakhir
Last 7D=7 hari terakhir
Last 1 Month=1 bulan terakhir
Last 3 Months=3 bulan terakhir
Last 6 Months=6 bulan terakhir
Last 1 Year=1 tahun terakhir
Latest NAV=NAB terkini
Leverage=Leverage
Limit Order=Pesanan limit
Limit If Touched=Limit jika tersentuh
Live=Langsung
Local=Lokal
Log Out=Keluar
Lookback candles=Jumlah lilin historis
Losers=Pelemahan
Loss=Rugi
Lot Done=Lot terpenuhi
Low=Terendah
Market=Pasar
Market Order=Pesanan pasar
Market Price=Harga pasar
Market Type=Jenis pasar
Market value=Nilai pasar
Market-wide=Seluruh pasar
Match=Terpenuhi
Maturity=Jatuh tempo
Max Buy=Maks. beli
Max Sell=Maks. jual
Message Requests=Permintaan pesan
Messages=Pesan
Month-end=Akhir bulan
Month to Date=Bulan berjalan
Monthly=Bulanan
Moving Average=Rata-rata bergerak
Moving Average Summary=Ringkasan rata-rata bergerak
My Watchlist=Daftar pantau saya
My order=Pesanan saya
Name=Nama
Negative=Negatif
Net Amount=Jumlah bersih
Net Foreign=Asing bersih
Net Lot=Lot bersih
Net lot=Lot bersih
Net Val=Nilai bersih
Net val=Nilai bersih
Net value=Nilai bersih
Neutral=Netral
New Message=Pesan baru
New workspace=Ruang kerja baru
New price · IDR=Harga baru · IDR
Next=Berikutnya
No holdings yet=Belum ada kepemilikan
No executions yet=Belum ada transaksi
No local price alerts=Belum ada notifikasi harga lokal
No matching activity=Tidak ada aktivitas yang cocok
No matching orders=Tidak ada pesanan yang cocok
No matching shortcuts.=Tidak ada pintasan yang cocok.
No matching stocks=Tidak ada saham yang cocok
No matching templates=Tidak ada templat yang cocok
No open orders at this price.=Tidak ada pesanan terbuka di harga ini.
No orders yet=Belum ada pesanan
No recent trades=Belum ada transaksi terbaru
No sample executions yet.=Belum ada transaksi contoh.
No sample trades match=Tidak ada transaksi contoh yang cocok
No stock selected=Belum ada saham dipilih
No stocks found=Saham tidak ditemukan
No stocks match.=Tidak ada saham yang cocok.
No stocks in this watchlist.=Belum ada saham dalam daftar pantau ini.
No templates match your search=Tidak ada templat yang cocok dengan pencarian
No transactions=Tidak ada transaksi
No widgets match this search=Tidak ada widget yang cocok dengan pencarian
Nominal Value=Nilai nominal
Open=Terbuka
Open Research=Buka riset
Order=Pesanan
Order ID=ID pesanan
Order Type=Jenis pesanan
Order accepted=Pesanan diterima
Order behavior=Perilaku pesanan
Order ticket=Form pesanan
Others=Lainnya
Ownership data unavailable=Data kepemilikan tidak tersedia
Page=Halaman
Partial=Terpenuhi sebagian
Pause=Jeda
Paused=Dijeda
Period=Periode
Play=Putar
Poll=Jajak pendapat
Poll Length=Durasi jajak pendapat
Portfolio Allocation=Alokasi portofolio
Positive=Positif
Positive returns=Imbal hasil positif
Post=Kirim
Previous=Sebelumnya
Prev=Sebelumnya
Prev. close=Penutupan sebelumnya
Price=Harga
Price alerts=Notifikasi harga
Price Range · Rp=Rentang harga · Rp
Probability=Probabilitas
Product information=Informasi produk
Profit=Laba
Profitability=Profitabilitas
Purchase Price=Harga beli
Put Warrant=Waran jual
Qty=Jumlah
Qty (units)=Jumlah (unit)
Quantity=Jumlah
Quantity · lot=Jumlah · lot
Quantity to exercise (units)=Jumlah pelaksanaan (unit)
Raised=Dana dihimpun
Read more=Baca selengkapnya
Reference & Help=Referensi & bantuan
Refresh=Segarkan
Regular=Reguler
Regular market=Pasar reguler
Rejected=Ditolak
Remove=Hapus
Remove widget=Hapus widget
Reset=Atur ulang
Reset chart=Atur ulang grafik
Reset layout=Atur ulang tata letak
Reset Learning Progress=Atur ulang progres belajar
Return=Imbal hasil
Retry=Coba lagi
Right Issue=HMETD
Rows=Baris
Rule=Aturan
Run=Jalankan
Sample universe=Daftar saham contoh
Save alert=Simpan notifikasi
Save local alert=Simpan notifikasi lokal
Save Screener=Simpan penyaring
Saved Analysis=Analisis tersimpan
Saved workspaces=Ruang kerja tersimpan
Screen name=Nama filter
Screening Results=Hasil penyaringan
Search=Cari
Search Symbol=Cari kode saham
Search symbol=Cari kode saham
Search holdings=Cari kepemilikan
Search Stocks=Cari saham
Search workspaces=Cari ruang kerja
Sector=Sektor
Select=Pilih
Select a Stock=Pilih saham
Select a stock=Pilih saham
Select Broker=Pilih broker
Selected shape=Pola dipilih
Selected-period totals=Total periode terpilih
Sell Val=Nilai jual
Send=Kirim
Session I=Sesi I
Session II=Sesi II
Share=Saham
Shareholders=Pemegang saham
Shares Traded=Saham diperdagangkan
Side=Sisi
Simple=Sederhana
Sort by=Urutkan berdasarkan
Source=Sumber
Start with an empty canvas=Mulai dari kanvas kosong
Status=Status
Stock=Saham
Stock allocation=Alokasi saham
Stock Type=Jenis saham
Stock Split=Pemecahan saham
Reverse Split=Penggabungan saham
Submitted=Diajukan
Suspended=Suspensi
Symbol=Kode saham
Target=Target
Target Price=Target harga
Target Price Duration=Durasi target harga
Target price · IDR=Target harga · IDR
Technical Indicators=Indikator teknikal
Templates=Templat
Time=Waktu
Timeline=Lini masa
Timing=Waktu
Today=Hari ini
Top Gainer=Penguatan tertinggi
Top Gainers=Penguatan tertinggi
Top Loser=Pelemahan tertinggi
Top Losers=Pelemahan tertinggi
Top Value=Nilai tertinggi
Top Volume=Volume tertinggi
Top Frequency=Frekuensi tertinggi
Topic=Topik
Total=Total
Total depth=Total kedalaman
Total Equity=Total ekuitas
Total Equity Return=Imbal hasil total ekuitas
Total Fee=Total biaya
Total IPOs=Total IPO
Total Raised=Total dana dihimpun
Trade Summary=Ringkasan transaksi
Trades=Transaksi
Trading Balance=Saldo perdagangan
Trading Limit=Batas perdagangan
Trading Workflow=Alur perdagangan
Trigger price=Harga pemicu
Try again=Coba lagi
Turn off=Nonaktifkan
Turn on=Aktifkan
Tutorials=Tutorial
Type=Jenis
Unchanged=Tetap
Unsuspended=Suspensi dibuka
UPLOADED SNAPSHOT=SNAPSHOT UNGGAHAN
Use source data=Gunakan data sumber
Validity=Masa berlaku
Valuation=Valuasi
Value=Nilai
Visible columns=Kolom yang ditampilkan
Visual Search=Pencarian visual
Volume bars=Batang volume
Warrant=Waran
Withdrawn=Ditarik
Amended=Diubah
Workspace name=Nama ruang kerja
Workspaces and widgets=Ruang kerja dan widget
Write a post=Tulis kiriman
Year=Tahun
Year to Date=Tahun berjalan
Your canvas is empty=Kanvas masih kosong
Your portfolio is empty=Portofolio masih kosong
Your Watchlist is Empty=Daftar pantau masih kosong
Your workspaces=Ruang kerja Anda
Account activity=Aktivitas akun
Already in watchlist=Sudah ada di daftar pantau
Analysis name=Nama analisis
Available lot=Lot tersedia
Browse templates=Jelajahi templat
Cancel order=Batalkan pesanan
Change the symbol or period.=Ganti kode saham atau periode.
Change your filters or create a sample order from the ticket.=Ubah filter atau buat pesanan demo dari form.
Choose a screening category to get started.=Pilih kategori penyaringan untuk mulai.
Choose a stock to see its market depth and recent trades.=Pilih saham untuk melihat kedalaman pasar dan transaksi terbaru.
Choose a stock to view Technical.=Pilih saham untuk melihat analisis teknikal.
Choose a workspace=Pilih ruang kerja
Choose one or more watchlists=Pilih satu atau beberapa daftar pantau
Choose who can message you=Pilih siapa yang bisa mengirim pesan
Company name=Nama emiten
Continue=Lanjutkan
Date range=Rentang tanggal
Delete watchlist=Hapus daftar pantau
Design preview · browser-local account=Pratinjau desain · akun lokal di browser
Draft changes=Perubahan draf
Edit watchlist=Ubah daftar pantau
Enter price=Masukkan harga
Explore topics=Jelajahi topik
Filter orders=Filter pesanan
Find your next opportunity=Temukan peluang berikutnya
Go back and adjust the pattern or settings.=Kembali dan sesuaikan pola atau pengaturan.
Guide=Panduan
Learn the tools. Explore the documentation. Use your existing demo workspace.=Pelajari alat dan dokumentasi di ruang kerja demo.
Link copied=Tautan disalin
Market Actors=Pelaku pasar
My watchlist=Daftar pantau saya
No items=Belum ada item
No matching reference articles.=Tidak ada artikel referensi yang cocok.
No matching tutorials.=Tidak ada tutorial yang cocok.
No holdings to allocate in this view.=Tidak ada kepemilikan untuk dialokasikan pada tampilan ini.
No trades match this filter=Tidak ada transaksi yang cocok dengan filter
Notification center=Pusat notifikasi
Notifications=Notifikasi
Open in workspace=Buka di ruang kerja
Or create a new watchlist=Atau buat daftar pantau baru
Order filters=Filter pesanan
Preview sample events=Pratinjau acara demo
Remove from watchlist=Hapus dari daftar pantau
Reset filters=Atur ulang filter
Save screening conditions to reopen them here.=Simpan kondisi penyaringan agar bisa dibuka lagi di sini.
Saved in this browser. Cloud synchronization is outside this prototype.=Tersimpan di browser ini.
Search company=Cari emiten
Search news=Cari berita
Search Symbol or Company=Cari kode saham atau emiten
Select a chat on the left or start a new message.=Pilih obrolan di kiri atau mulai pesan baru.
Select an item=Pilih item
Select period=Pilih periode
Set Price Alert=Atur notifikasi harga
Set up your trading workspace=Siapkan ruang kerja perdagangan
Show trades from=Tampilkan transaksi dari
Stored in this browser=Tersimpan di browser ini
This workspace is locked. Unlock it to add widgets.=Ruang kerja ini terkunci. Buka kuncinya untuk menambahkan widget.
Try another stock or status.=Coba saham atau status lain.
Try a different name or trading style.=Coba nama atau gaya trading lain.
Try chart, orderbook or a trading style.=Coba cari grafik, Orderbook, atau gaya trading.
View Stock Details=Lihat detail saham
Watchlist Name=Nama daftar pantau
Workspace options=Opsi ruang kerja
Add a widget to start building your workspace.=Tambahkan widget untuk mulai menyusun ruang kerja.

`.trim().split('\n').map(line => line.split('=')));

  window.MAPSTranslations = labels;

  const excluded = 'script,style,textarea,[contenteditable],.rail,.settings-menu-label>span:not(.settings-menu-home),.wm-tab-name,.workspace-tab-name,.sd-company-label,.wl-name,.wl-g-pick span,.hub-stock-name strong,.mk-discover-name,.holding-identity small';
  const attributes = ['aria-label', 'placeholder', 'title', 'alt'];
  const originalValues = new WeakMap();

  function localize(node) {
    if (node.nodeType !== Node.ELEMENT_NODE && node.nodeType !== Node.TEXT_NODE) return;
    const element = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;
    if (!element || element.closest(excluded)) return;
    if (node.nodeType === Node.TEXT_NODE) {
      const raw = node.nodeValue, key = raw.trim();
      if (!key) return;
      const label = uiText(key);
      if (label === key) return;
      const option = element.closest('option');
      if (option && !option.hasAttribute('value')) option.setAttribute('value', option.value);
      node.nodeValue = raw.replace(key, label);
      return;
    }
    for (const attr of attributes) {
      const label = node.getAttribute(attr);
      if (!label) continue;
      const translated = uiText(label);
      if (translated !== label) {
        if (!originalValues.has(node)) originalValues.set(node, new Map());
        const originals = originalValues.get(node);
        originals.set(attr, label);
        node.setAttribute(attr, translated);
      }
    }
    for (const child of node.childNodes) localize(child);
  }

  function applyLanguage() {
    if (document.documentElement.lang === 'id') {
      for (const root of [app, overlay, document.getElementById('toast')]) if (root) localize(root);
    } else {
      for (const node of overlay.querySelectorAll('[aria-label],[title],[placeholder],[alt]')) {
        for (const [attr, value] of originalValues.get(node) || []) node.setAttribute(attr, value);
        originalValues.delete(node);
      }
    }
  }

  new MutationObserver(changes => {
    if (document.documentElement.lang !== 'id') return;
    for (const change of changes) {
      if (change.type === 'characterData') localize(change.target);
      if (change.type === 'childList') for (const child of change.addedNodes) localize(child);
    }
  }).observe(document.body, {childList:true, characterData:true, subtree:true});
  new MutationObserver(applyLanguage).observe(document.documentElement, {attributes:true, attributeFilter:['lang']});
  applyLanguage();
})();
