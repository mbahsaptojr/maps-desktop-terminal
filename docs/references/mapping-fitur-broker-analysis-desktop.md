# Mapping Fitur Broker Analysis — Stockbit Desktop

Tanggal observasi: 1 Oktober 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi Broker Activity, Stock Activity, pencarian broker, filter investor dan pasar, grafik aktivitas, Top Buy/Top Sell, Broker Flow, Broker Summary, Broker Distribution, Broker Daily Activity, komposisi pemegang saham, jumlah pemegang saham, dan Stock Insider.

Dokumen ini disusun untuk perencanaan replikasi. Kode broker, simbol saham, nama pemegang saham, dan angka pasar yang terlihat hanya digunakan untuk memahami struktur produk. Tidak ada order, perubahan Watchlist, price alert, atau transaksi yang dilakukan.

**Status bukti:**

- **Diamati:** layar, data, atau hasil perpindahan sudah terlihat langsung.
- **Kontrol terlihat:** kontrol tersedia, tetapi efek akhirnya tidak dijalankan.
- **Belum diperiksa:** bukti antarmuka belum cukup.
- **Rekomendasi:** usulan untuk replika, bukan klaim mengenai implementasi internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| BA01 | Workspace Broker Analysis | Broker Activity dan Stock Activity | Menganalisis dari sudut broker atau dari sudut saham |
| BA02 | Pemilih broker | Search, All, Local, BUMN, Foreign | Memilih satu broker dan mempersempit daftar berdasarkan klasifikasi |
| BA03 | Periode analisis | Kalender, navigasi tanggal, preset periode | Membaca aktivitas pada hari atau rentang waktu tertentu |
| BA04 | Filter transaksi | Value/Volume, investor, market | Mengubah basis perhitungan dan cakupan transaksi |
| BA05 | Broker Activity Chart | Grafik multi-saham, periode, legend interaktif | Melihat akumulasi/distribusi broker pada beberapa saham |
| BA06 | Top Buy dan Top Sell | Value, lot, frequency, average, mini-chart | Membandingkan saham yang paling banyak dibeli dan dijual broker |
| BA07 | Menu saham | Detail, flow, order data, portfolio, alert | Berpindah dari hasil broker ke analisis saham terkait |
| BA08 | Broker Flow | Harga dan aliran broker dalam satu grafik | Melihat perubahan harga bersama arus broker terpilih |
| BA09 | Broker Summary | Broker Action gauge, buy/sell ranking, Net | Menilai kecenderungan distribusi atau akumulasi pada suatu saham |
| BA10 | Broker Distribution | Diagram aliran buyer–seller | Melihat hubungan nilai transaksi antarbroker dan tipe investor |
| BA11 | Broker Daily Activity | Kalender, daily/weekly/monthly, tabel return | Memeriksa konsistensi aktivitas broker dari waktu ke waktu |
| BA12 | Shareholders Composition | Pemegang saham, jumlah, persentase, bulan | Melihat konsentrasi kepemilikan pada periode laporan |
| BA13 | Holding Composition | All/Local/Foreign dan grafik historis | Membandingkan perubahan kepemilikan lokal dan asing |
| BA14 | Number of Shareholders | Jumlah pemegang saham dan perubahan | Memantau pertumbuhan atau penurunan basis investor |
| BA15 | Stock Insider | IDX/KSEI, action, periode, kepemilikan | Menelusuri perubahan kepemilikan insider dan sumber laporan |

## BA01 — Model navigasi Broker Analysis

Broker Analysis dibuka dari sidebar kiri dan memiliki dua tab utama:

1. **Broker Activity** — broker menjadi entitas utama. Pengguna memilih broker, kemudian melihat saham yang paling banyak dibeli atau dijual broker tersebut.
2. **Stock Activity** — saham menjadi entitas utama. Pengguna memilih saham, kemudian melihat broker yang membeli, menjual, mengakumulasi, atau mendistribusikannya.

Kedua tab berbagi konsep filter tanggal, investor, jenis pasar, dan Value/Volume, tetapi struktur visualnya berbeda. Broker Activity berpusat pada satu grafik dan dua ranking saham. Stock Activity berbentuk dashboard beberapa panel.

**Implikasi replikasi:** gunakan satu model filter umum, tetapi pertahankan state terpisah untuk setiap tab. Pergantian tab tidak seharusnya menghapus broker atau saham terakhir, periode, pilihan legend, dan posisi scroll.

## BA02 — Pemilih broker

Bagian atas Broker Activity memuat chip broker aktif dan field **Search Broker**. Klik field membuka popover **Select Broker**.

Filter klasifikasi broker yang terlihat:

- All.
- Local.
- BUMN.
- Foreign.

Daftar menampilkan kode broker dan nama perusahaan sekuritas. Setiap baris memiliki radio selection; satu broker terlihat aktif selama observasi.

| Kemampuan | Perilaku | Bukti |
|---|---|---|
| Search broker | Mencari broker berdasarkan kode atau nama. | Field terlihat; query tidak dimasukkan |
| Classification | Membatasi daftar ke Local, BUMN, atau Foreign. | Kontrol diamati |
| Single selection | Memilih broker sebagai konteks seluruh Broker Activity. | Radio dan broker aktif diamati |
| Active chip | Menampilkan kode broker terpilih dan menyediakan kontrol hapus. | Diamati |

**Batas:** definisi klasifikasi, multi-broker pada header utama, recent broker, sorting daftar, dan kondisi tanpa broker belum diperiksa.

## BA03 — Pemilih tanggal dan preset periode

Header grafik menampilkan tanggal aktif, panah sebelumnya/berikutnya, dan ikon kalender. Pemilih tanggal memperlihatkan dua bulan berdampingan serta navigasi bulan dan tahun.

Preset yang terlihat:

- Latest.
- Prev Day.
- Last 7D.
- This Month.
- Prev Month.
- Last 1M.
- Last 3M.
- Last 6M.
- Year to Date.
- Last 1Y.

Grafik juga menyediakan tombol cepat 1D, 1W, 1M, 3M, YTD, dan 1Y.

**Kemampuan:** pengguna dapat berpindah cepat antara analisis intraday, beberapa hari, bulan, dan horizon tahunan. **Batas:** hubungan preset kalender dengan tombol di bawah grafik, hari bursa versus hari kalender, timezone, dan tanggal tanpa perdagangan belum diverifikasi.

**Implikasi replikasi:** simpan rentang sebagai tanggal bursa yang telah dinormalisasi. Tampilkan start/end eksplisit setelah preset dipilih agar arti Last 1M dan Last 7D tidak ambigu.

## BA04 — Filter metrik, investor, dan pasar

Tiga dropdown berada di kanan header grafik.

| Dimensi | Opsi yang terlihat |
|---|---|
| Basis data | Volume, Value |
| Investor | All Investor, Foreign, Domestic |
| Market | All Market, Regular, Tunai, Nego |

Value terpilih saat observasi Broker Activity, All Investor mencakup seluruh tipe investor, dan Regular membatasi transaksi ke pasar reguler.

Filter serupa muncul kembali pada Broker Flow, Broker Summary, Broker Distribution, dan Broker Daily Activity. Masing-masing panel dapat memiliki kontrolnya sendiri.

**Implikasi replikasi:** jangan menyatukan Value dan Volume sebagai format tampilan. Keduanya mengubah ukuran yang dihitung. Investor dan market juga harus menjadi dimensi query, bukan filter visual setelah agregasi.

## BA05 — Broker Activity Chart

Broker Activity Chart berupa grafik garis multi-seri. Sumbu horizontal menggunakan waktu intraday pada periode 1D; sumbu vertikal menampilkan nilai positif dan negatif. Warna berbeda mewakili simbol saham yang dipilih.

Di bawah grafik terdapat chip simbol dengan warna, tombol hapus per simbol, dan tombol plus untuk menambah seri. Daftar yang terlihat berisi kombinasi saham Top Buy dan Top Sell broker aktif.

**Kemampuan yang diamati:**

- membandingkan beberapa saham dalam satu grafik;
- melihat arah akumulasi positif atau distribusi negatif;
- mengubah Value/Volume;
- memfilter investor dan pasar;
- mengubah periode;
- menambah atau menghapus simbol dari grafik.

**Batas:** batas maksimum seri, tooltip, formula nilai kumulatif, reset, normalisasi antar-saham, export gambar, dan perilaku ketika simbol tidak diperdagangkan belum diperiksa.

**Implikasi replikasi:** tiap titik memerlukan timestamp, symbol, side-adjusted value/volume, investor scope, dan market. Warna harus konsisten antara legend, grafik, dan tabel.

## BA06 — Top Buy dan Top Sell

Di bawah grafik terdapat dua tabel sejajar.

### Top Buy

Kolom yang terlihat:

- Symbol.
- Last 7D berupa mini-chart.
- B.Val.
- B.Lot.
- B.Freq.
- B.Avg.

### Top Sell

Kolom yang terlihat:

- Symbol.
- Last 7D berupa mini-chart.
- S.Val.
- S.Lot.
- S.Freq.
- S.Avg.

Warna hijau membedakan sisi buy dan merah sisi sell. Ikon berbentuk mata/lingkaran pada setiap baris menunjukkan apakah seri saham sedang ditampilkan pada grafik. Tombol elipsis membuka menu konteks saham.

**Kemampuan:** pengguna dapat membandingkan nilai, jumlah lot, frekuensi, dan harga rata-rata, lalu memasukkan atau mengeluarkan saham dari grafik untuk analisis visual.

**Batas:** jumlah maksimum baris, sorting, formula Last 7D, definisi average, serta apakah ranking berdasarkan net atau gross belum diperiksa. Toggle **Net** terlihat pada bagian Broker Activity, tetapi efeknya belum dijalankan.

## BA07 — Menu konteks saham

Klik elipsis pada baris membuka menu luas yang menghubungkan Broker Analysis dengan fitur lain. Opsi yang terlihat:

- Buy.
- View Stock Activity.
- Chart.
- Keystats.
- Analysis.
- Financials.
- Comparison.
- Seasonality.
- Corporate Action.
- Insider.
- Profile.
- Stream.
- Notes.
- Running Trade.
- Order Queue.
- Trade Flow.
- Broker Flow.
- Broker Summary.
- Broker Distribution.
- Broker Daily Activity.
- Foreign Flow.
- Historical Data.
- Portfolio.
- Order List.
- Transaction History.
- Add to Watchlist.
- Set Price Alert.

**Status:** menu dan semua label diamati. Tidak ada opsi yang dijalankan. Buy, Add to Watchlist, dan Set Price Alert tidak digunakan agar review tidak mengubah akun atau memulai transaksi.

**Implikasi replikasi:** gunakan satu stock context menu reusable di seluruh aplikasi. Route tujuan harus membawa simbol aktif dan, bila relevan, periode analisis.

## BA08 — Stock Activity dan konteks saham

Ketika tab Stock Activity dipilih, header global berubah ke konteks saham. Header menampilkan simbol, nama perusahaan, badge klasifikasi, sektor, papan perdagangan, Alert, dan Watchlist.

Dashboard Stock Activity terdiri dari:

1. Broker Flow.
2. Broker Summary.
3. Broker Distribution.
4. Broker Daily Activity.
5. Shareholders Composition.
6. Holding Composition.
7. Number of Shareholders.
8. Stock Insider.

Bagian ini menggabungkan data perdagangan harian, agregasi broker, kepemilikan, dan disclosure insider dalam satu halaman panjang.

## BA09 — Broker Flow

Broker Flow menampilkan grafik gabungan untuk saham aktif. Struktur yang terlihat:

- filter All Investor;
- filter pasar Regular;
- toggle Value dan Volume;
- tanggal serta navigasi;
- sumbu harga di sisi kanan;
- sumbu aliran broker di sisi kiri;
- garis Price;
- chip beberapa kode broker;
- tombol plus untuk menambah broker;
- periode 1D, 1W, 1M, 3M, YTD, 1Y.

Grafik menggabungkan harga dengan perubahan aliran broker. Batang vertikal memperlihatkan aktivitas buy/sell, sedangkan garis berwarna mengikuti harga atau akumulasi broker terpilih.

**Kemampuan:** pengguna dapat melihat apakah perubahan harga berjalan bersama akumulasi broker tertentu, memilih beberapa broker, dan membandingkan perilakunya dalam periode yang sama.

**Batas:** jenis chart untuk setiap seri, skala ganda, tooltip, formula cumulative flow, dan sinkronisasi hover belum diperiksa.

## BA10 — Broker Summary

Broker Summary menampilkan tanggal, filter investor, filter pasar, menu tambahan, dan toggle Net. Elemen utama adalah **Broker Action** berupa gauge horizontal:

- Big Distribution di sisi kiri.
- Neutral di tengah.
- Big Accumulation di sisi kanan.

Penanda vertikal memperlihatkan posisi kondisi saham pada spektrum tersebut.

Di bawah gauge terdapat dua ranking broker:

| Sisi Buy | Sisi Sell |
|---|---|
| Broker code | Broker code |
| B.Val | S.Val |
| B.Lot | S.Lot |
| B.Avg | S.Avg |

**Kemampuan:** pengguna memperoleh ringkasan cepat tentang dominasi akumulasi atau distribusi, lalu melihat broker utama yang membentuk kondisi tersebut.

**Batas:** formula Broker Action, threshold Big Acc/Big Dist, efek Net, bobot broker, dan penanganan transaksi crossing belum terverifikasi.

**Implikasi replikasi:** gauge harus disertai definisi formula atau tooltip agar tidak dibaca sebagai rekomendasi beli/jual.

## BA11 — Broker Distribution

Broker Distribution memakai diagram aliran berbentuk Sankey. Buyer berada di kiri dan Seller di kanan. Lebar pita mewakili ukuran transaksi, sementara label di ujung menampilkan nilai dan kode broker.

Filter yang terlihat:

- All Investor.
- Regular.
- Value atau Volume.
- tanggal dan navigasi.

Legend membedakan Domestic, BUMN, dan Foreign dengan warna.

**Kemampuan:** pengguna dapat melihat broker pembeli dan penjual dominan serta hubungan aliran transaksi di antara sisi pasar.

**Batas:** apakah pita mewakili pasangan transaksi aktual atau agregasi visual, minimum threshold, jumlah node, hover detail, dan treatment broker yang memiliki beberapa tipe belum diperiksa.

## BA12 — Broker Daily Activity

Bagian ini menampilkan broker terpilih dan tombol plus untuk menambah broker. Nama lengkap broker ditampilkan di header kalender.

### Kalender aktivitas

Kalender bulanan mempunyai tab bulan dan sel hari. Setiap sel dapat memuat:

- net value berwarna hijau atau merah;
- net lot;
- average price.

Ringkasan di bawah kalender menampilkan Net Value, Net Lot, dan Avg Price untuk periode terpilih.

### Tabel periode

Tab agregasi yang terlihat:

- Daily.
- Weekly.
- Monthly.

Tabel memuat:

- Date.
- N.Val.
- N.Lot.
- Avg. Price.
- Close Price.
- Return.

Rentang tanggal dan kalender tersedia di atas tabel.

**Kemampuan:** pengguna dapat menilai konsistensi akumulasi broker, membandingkan harga rata-rata transaksi dengan harga penutupan, dan melihat return pada setiap interval.

**Batas:** definisi return, hari tanpa transaksi, multi-broker aggregation, export, dan hubungan klik kalender dengan tabel belum diperiksa.

## BA13 — Shareholders Composition

Shareholders Composition menampilkan bulan aktif, tab beberapa bulan, Total Shares, dan daftar pemegang saham. Setiap baris berisi:

- nama pemegang saham atau kategori;
- jumlah saham;
- progress bar;
- persentase terhadap total.

Daftar mencampur entitas bernama dan kategori agregat seperti mutual funds, individual, pension funds, insurance, exchange traded funds, sovereign wealth fund, bank, dan trustee bank.

**Kemampuan:** pengguna dapat melihat tingkat konsentrasi kepemilikan dan komposisi kelompok investor pada snapshot bulanan.

**Batas:** sumber data, minimum disclosure, beneficial owner, konsolidasi nominee, free float, dan histori lebih panjang belum diperiksa.

## BA14 — Holding Composition

Holding Composition menampilkan:

- filter All, Local, Foreign;
- Last Updated;
- pilihan periode yang terlihat satu tahun;
- grafik garis persentase;
- legend Local dan Foreign.

Grafik menunjukkan perubahan persentase kepemilikan lokal dan asing sepanjang waktu.

**Kemampuan:** pengguna dapat melihat pergeseran kepemilikan berdasarkan asal investor dan membandingkan tren beberapa bulan.

**Implikasi replikasi:** simpan snapshot berkala dan timestamp sumber. Total local plus foreign perlu memiliki aturan jelas untuk data yang belum diklasifikasikan.

## BA15 — Number of Shareholders

Panel Number of Shareholders menampilkan daftar tanggal, jumlah pemegang saham, dan perubahan dalam tanda kurung berwarna. Beberapa snapshot bulanan terlihat sekaligus.

**Kemampuan:** pengguna dapat memantau apakah basis pemegang saham melebar atau menyusut. **Batas:** definisi satu shareholder, konsolidasi SID, frekuensi pembaruan, dan hubungan dengan kategori individual pada Shareholders Composition belum diverifikasi.

## BA16 — Stock Insider

Stock Insider berada di bagian bawah Stock Activity. Filter yang terlihat:

- All.
- IDX.
- KSEI.
- All Action.
- rentang tanggal.

Kolom tabel:

- Date.
- Name.
- Changes.
- Previous.
- Current.
- Price.
- Broker.
- Type.
- Action.
- Source.

Changes, Previous, dan Current menampilkan persentase serta jumlah saham. Action dibedakan sebagai Buy atau Sell. Source menjelaskan sumber disclosure.

**Kemampuan:** pengguna dapat menelusuri perubahan kepemilikan individu insider, membandingkan posisi sebelum dan sesudah, serta memeriksa sumber datanya.

**Batas:** definisi insider, relasi pihak, koreksi laporan, link dokumen sumber, transaksi tidak langsung, dan keterlambatan disclosure belum diperiksa.

## Alur pengguna utama

### Alur A — Menganalisis aktivitas satu broker

1. Pengguna membuka Broker Analysis.
2. Pengguna memilih Broker Activity.
3. Pengguna mencari dan memilih broker.
4. Pengguna menentukan tanggal atau preset periode.
5. Pengguna memilih Value/Volume, investor, dan market.
6. Grafik menampilkan saham-saham utama broker.
7. Pengguna membaca Top Buy dan Top Sell.
8. Pengguna memilih simbol pada legend atau tabel untuk membandingkan seri.

Langkah 1–7 diamati sebagai struktur dan kontrol. Perubahan broker serta filter tidak diterapkan agar state pengguna tetap terjaga.

### Alur B — Beralih dari broker ke saham

1. Pengguna membuka menu elipsis pada baris Top Buy/Top Sell.
2. Pengguna memilih View Stock Activity atau subfitur broker lainnya.
3. Stock Activity membawa simbol aktif.
4. Pengguna membaca Broker Flow, Summary, Distribution, dan Daily Activity.
5. Pengguna melanjutkan ke komposisi pemegang saham atau insider.

Menu dan dashboard tujuan diamati. Pilihan View Stock Activity dari menu tidak dijalankan karena tab Stock Activity dapat dibuka langsung.

### Alur C — Menilai akumulasi saham

1. Pengguna memilih saham pada Stock Activity.
2. Pengguna menetapkan periode, investor, dan market.
3. Broker Flow menunjukkan hubungan harga dan flow.
4. Broker Summary memberi indikator distribusi–akumulasi.
5. Broker Distribution memperlihatkan broker dominan.
6. Broker Daily Activity menguji konsistensi sepanjang hari atau bulan.
7. Holding Composition dan Number of Shareholders memberi konteks kepemilikan.

Alur ini diamati dalam satu halaman, tetapi formula indikator tidak diverifikasi.

## Model state minimum untuk replika

| Area | State yang diperlukan |
|---|---|
| Shared filters | date range, investor type, market, basis Value/Volume |
| Broker Activity | selected broker, symbols, period, net mode, table sort |
| Stock Activity | selected symbol, selected brokers, active panel states |
| Flow chart | price series, broker series, timestamps, dual scales |
| Summary | buy/sell aggregates, broker action score, net/gross mode |
| Distribution | buyer nodes, seller nodes, edges, investor classification |
| Daily activity | broker, calendar month, aggregation level, date range |
| Ownership | snapshot date, holder/category, shares, percentage, source |
| Insider | person/entity, previous/current, change, action, source, report date |

## Batas observasi dan pemeriksaan lanjutan

- Efek aktual mengganti broker, investor, market, Value/Volume, dan Net.
- Formula cumulative Broker Activity dan Broker Flow.
- Formula Broker Action serta threshold Big Accumulation/Distribution.
- Makna pasti relasi pada Broker Distribution.
- Tooltip dan interaksi hover semua grafik.
- Sorting tabel dan jumlah maksimum baris.
- Add/remove saham atau broker hingga batas maksimum.
- Export data atau gambar.
- Empty, loading, stale, dan error state per panel.
- Detail sumber Shareholders Composition dan Number of Shareholders.
- Link dokumen sumber pada Stock Insider.
- Hak akses premium atau pembatasan data historis.
- Aksi Buy, Add to Watchlist, dan Set Price Alert.

## Prioritas replikasi

1. Bangun filter model bersama untuk tanggal, investor, market, dan Value/Volume.
2. Implementasikan data cube broker–saham–waktu yang dapat mendukung dua arah analisis.
3. Bangun Broker Activity Chart dan Top Buy/Top Sell.
4. Bangun Broker Flow serta Broker Summary dengan formula yang terdokumentasi.
5. Tambahkan Broker Distribution dan Broker Daily Activity.
6. Integrasikan ownership snapshots, shareholder count, dan insider disclosures.
7. Tambahkan route/menu konteks ke fitur saham lain.
8. Lengkapi loading, empty, error, timestamp sumber, export, dan audit formula.

Fondasi teknis terpenting adalah agregasi yang konsisten. Nilai pada chart, ranking, summary, distribution, dan daily activity harus memakai definisi investor, market, periode, serta net/gross yang sama agar pengguna tidak melihat angka yang tampak saling bertentangan.
