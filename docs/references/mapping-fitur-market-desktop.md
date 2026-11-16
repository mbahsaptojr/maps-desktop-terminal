# Mapping Fitur Markets — Stockbit Desktop

Tanggal observasi: 29 September 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi dashboard Markets, Running Trade, IHSG, daftar saham, kalender pasar, pasar global, market overview, aktivitas broker, dan filter yang dapat dibuka tanpa mengubah data akun.

Dokumen ini disusun sebagai dasar perencanaan replikasi. Nilai harga, volume, broker, serta nama saham yang terlihat hanya digunakan untuk memahami bentuk data dan tidak disalin sebagai rekomendasi investasi. Tidak ada order, alert, watchlist, atau pengaturan akun yang dibuat.

**Status bukti:**

- **Diamati:** layar, isi, atau hasil perpindahan tab sudah terlihat langsung.
- **Kontrol terlihat:** tombol atau opsi tersedia, tetapi hasil akhirnya belum diuji.
- **Belum diperiksa:** belum ada bukti detail yang cukup.
- **Rekomendasi:** usulan untuk replika, bukan klaim tentang implementasi internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| M01 | Dashboard Markets | Grid delapan panel, update bersamaan | Membaca kondisi pasar dari beberapa sudut dalam satu layar |
| M02 | Running Trade | Sumber saham, stream transaksi, pause, filter | Memantau transaksi pasar dan mempersempit arus yang relevan |
| M03 | IHSG | Grafik intraday, tanggal, statistik indeks, segmentasi pasar | Membaca arah indeks dan aktivitas pasar agregat |
| M04 | Discovery saham | Trending, Movers, Papan Khusus | Menemukan saham aktif, peringkat pasar, dan kondisi khusus |
| M05 | Movers | Top Gainer, Top Loser, nilai, volume, frekuensi, IEP/IEV, net foreign | Membandingkan saham berdasarkan metrik pergerakan |
| M06 | Papan Khusus | Day Trade, Trading Limit, UMA, Suspend, FCA, notasi | Memantau saham dengan klasifikasi atau kondisi perdagangan khusus |
| M07 | Calendar | Today, Economic, Dividend, Stock Split, Reverse Split | Menelusuri peristiwa pasar dan corporate action berdasarkan tanggal |
| M08 | Global | Index, Commodities, Currencies | Membaca indikator pasar luar negeri dan aset global |
| M09 | Market Overview | Sectors, Index | Membandingkan performa kelompok sektor dan indeks lokal |
| M10 | Aktivitas pelaku | Top Broker, Top Stock, Insider Activity | Menilai aktivitas broker, aliran per saham, dan transaksi insider |

Dashboard tidak memakai satu alur linear. Delapan panel tetap terlihat bersamaan dan setiap panel mempunyai tab atau filter sendiri. Karena itu, sebuah replika perlu mengelola state masing-masing panel tanpa memaksa seluruh dashboard memakai filter yang sama.

## M01 — Dashboard Markets

Markets dibuka dari sidebar kiri. Pada ukuran jendela sekitar 1208 × 768, halaman menampilkan grid empat kolom dan dua baris:

1. Running Trade di kiri atas.
2. IHSG di tengah atas.
3. Trending/Movers/Papan Khusus di kanan atas.
4. Calendar di kiri bawah.
5. Global di tengah bawah bagian kiri.
6. Market Overview di tengah bawah bagian kanan.
7. Top Broker/Top Stock/Insider Activity di kanan bawah.

Panel-panel tersebut memperbarui kontennya tanpa pengguna berpindah halaman. Ticker pasar global aplikasi tetap tersedia di bagian paling bawah, sedangkan tombol BUY dan SELL global tetap berada di toolbar atas.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| Grid multi-panel | Menggabungkan transaksi, indeks, discovery, agenda, global, sektor, dan broker. | Diamati |
| State per panel | Pengguna dapat mengganti Calendar ke Dividend sambil panel Global tetap pada Commodities dan panel kanan tetap Trending. | Diamati |
| Data bergerak | Baris Running Trade dan nilai pasar berubah selama observasi. | Diamati secara visual; frekuensi sumber update belum diketahui |
| Aksi trading global | BUY/SELL tersedia dari toolbar. | Kontrol terlihat; tidak digunakan |

**Implikasi replikasi:** gunakan container panel independen dengan data source, filter, loading, dan error state masing-masing. Hindari satu refresh besar yang menghambat seluruh dashboard bila satu sumber gagal.

## M02 — Running Trade

Panel kiri atas menampilkan arus transaksi dalam tabel dengan kolom **Time, Code, Price, Action, Lot,** dan **Val**. Baris Buy menggunakan warna hijau dan Sell merah. Panel mempunyai pemilih sumber saham, Pause, dan Filter.

### M02.01 — Pemilih sumber saham

Klik **All Stocks** membuka popover berisi:

- Search Stocks.
- All Stocks sebagai pilihan aktif saat observasi.
- Kelompok **From My Watchlist**.
- Daftar watchlist pengguna beserta jumlah saham, termasuk Portfolio.
- Radio selection dan tombol Apply.

**Kemampuan:** pengguna dapat memantau transaksi seluruh pasar atau membatasi stream ke kumpulan saham tertentu. **Bukti:** popover, pencarian, daftar sumber, jumlah saham, dan Apply terlihat. **Batas:** Apply tidak dijalankan; cara menangani simbol yang berada di beberapa watchlist dan sinkronisasi perubahan watchlist belum diuji.

### M02.02 — Pause

Tombol Pause tersedia di header panel. Ini mengindikasikan kemampuan menghentikan pembaruan visual agar pengguna dapat membaca baris tanpa stream terus bergeser.

**Status:** kontrol terlihat, tetapi pause/resume tidak dijalankan. Belum diketahui apakah transaksi tetap ditampung di belakang layar, dilewati, atau dimuat kembali setelah resume.

### M02.03 — Filter Running Trade

Filter yang berhasil dibuka memuat dimensi berikut:

| Dimensi | Pilihan atau input yang terlihat |
|---|---|
| Action Type | All, Buy, Sell |
| Market Type | All Market, Regular, Tunai, Nego |
| Price Range | From dan To dalam rupiah |
| Price Change | From dan To dalam persen |
| Minimum Lot | Display Lot dan Highlight Big Lot |
| Preset lot | 100, 200, 500, 1,000, 5,000 |
| Minimum Value | Display Value dan Highlight Big Value |
| Preset value | 100M, 250M, 500M, 1.0B, 5.0B |
| Aksi filter | Reset dan Apply |

Display threshold dan highlight threshold ditampilkan sebagai pengaturan terpisah. Ini memungkinkan pengguna menyembunyikan transaksi kecil sekaligus memberi penekanan visual pada transaksi yang sangat besar.

**Bukti:** seluruh label, input, preset, Reset, dan Apply diamati. Reset dan Apply nonaktif saat belum ada perubahan. **Batas:** hasil kombinasi filter, inklusivitas batas angka, format desimal, serta persistensi preferensi belum diuji.

**Implikasi replikasi:** simpan filter action, market, range, minimum display, dan highlight sebagai atribut terpisah. Jangan memakai satu ambang untuk filtering dan highlighting.

## M03 — IHSG dan ringkasan pasar

Panel IHSG menampilkan nilai indeks, perubahan nominal dan persentase, grafik area intraday, tanggal, serta navigasi tanggal. Sumbu waktu terlihat dari pembukaan hingga sesi berjalan.

### M03.01 — Statistik indeks

Di bawah grafik terdapat metrik:

- Open.
- High.
- Low.
- Market Cap.
- PER.
- PBV.

**Kemampuan:** pengguna membaca arah indeks sekaligus konteks valuasi dan kapitalisasi. **Batas:** definisi PER/PBV agregat, sumber harga, penanganan hari libur, dan refresh interval belum diverifikasi.

### M03.02 — Segmentasi pasar

Empat kartu segmentasi berada di bawah statistik indeks:

| Segmen | Data yang ditampilkan |
|---|---|
| All Market | Lot, Value, Freq |
| Regular | Lot, Value, Freq |
| Negotiated | Lot, Value, Freq |
| Cash | Lot, Value, Freq |

**Kemampuan:** pengguna membandingkan aktivitas seluruh pasar dengan pasar reguler, negosiasi, dan tunai. **Bukti:** empat kartu dan tiga metrik diamati. **Batas:** hubungan All Market dengan penjumlahan segmen, satuan ringkas, dan waktu cut-off belum diperiksa.

## M04 — Discovery saham

Panel kanan atas mempunyai tiga konteks utama: **Trending, Movers,** dan **Papan Khusus**. Perpindahan tab mengubah struktur isi panel tanpa memengaruhi panel lain.

### M04.01 — Trending

Trending menampilkan tabel dengan kolom **Symbol, Price, Value, Lot,** dan **Freq**. Baris mencakup logo/simbol, harga serta perubahan persen, kemudian aktivitas nilai, lot, dan frekuensi.

**Kemampuan:** pengguna menemukan saham dengan perhatian atau aktivitas tinggi dan langsung membandingkan likuiditasnya. **Bukti:** tab dan tabel diamati. **Batas:** algoritma trending, periode pengukuran, bobot value/lot/frequency, dan refresh belum diketahui.

### M04.02 — Movers

Movers menyediakan tab horizontal:

- Top Gainer.
- Top Loser.
- Top Value.
- Top Volume.
- Top Frequency.
- IEP/IEV.
- Net Foreign.

Top Gainer dan Top Loser menampilkan kolom Symbol, Price, Value, Volume, dan Freq. Top Loser berhasil dipilih dan menghasilkan daftar saham dengan penurunan terbesar pada tampilan saat itu.

**Kemampuan:** pengguna mengubah kriteria ranking sesuai tujuan, seperti momentum harga atau likuiditas. **Bukti:** seluruh label tab terlihat; Top Gainer dan Top Loser terlihat sebagai tabel. **Batas:** isi tab lain, aturan tie-break, jumlah maksimum baris, universe saham, dan periode ranking belum diperiksa.

## M05 — Papan Khusus dan kondisi perdagangan

Papan Khusus menampilkan kategori horizontal:

- Day Trade.
- Trading Limit.
- UMA.
- Suspended.
- Unsuspended.
- FCA.
- FCA Out.
- Notasi Khusus.

Day Trade menampilkan daftar saham dengan logo, simbol, nama perusahaan, badge tertentu, harga, dan perubahan. UMA berhasil dipilih dan menampilkan daftar saham dengan badge UMA.

**Kemampuan:** pengguna memantau saham berdasarkan status atau mekanisme perdagangan khusus. **Bukti:** semua kategori terlihat; Day Trade dan UMA dibuka. **Batas:** definisi resmi kategori, waktu masuk/keluar daftar, histori perubahan status, sorting, dan interaksi klik saham belum diuji.

**Implikasi replikasi:** status pasar harus dimodelkan sebagai metadata berwaktu. Jangan mengubah warna atau badge menjadi rekomendasi beli/jual. Berikan penjelasan resmi bila produk replika menggunakan istilah regulasi.

## M06 — Calendar

Panel Calendar menyediakan tab:

- Today.
- Economic.
- Dividend.
- Stock Split.
- Reverse Split.

Ikon kalender tanggal dan menu tambahan terlihat pada header panel.

### M06.01 — Today

Today mengelompokkan agenda harian, seperti Dividend dan Warrant. Setiap kelompok menampilkan simbol, nilai atau harga, serta label tahap peristiwa seperti Cum Date, Ex Date, atau Trading End.

**Kemampuan:** pengguna memperoleh ringkasan agenda yang relevan pada tanggal aktif. **Batas:** aturan prioritas, zona waktu, dan cakupan tipe event belum diverifikasi.

### M06.02 — Economic

Economic menampilkan tabel dengan kolom **Date, Time, Event,** dan **Actual**. Contoh tipe event yang terlihat mencakup indikator ekonomi dan keputusan suku bunga dari beberapa negara.

**Kemampuan:** pengguna menghubungkan jadwal makroekonomi dengan aktivitas pasar. **Bukti:** perpindahan tab dan tabel diamati. **Batas:** forecast, previous, tingkat kepentingan, negara, revisi data, dan detail event belum terlihat jelas pada viewport yang diperiksa.

### M06.03 — Dividend

Dividend menampilkan tabel dengan kolom yang terlihat mencakup **Symbol, Dividend, Last Price, Cum Date, Ex Date,** dan kolom tanggal lanjutan di sisi kanan panel.

**Kemampuan:** pengguna membandingkan nominal dividen dengan harga terakhir dan jadwal corporate action. **Bukti:** tab dan beberapa baris diamati. **Batas:** nama lengkap kolom paling kanan terpotong oleh lebar panel; dividend yield, payment date, filtering, dan detail saham belum diuji.

Stock Split dan Reverse Split terlihat sebagai tab, tetapi hasilnya belum dibuka dalam studi ini.

## M07 — Global

Panel Global mempunyai tab **Index, Commodities,** dan **Currencies**. Setiap baris menampilkan ikon, nama instrumen, nilai terkini, serta perubahan nominal/persentase berwarna.

### M07.01 — Index

Index menampilkan indeks global seperti pasar Amerika, Asia, dan Eropa. Pengguna dapat membaca arah beberapa kawasan tanpa meninggalkan dashboard Markets.

### M07.02 — Commodities

Commodities berhasil dibuka. Daftar yang terlihat mencakup minyak, CPO, batu bara, emas, perak, nikel, dan komoditas lain. Setiap item menampilkan harga dan perubahan.

### M07.03 — Currencies

Currencies tersedia sebagai tab, tetapi isi belum dibuka dalam studi ini.

**Batas umum:** simbol acuan, bursa sumber, mata uang quote, delay data, jam perdagangan, dan unit kontrak belum terverifikasi. Replika perlu menampilkan unit dan sumber data secara eksplisit agar nilai lintas aset tidak disalahartikan.

## M08 — Market Overview

Market Overview mempunyai mode **Sectors** dan **Index**.

### M08.01 — Sectors

Sectors mengelompokkan saham menurut sektor. Setiap header sektor menampilkan perubahan agregat, lalu beberapa saham beserta perubahan masing-masing di bawahnya. Contoh kelompok yang terlihat meliputi energi, keuangan, basic industry, properti, dan teknologi pada waktu berbeda selama observasi.

**Kemampuan:** pengguna membandingkan kinerja sektor dan melihat saham yang berkontribusi dalam panel yang sama. **Batas:** metode agregasi sektor, jumlah saham yang ditampilkan, sorting anggota, dan ekspansi/collapse belum diuji.

### M08.02 — Index

Index berhasil dipilih dan menampilkan daftar indeks lokal, masing-masing dengan nilai dan perubahan nominal/persentase. Daftar mencakup beberapa indeks utama dan tematik.

**Kemampuan:** pengguna membandingkan benchmark lokal tanpa mengubah panel IHSG utama. **Bukti:** perpindahan mode dan hasil daftar diamati. **Batas:** komposisi indeks, refresh, detail klik, dan histori tidak diuji.

## M09 — Top Broker

Top Broker menjadi tab awal panel kanan bawah. Header mempunyai pemilih tanggal dan filter pasar, yang pada observasi menampilkan All Market. Tabel memuat ranking, kode broker, nama perusahaan sekuritas, serta kolom nilai transaksi.

Kolom yang terlihat mencakup **Code, Sekuritas, T.Val, N.Val,** dan **B.Val**. Nilai yang tidak tersedia ditampilkan sebagai tanda pisah.

**Kemampuan:** pengguna melihat broker dengan aktivitas terbesar pada tanggal dan konteks pasar tertentu. **Bukti:** tabel, tanggal, dan filter terlihat. **Batas:** arti pasti T.Val/N.Val/B.Val, pilihan filter pasar, sorting, detail broker, serta navigasi tanggal belum diuji.

## M10 — Top Stock

Top Stock berhasil dibuka. Header panel mempunyai:

- Pemilih tanggal.
- Filter investor yang terlihat sebagai All Investor.
- Filter market yang terlihat sebagai Regular.
- Filter metrik yang terlihat sebagai Net.

Isi panel membagi sisi **Buy** dan **Sell**. Kolom yang terlihat meliputi simbol serta metrik seperti **N.Val, N.Lot, N.Freq,** dan **Avg**. Daftar beli dan jual disajikan berdampingan.

**Kemampuan:** pengguna menilai saham dengan aliran beli dan jual dominan berdasarkan investor, pasar, dan metrik yang dipilih. **Bukti:** tab, filter, dan tabel diamati. **Batas:** opsi lengkap dropdown, definisi Net, tanda positif/negatif, relasi antara buy dan sell, serta detail baris belum diuji.

## M11 — Insider Activity

Insider Activity berhasil dibuka. Header menyediakan filter:

- All Stocks.
- All.
- IDX.
- KSEI.
- All Action.
- Rentang tanggal.

Tabel menampilkan kolom seperti **Date, Code, Name, Changes,** dan nilai kepemilikan sebelumnya pada sisi kanan. Nama pelaku atau institusi ditampilkan bersama simbol saham. Perubahan menggunakan warna dan dapat menyertakan persentase serta kuantitas.

**Kemampuan:** pengguna menelusuri perubahan kepemilikan pihak internal atau pemegang saham menurut sumber dan aksi. **Bukti:** filter, rentang tanggal, dan beberapa baris diamati. **Batas:** definisi aksi, perbedaan sumber IDX/KSEI, detail transaksi, nilai setelah perubahan, pagination, dan tautan profil belum diuji.

**Implikasi replikasi:** simpan sumber laporan, tanggal efektif, jenis aksi, kuantitas, persentase, previous holding, dan current holding sebagai field terpisah. Jangan menyimpulkan motif transaksi dari data perubahan kepemilikan.

## Narasi alur penggunaan

### Memantau pasar saat sesi berjalan

Pengguna membuka Markets dan langsung melihat Running Trade serta grafik IHSG. Running Trade memberi detail transaksi individual, sedangkan IHSG dan empat segmen pasar memberikan konteks agregat. Jika stream terlalu ramai, pengguna dapat memilih watchlist tertentu atau membuka filter untuk membatasi action, market type, harga, perubahan, lot, dan nilai.

### Menemukan saham yang perlu diperiksa

Pengguna membaca Trending untuk melihat saham yang aktif, lalu berpindah ke Movers untuk membandingkan Top Gainer atau Top Loser. Jika membutuhkan konteks risiko atau mekanisme perdagangan, pengguna membuka Papan Khusus dan memilih kategori seperti UMA.

### Menghubungkan pasar dengan agenda

Pengguna membaca Calendar → Today untuk agenda harian, lalu membuka Economic untuk peristiwa makro atau Dividend untuk jadwal pembagian dividen. Panel Global dan Market Overview tetap terlihat sehingga agenda dapat dibaca bersama arah komoditas, indeks, dan sektor.

### Mengamati pelaku pasar

Pengguna membuka Top Broker untuk ranking sekuritas, Top Stock untuk aliran beli/jual per saham, lalu Insider Activity untuk perubahan kepemilikan yang dilaporkan. Ketiga sudut pandang berada dalam panel yang sama, tetapi memakai struktur data dan filter yang berbeda.

## Rekomendasi model data untuk replika

Bagian ini adalah usulan desain, bukan informasi kode internal Stockbit:

- Pisahkan state dan lifecycle data untuk setiap panel dashboard.
- Running Trade memerlukan event transaksi dengan waktu, simbol, harga, sisi, lot, nilai, dan jenis pasar.
- Simpan ambang display dan highlight sebagai konfigurasi berbeda.
- IHSG memerlukan seri intraday, snapshot statistik, dan agregasi per market segment.
- Discovery list memerlukan `rankingType`, universe, periode, dan waktu kalkulasi.
- Status Papan Khusus perlu mempunyai effective date dan source.
- Calendar memerlukan tipe event dengan schema berbeda untuk economic, dividend, split, dan warrant.
- Instrumen global perlu menyertakan unit, quote currency, source, dan delay status.
- Data broker, top stock, dan insider tidak boleh dipaksa ke satu schema generik; hanya filter tanggal dan simbol yang dapat dibagi.
- Gunakan warna sebagai penguat arah, bukan satu-satunya pembeda; tetap tampilkan tanda dan angka untuk aksesibilitas.

## Pemeriksaan yang masih terbuka

1. Pause/resume Running Trade dan perilaku data yang datang saat pause.
2. Penerapan kombinasi filter dan persistensinya.
3. Navigasi tanggal IHSG dan data hari historis.
4. Isi Movers: Top Value, Top Volume, Top Frequency, IEP/IEV, dan Net Foreign.
5. Papan Khusus selain Day Trade dan UMA, termasuk detail notasi.
6. Calendar Stock Split dan Reverse Split, pemilih tanggal, serta menu tambahan.
7. Global Currencies, unit instrumen, dan status delay.
8. Detail/click-through sektor, indeks, broker, saham, dan insider.
9. Opsi lengkap filter Top Broker dan Top Stock.
10. Loading, empty state, error, offline, resize dashboard, keyboard navigation, dan refresh data.

Dokumen ini memetakan layar dan kemampuan yang benar-benar terlihat pada observasi awal Markets. Fitur yang baru terlihat sebagai kontrol tetap ditandai dan tidak diklaim telah berfungsi identik dalam replika.
