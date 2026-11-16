# Spesifikasi Portfolio Desktop — Pengamatan Stockbit

Tanggal pengamatan: 25 September 2026. Sumber: interaksi langsung melalui Computer pada aplikasi Stockbit desktop. Cakupan: studi antarmuka untuk dasar replikasi desktop. Angka saldo dan transaksi pribadi tidak disalin ke dokumen ini.

## 1. Struktur layar

- Tema gelap, aksen hijau; angka positif hijau dan negatif merah.
- Sidebar navigasi tetap di kiri, bar tab aplikasi dan pencarian di atas, ticker pasar di bawah.
- Halaman Portfolio memiliki tab Stocks, Bonds, All Portfolio, dan Performance. Tiga tab aset menampilkan persentase alokasi.
- Stocks: ringkasan horizontal di atas, tabel kepemilikan sekitar 60% lebar konten di kiri, panel Order/History sekitar 40% di kanan.
- Pengamatan visual dilakukan pada layar sekitar 1400 × 768. Perilaku resize belum diuji.

## 2. Stocks dan ringkasan

Ringkasan: Trading Balance, Invested, Open, P&L (nominal dan persen), Total Equity. Tombol Deposit dan Withdraw di kanan.

Tabel kepemilikan: Symbol, Current Price (dan perubahan persen), Avg Price, Bal Lot, Market Value, Invested, P&L, %. Simbol mempunyai logo dan dapat mempunyai badge status seperti suspend. Lot pecahan terlihat pada salah satu kepemilikan; implementasi tidak boleh membatasi lot hanya ke bilangan bulat.

Setiap baris memiliki menu tiga titik. Menu yang benar-benar terbaca: BUY, SELL, Stop Loss, Take Profit, Trailing Stop, Limit If Touched, Add to Watchlist, Set Price Alert, View Stock Details, Portofolio Detail, Orderbook, Running Trade, Order Queue, Trade Flow, Broker Flow, Broker Summary, Broker Distribution, Foreign Flow. Keberadaan menu terverifikasi; seluruh tujuan menu belum dieksplorasi.

## 3. Portfolio Detail

Alur terverifikasi: menu tiga titik pada kepemilikan → Portofolio Detail → dialog di tengah layar dengan backdrop gelap.

Header: logo, simbol, nama perusahaan, badge, harga, perubahan harga. Isi: Balance Lot, Available Lot, Average Price, Current Price, Invested, Market Value, Potential P&L, Percentage, Portfolio Allocation.

Kontrol: Stop Loss / Take Profit, Riwayat Transaksi (See All), Buy, Sell, dan tutup. Tombol perdagangan tidak dijalankan.

See All membuka dialog riwayat saham yang lebih tinggi, dengan navigasi kembali dan tutup. Tab Order List dan Transaction History; yang teramati berisi data adalah Transaction History. Kolom: Action, Amount, Price, Date. Filter periode: All Time, Last 1 Month, Last 3 Months, Last 1 Year.

## 4. Order

Tab Order memiliki pilihan Order/Exercise, refresh, Search Symbol, dan Filter. Akun saat pengamatan tidak memiliki order; terlihat ilustrasi empty state, judul “Your Order Is Empty”, dan teks “You don't have any history.” Struktur baris order terisi belum terverifikasi.

Filter terbaca langsung dari antarmuka:

| Kelompok | Pilihan |
|---|---|
| Action | Buy, Sell |
| Status | Open, Waiting, Active, Pending, Ready, Partial, Amended, Withdrawn, Match, Rejected |
| Order Type | Limit Order, Limit If Touched, Market Order, Stop Loss, Take Profit |
| Account Type | Regular, Day Trade |
| Expiry | GTC, DAY, FAK |

Setiap pilihan berupa checkbox. Ada Reset dan Apply; Reset nonaktif saat tidak ada pilihan. Efek penerapan filter belum diuji.

## 5. History

Pilihan All dan Realized, pencarian simbol, serta filter periode.

All: tabel Action, Net Amount, Qty, Price, Date; dikelompokkan menurut bulan. Selain Buy/Sell, terdapat entri biaya seperti Bea Meterai dan Data Fee. Field yang tidak relevan ditampilkan sebagai tanda pisah.

Realized: ringkasan Total Realized Gain, tautan View Performance, tabel Action, Realized P&L, Date, serta subtotal per bulan. Untung/rugi ditampilkan sebagai nominal dan persentase.

Filter Realized: Stock Realized Gain, Stock Dividend, Bond Realized Gain, Bond Coupon, dengan Reset dan Apply. Keempat checkbox terlihat terpilih pada saat pemeriksaan.

## 6. Performance

Halaman bergulir vertikal. Bagian atas terdiri dari tiga kolom:

1. Total Equity: angka ringkasan dan grafik area; Cumulative Portfolio Return: perbandingan Portfolio dengan IHSG. Kedua grafik mempunyai pilihan 1W, 1M, 3M, YTD, 1Y, All.
2. Total Equity Return: Daily/Monthly, filter periode (terlihat Last 1 Month), tabel Date, Equity, P&L.
3. Portfolio Allocation: Stocks/Sub-Sector, donut chart dengan total nilai dan jumlah saham, daftar aset dengan nominal, persentase, dan bar alokasi.

Bagian Trade Summary:

- Filter periode, terlihat Month to Date.
- Gauge jumlah trades dengan wins/losses, Win Rate, Profit Factor.
- Total Transaction Value dan Total Orders.
- Profit: Max Profit, Max Profit %, Avg. Profit.
- Loss: Max Loss, Max Loss %, Avg. Loss.
- Tabel peringkat dengan dropdown berlabel Top Gainer (Rp), kolom Code, Trades, P&L.
- Grafik Total Realized Loss pada kondisi yang diamati, dengan ringkasan Total Stocks Realized Loss, Realized Gain, Realized Loss, Total Dividend Received.

Pilihan periode, tooltip, dan perubahan mode grafik belum diuji satu per satu. Rumus return, biaya, dan alokasi tidak dapat disimpulkan pasti dari tampilan; perlu validasi terpisah.

## 7. Rekomendasi lingkup implementasi pertama

Ini usulan implementasi, bukan klaim tentang kode internal Stockbit:

1. Aplikasi desktop dengan shell navigasi, halaman Stocks, ringkasan, dan tabel kepemilikan menggunakan data simulasi.
2. Dialog Portfolio Detail, riwayat per saham, History All/Realized, serta pencarian dan filter lokal.
3. Panel Order dengan data simulasi untuk kondisi kosong dan berbagai status.
4. Dashboard Performance beserta grafik dan periode.

Model data minimum: ringkasan akun, posisi saham (balanceLot dan availableLot terpisah), transaksi, order, entri realized/dividen/biaya, snapshot equity harian, seri benchmark, metadata saham/subsektor. Gunakan nominal biaya dan harga rata-rata berpresisi memadai, serta tanggal transaksi eksplisit.

## 8. Cakupan yang masih terbuka

Bonds dan All Portfolio; Exercise; order terisi beserta detail/amend/withdraw; pencarian, sorting, tooltip, resize; rincian semua filter Performance; bentuk formulir Deposit/Withdraw dan order; keadaan loading/error/offline. Tidak ada order, deposit, withdrawal, atau perubahan posisi investasi yang dilakukan selama pengamatan.

Dokumen ini merupakan baseline hasil observasi, belum spesifikasi lengkap seluruh fitur Portfolio dan belum merupakan aplikasi hasil replikasi.
