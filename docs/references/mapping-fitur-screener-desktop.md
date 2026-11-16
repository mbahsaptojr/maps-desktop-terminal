# Mapping Fitur Screener — Stockbit Desktop

Tanggal observasi: 30 September 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi katalog preset, hasil screening, pembuatan dan penyuntingan screener, stock universe, aturan filter, katalog metrik, Favorite, Saved, Add Metrics, serta alur menambahkan hasil ke Watchlist.

Dokumen ini disusun untuk perencanaan replikasi produk. Nama saham dan angka yang terlihat dipakai hanya untuk memahami struktur data. Tidak ada screener yang disimpan, dihapus, difavoritkan, atau dijalankan untuk mengambil keputusan investasi. Tidak ada saham yang ditambahkan ke Watchlist.

**Status bukti:**

- **Diamati:** layar, isi, atau hasil perpindahan sudah terlihat langsung.
- **Kontrol terlihat:** tombol atau opsi tersedia, tetapi hasil akhirnya tidak dijalankan.
- **Belum diperiksa:** belum ada bukti detail yang cukup.
- **Rekomendasi:** usulan untuk replika, bukan klaim tentang implementasi internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| SC01 | Workspace Screener | Panel katalog dan tabel hasil | Memilih strategi dan langsung melihat saham yang lolos |
| SC02 | Preset | Guru, Popular, Valuation, Technical, Dividend, Fundamental, Bandarmology, Overview | Menggunakan strategi siap pakai berdasarkan tujuan analisis |
| SC03 | Guru Screener | Buffettology, Magic Formula, Tiny Titans, Value Momentum, Price Momentum | Menyaring saham dengan pendekatan investor atau strategi terkenal |
| SC04 | Katalog pribadi | Preset, Favorite, Saved | Memisahkan template bawaan, favorit, dan screener buatan pengguna |
| SC05 | Hasil screening | Symbol count, tabel metrik, sorting, scroll horizontal | Membandingkan saham yang memenuhi aturan |
| SC06 | Create Screener | Nama, deskripsi, universe, rules, Screen | Membuat definisi screening sendiri |
| SC07 | Stock Universe | Index, Sectors, Watchlist, search | Menentukan kumpulan awal saham yang diperiksa |
| SC08 | Rule Builder | Basic Ratio, Ratio VS Ratio, operator, nilai, remove | Menyusun kondisi filter tunggal atau perbandingan dua metrik |
| SC09 | Financial Metric Picker | 15 kelompok metrik dan pencarian | Memilih data pasar, fundamental, teknikal, dan broker sebagai operand |
| SC10 | Edit dan Preview | Aturan preset terisi, hasil langsung, Screen, Save Screener | Mengubah definisi sambil melihat konsekuensi pada hasil |
| SC11 | Add Metrics | Pemilih metrik untuk kolom hasil | Menambah dimensi pembanding tanpa mengubah universe |
| SC12 | Favorite dan Saved | Star, daftar pribadi, delete | Mengatur koleksi screener yang sering dipakai dan buatan sendiri |
| SC13 | Add to Watchlist | Checkbox baris, select all, selected count | Memindahkan subset hasil screening ke Watchlist |
| SC14 | Data freshness | Jadwal teknikal dan fundamental | Memahami kebaruan data yang dipakai dalam screening |

## SC01 — Workspace Screener

Screener dibuka dari sidebar kiri. Layout memakai dua panel:

1. Panel kiri untuk katalog screener, kategori, dan tombol **Create Screener**.
2. Panel kanan untuk judul screener aktif, jumlah simbol, tindakan lanjutan, dan tabel hasil.

Splitter vertikal berada di antara kedua panel sehingga area katalog dapat dipersempit. Toolbar global Stockbit, tab workspace, dan ticker pasar bawah tetap tersedia.

| Subfitur | Perilaku | Bukti |
|---|---|---|
| Master-detail | Pilihan di kiri menentukan hasil yang tampil di kanan. | Diamati |
| Create Screener | Membuka layar builder penuh di panel utama. | Diamati |
| Panel resize/collapse | Splitter dan chevron tersedia di batas panel. | Kontrol terlihat |
| Persistensi tabel | Tabel hasil tetap terlihat saat pengguna berpindah antara Preset, Favorite, dan Saved. | Diamati |

**Implikasi replikasi:** modelkan katalog dan hasil sebagai state terpisah. Pergantian tab koleksi tidak harus menghapus screener aktif atau posisi scroll tabel.

## SC02 — Kategori preset

Tab **Preset** mengelompokkan screener bawaan ke delapan kategori.

| Kategori | Narasi di antarmuka | Tujuan pengguna | Bukti |
|---|---|---|---|
| Guru Screener | Cari Saham Ala Investor Terkenal | Menggunakan gaya strategi yang sudah diberi narasi | Diamati |
| Popular | Saham Favorit Stockbitor | Menemukan saham besar atau banyak diikuti | Diamati |
| Valuation | Saham Dengan Valuasi Murah | Mencari valuasi relatif atau absolut yang rendah | Diamati |
| Technical | Ikuti Pergerakan Harga Dan Volume | Menyaring momentum, breakout, reversal, dan tren | Diamati |
| Dividend | Saham Rajin Bagi Dividend | Menemukan saham berdasarkan karakter dividen | Kategori terlihat; daftar anak belum dibuka |
| Fundamental | Saham Dengan Bisnis Yang Solid | Menilai kualitas bisnis dan laporan keuangan | Kategori terlihat; daftar anak belum dibuka |
| Bandarmology | Cari Dan Ikuti Pergerakan Bandar | Menyaring data broker dan aliran transaksi | Kategori terlihat; daftar anak belum dibuka |
| Overview | Lihat-Lihat Dulu Aja Sekilas | Mendapat gambaran awal dengan kriteria ringkas | Kategori terlihat; daftar anak belum dibuka |

Setiap kategori dapat diperluas atau ditutup secara independen. Item preset berisi nama dan penjelasan singkat, sehingga pengguna memahami logika sebelum membuka hasil.

## SC03 — Guru Screener

Guru Screener terbuka secara default dan menampilkan lima strategi:

| Preset | Konsep yang dijelaskan aplikasi |
|---|---|
| Buffettology Sustainable Growth | Kualitas bisnis, pertumbuhan keuntungan, dan utang rendah dengan pendekatan Warren Buffett |
| Greenblatt's Magic Formula | Valuasi, efisiensi modal, dan ukuran bisnis |
| Tiny Titans | P/S rendah, momentum positif, dan perusahaan berukuran lebih kecil |
| Value Momentum | Pertumbuhan laba, valuasi yang tidak mahal, dan momentum positif |
| Price Momentum | Kinerja relatif terhadap IHSG pada beberapa horizon waktu dan potensi rebound |

Pemilihan **Buffettology Sustainable Growth** menghasilkan 19 simbol pada saat observasi. Header hasil menampilkan nama preset, Edit, jumlah simbol, Add Metrics, Add to Watchlist, dan Favorite.

**Batas:** formula seluruh preset tidak dibuka satu per satu. Definisi di atas berasal dari narasi yang terlihat, bukan evaluasi metodologi investasi.

## SC04 — Contoh preset Popular, Valuation, dan Technical

### Popular

Preset yang terlihat:

- Top Market Cap.
- Most Followed.
- Most Number of Shareholders.
- Most Shareholder Increase.
- Most Shareholder Decrease.

Kelompok ini menggabungkan data ukuran pasar dengan perilaku komunitas dan perubahan jumlah pemegang saham.

### Valuation

Preset yang terlihat:

- PE Below Mean.
- PBV Undervalued.
- PS Undervalued.
- Low P/E Stock.
- Forward PE Below Mean.
- Low PBV.
- Cheap Big Caps.
- Cheap Mid Caps.
- Cheap Small Caps.

Beberapa preset memakai perbandingan terhadap mean atau standard deviation historis. Preset lain menggunakan threshold absolut dan memadukan valuasi dengan kualitas seperti ROE.

### Technical

Preset yang terlihat:

- High Volume Breakout.
- Rebound on Bullish Trend.
- Reversal on Bearish Trend.
- Potential Reversal on Bearish Trend.
- Trend Following.
- Prices Breakout MA 10 Today.
- Price Breakout MA20 Today.
- Minor Retracement on Long Term Uptrend.
- Almost Break Out 52W High.

Narasi preset Technical menyebut relasi harga dengan moving average, golden cross/death cross, volume terhadap MA, retracement, dan jarak ke level tertinggi 52 minggu.

**Implikasi replikasi:** simpan preset sebagai definisi rules terstruktur ditambah metadata editorial berupa nama, kategori, deskripsi, urutan, versi, dan status aktif. Jangan menanam formula langsung di komponen UI.

## SC05 — Tabel hasil screening

Tabel hasil menampilkan satu baris per simbol. Pada preset yang diamati, kolomnya meliputi:

- Symbol.
- Average RoE 5 yr.
- EPS Growth Streak.
- Free cash flow TTM.
- Long-term Debt Quarter.
- Net Income TTM.
- Earnings Yield TTM.
- Average RoCE 5 yr.
- Volume MA 100.
- Book Value Quarter.

Lebar tabel melebihi viewport dan mendukung eksplorasi horizontal. Header kolom mempunyai indikator sorting. Nilai besar memakai unit ringkas seperti B dan persen; nilai yang tidak tersedia ditampilkan sebagai tanda minus.

| Kemampuan | Perilaku | Bukti |
|---|---|---|
| Result count | Header menunjukkan jumlah simbol yang lolos. | Diamati |
| Sorting | Header kolom memiliki kontrol sort. | Kontrol terlihat; arah sort tidak diuji |
| Metric comparison | Beberapa rasio dan nilai finansial tampil berdampingan. | Diamati |
| Missing value | Data kosong ditampilkan sebagai `-`. | Diamati |
| Horizontal density | Banyak kolom dapat ditinjau dalam satu grid lebar. | Diamati |
| Row selection | Checkbox muncul dalam mode Add to Watchlist. | Diamati |

**Batas:** pagination, virtual scrolling, export, resize/reorder/pin kolom, keyboard navigation, dan detail yang dibuka ketika simbol diklik belum diperiksa.

## SC06 — Create Screener

Builder baru memuat field berikut:

| Field | Perilaku |
|---|---|
| Nama Screener | Terisi default **Untitled** dan dapat diedit |
| Description | Text area untuk menjelaskan tujuan atau strategi |
| Stock Universe | Default IHSG dengan dropdown pilihan |
| Rules | Area kosong dengan tombol Add Rules |
| Screen | Menjalankan definisi dan menampilkan hasil di panel kanan |
| Cancel | Keluar tanpa menyimpan |

Panel kanan awal menampilkan empty state **Screener results will be displayed here**. Tombol Screen terlihat nonaktif sebelum aturan valid tersedia.

Pembuatan screener tidak langsung menyimpan data. Layar edit memperlihatkan pemisahan antara **Screen** untuk menghitung hasil dan **Save Screener** untuk menyimpan definisi.

**Implikasi replikasi:** bedakan tiga state: draft belum valid, definisi valid tetapi belum dijalankan, dan hasil terakhir. Tampilkan apakah hasil sudah stale ketika rules berubah setelah Screen dijalankan.

## SC07 — Stock Universe

Dropdown Stock Universe mempunyai search dan tiga tab sumber:

1. **Index**.
2. **Sectors**.
3. **Watchlist**.

Pada tab Index, pilihan yang terlihat mencakup IHSG, IDX30, LQ45, SRI-KEHATI, JII, dan ISSI. Daftar dapat digulir untuk indeks lain.

**Kemampuan:**

- menyaring seluruh cakupan indeks;
- membatasi saham ke sektor tertentu;
- menggunakan watchlist pribadi sebagai universe;
- mencari universe melalui field Search.

**Batas:** multi-select versus single-select, kombinasi lintas tipe, universe kosong, saham yang keluar/masuk indeks, dan waktu pembaruan konstituen belum diuji.

**Implikasi replikasi:** simpan universe sebagai referensi dinamis seperti `index:IDX30` atau `watchlist:<id>`, bukan daftar simbol statis. Simpan juga snapshot waktu eksekusi untuk audit hasil historis.

## SC08 — Rule Builder

Tombol Add Rules menawarkan dua jenis aturan:

- **Basic Ratio**.
- **Ratio VS Ratio**.

### Basic Ratio

Saat dipilih, satu baris aturan muncul dengan struktur:

`Financial Metric` + `Comparison Operator` + `Numeric Value`

Operator yang terlihat:

- lebih besar dari (`>`);
- lebih kecil dari (`<`);
- lebih kecil atau sama dengan (`<=`);
- sama dengan (`=`);
- lebih besar atau sama dengan (`>=`).

Ikon minus di ujung baris menghapus aturan. Add Rules tetap tersedia untuk menambah kondisi berikutnya.

### Ratio VS Ratio

Mode edit preset memperlihatkan aturan yang membandingkan dua metrik dengan faktor numerik. Salah satu pola yang terlihat berbentuk:

`Metric A` + `operator` + `multiplier` × `Metric B`

Pola ini memungkinkan kondisi seperti utang jangka panjang dibandingkan dengan kelipatan laba bersih, bukan hanya terhadap konstanta.

**Batas:** logika AND/OR, grouping, kurung, jenis nilai selain angka, null handling, formula aritmetika lebih kompleks, serta batas jumlah rules belum diperiksa. Tampilan mengindikasikan semua rules dalam preset diterapkan bersama, tetapi operator gabungnya belum dinyatakan eksplisit.

## SC09 — Financial Metric Picker

Pemilihan metrik membuka modal **Select Financial Metric** dengan search dan navigasi bertingkat. Kelompok yang terlihat:

| Kelompok metrik | Cakupan yang diindikasikan |
|---|---|
| Size | Ukuran perusahaan atau pasar |
| Valuation | Multiples, yield, dan band historis |
| Analyst Consensus | Estimasi atau konsensus analis |
| Dividend | Nilai, yield, atau histori dividen |
| Technical | Harga, volume, moving average, dan indikator teknikal |
| Bandarmology | Aktivitas broker atau aliran transaksi |
| Price Performance | Perubahan harga pada horizon tertentu |
| Profitability | Margin, return, dan laba |
| Management Effectiveness | Efektivitas penggunaan modal/aset |
| Ranking | Peringkat atau rating relatif |
| Income Statement | Pendapatan dan beban dari laporan laba rugi |
| Balance Sheet | Aset, liabilitas, dan ekuitas |
| Cash Flow | Arus kas operasi, investasi, dan pendanaan |
| New Feature (Beta) | Metrik eksperimen |
| Solvency | Kemampuan memenuhi kewajiban |

Submenu Valuation yang diamati berisi contoh:

- PE Standard Deviation Band.
- PE Price Band.
- PBV Standard Deviation Band.
- PS Standard Deviation Band.
- Forward PE Band.
- Price dan Price Unadjusted.
- Current PE Ratio TTM dan Annualised.
- Earnings Yield TTM.
- Current Price to Book Value.
- Price to Tangible Book Value Quarter.
- Current Price to Sales TTM.
- EV to EBIT TTM.
- Piotroski F-Score.
- EPS Rating.

**Implikasi replikasi:** setiap metrik perlu metadata tentang label, kategori, tipe data, unit, periodisitas, null policy, sumber, jadwal update, operator yang didukung, dan format tampilan. Search harus mencakup sinonim agar pengguna dapat menemukan istilah Indonesia maupun istilah laporan keuangan berbahasa Inggris.

## SC10 — Edit, Screen, dan Save Screener

Klik Edit pada preset membuka builder dengan nama, deskripsi, universe, serta seluruh rules sudah terisi. Tabel hasil tetap terlihat di kanan. Contoh rules preset yang diamati menggunakan:

- Average RoE 5 yr dengan threshold minimum.
- EPS Growth Streak dengan threshold minimum.
- Free Cash Flow TTM.
- Long-term Debt dibandingkan terhadap Net Income.
- Earnings Yield TTM.
- Average RoCE 5 yr.
- Volume MA 100.
- Book Value Quarter.

Toolbar berubah dan menampilkan **Save Screener**. Ini mengindikasikan preset dapat dijadikan dasar screener pribadi. Screen menjalankan aturan, sedangkan Save Screener menyimpan definisinya.

**Status:** builder dan rules diamati; Screen dan Save Screener tidak digunakan. Belum diketahui apakah menyimpan preset membuat salinan atau menimpa item tertentu, apakah nama harus unik, serta bagaimana konflik versi ditangani.

## SC11 — Add Metrics

Add Metrics membuka picker yang sama dengan Rule Builder. Dalam konteks ini, metrik terpilih berfungsi sebagai kolom keluaran tambahan, bukan kondisi kelulusan.

Pemisahan ini penting:

- **Rules** menentukan saham mana yang lolos.
- **Metrics** menentukan informasi apa yang ditampilkan untuk membandingkan saham yang lolos.

**Batas:** pemilihan multi-metrik, urutan kolom, batas maksimum kolom, penghapusan metrik, dan persistensi perubahan pada preset belum diuji.

## SC12 — Favorite dan Saved

Panel kiri memiliki tiga tab koleksi:

### Preset

Berisi seluruh screener bawaan yang dikelompokkan berdasarkan kategori.

### Favorite

Berisi gabungan preset atau screener pribadi yang ditandai bintang. Setiap item menampilkan ikon bintang aktif. Item pribadi tertentu juga menampilkan ikon hapus.

### Saved

Berisi screener buatan pengguna. Setiap item mempunyai:

- nama screener;
- ikon bintang untuk menambah atau menghapus Favorite;
- ikon trash untuk penghapusan.

**Status:** tab dan kontrol diamati, tetapi star dan trash tidak digunakan. **Batas:** konfirmasi hapus, pemulihan, duplicate, rename, sorting, search, dan batas jumlah saved screener belum diperiksa.

## SC13 — Add to Watchlist

Klik Add to Watchlist mengubah tabel ke selection mode:

- checkbox pada header untuk select all;
- checkbox pada setiap baris;
- label jumlah item terpilih, dimulai dari **0 Selected**;
- Cancel;
- tombol Add to Watchlist yang nonaktif ketika belum ada pilihan.

Selection mode tetap menampilkan semua metrik agar pengguna dapat memilih saham berdasarkan konteks hasil. Langkah pemilihan watchlist tujuan belum dibuka karena tidak ada simbol yang dipilih dan tidak ada perubahan data yang dilakukan.

**Implikasi replikasi:** gunakan ID simbol stabil dan pertahankan pilihan ketika pengguna scroll atau sort. Sebelum commit, deduplikasi simbol yang sudah berada dalam watchlist dan tampilkan hasil parsial bila sebagian penambahan gagal.

## SC14 — Data freshness

Catatan di bawah tabel menyatakan:

- Market Data atau Technical, seperti Price, Volume, dan Value, diperbarui setiap 15 menit.
- Fundamental Data, seperti Revenue dan Net Profit, diperbarui setiap akhir hari sekitar pukul 18.30.

Perbedaan jadwal ini berarti satu hasil screener dapat mencampur data intraday tertunda dengan data fundamental harian.

**Implikasi replikasi:** tampilkan `as-of timestamp` per keluarga metrik atau pada detail hasil. Cache dan scheduler tidak boleh menganggap semua metrik memiliki freshness yang sama.

## Alur pengguna utama

### Alur A — Menggunakan preset

1. Pengguna membuka Screener.
2. Pengguna memilih tab Preset.
3. Pengguna memperluas kategori.
4. Pengguna membaca nama dan deskripsi strategi.
5. Pengguna memilih preset.
6. Tabel menampilkan simbol yang lolos serta metrik terkait.
7. Pengguna mengurutkan kolom atau menambah metrik untuk membandingkan hasil.

Langkah 1–6 diamati. Sorting aktual dan penambahan metrik tidak dijalankan.

### Alur B — Membuat screener pribadi

1. Pengguna memilih Create Screener.
2. Pengguna mengisi nama dan deskripsi.
3. Pengguna memilih Stock Universe dari Index, Sector, atau Watchlist.
4. Pengguna menambah Basic Ratio atau Ratio VS Ratio.
5. Pengguna memilih metrik, operator, dan nilai atau metrik pembanding.
6. Pengguna menambah rules lain.
7. Pengguna memilih Screen untuk menghitung hasil.
8. Pengguna meninjau result count dan tabel.
9. Pengguna menyimpan definisi sebagai Saved Screener.

Langkah 1–6 diamati sebagai kontrol. Screen dan Save tidak dijalankan.

### Alur C — Mengadaptasi preset

1. Pengguna membuka preset.
2. Pengguna memilih Edit.
3. Builder menampilkan seluruh definisi preset.
4. Pengguna mengubah universe, threshold, atau rules.
5. Pengguna menjalankan Screen untuk preview.
6. Pengguna memilih Save Screener.

Langkah 1–3 diamati. Perubahan dan penyimpanan tidak dilakukan.

### Alur D — Mengirim hasil ke Watchlist

1. Pengguna membuka hasil screener.
2. Pengguna memilih Add to Watchlist.
3. Tabel masuk selection mode.
4. Pengguna memilih satu, beberapa, atau semua simbol.
5. Selected count diperbarui.
6. Pengguna melanjutkan ke pemilihan Watchlist tujuan.
7. Sistem menambahkan simbol dan melaporkan hasil.

Langkah 1–3 diamati. Langkah 4–7 tidak dijalankan.

## Model state minimum untuk replika

| Area | State yang diperlukan |
|---|---|
| Catalog | active tab, expanded categories, selected screener, scroll position |
| Screener definition | id, owner, name, description, universe, rules, output metrics, version |
| Universe | type, reference ID, resolved symbols, resolved timestamp |
| Rule | left metric, operator, constant atau multiplier, right metric, order |
| Metric metadata | data type, unit, source, frequency, null policy, formatter |
| Execution | definition hash, started/finished time, status, symbol count, errors |
| Results | rows, sort, visible columns, horizontal position, selected rows |
| Personalization | favorite IDs, saved IDs, ownership, delete state |
| Watchlist handoff | selected symbol IDs, destination, duplicates, commit result |

## Batas observasi dan pemeriksaan lanjutan

Hal berikut belum cukup terverifikasi:

- daftar lengkap preset Dividend, Fundamental, Bandarmology, dan Overview;
- formula internal seluruh preset;
- hasil perubahan universe ke Sector atau Watchlist;
- semua indeks dan sektor yang tersedia;
- dukungan AND/OR dan nested rule groups;
- perilaku metric null, negatif, atau pembagian nol;
- validasi angka, desimal, unit, dan nilai ekstrem;
- eksekusi Screen serta loading, timeout, empty, dan error state;
- save, duplicate, rename, share, import, dan export screener;
- star/unstar dan delete confirmation;
- konfigurasi kolom melalui Add Metrics;
- detail saham dari klik baris;
- sorting aktual dan tie-break;
- pagination, batas jumlah hasil, serta export CSV/XLSX;
- tujuan akhir Add to Watchlist dan penanganan duplikasi;
- histori hasil dan backtesting;
- akses premium atau batas fitur berdasarkan akun.

## Prioritas replikasi

1. Bangun metadata catalog, kategori preset, dan master-detail workspace.
2. Implementasikan metric registry dengan tipe, unit, jadwal update, dan formatter.
3. Bangun Rule Builder untuk Basic Ratio dan Ratio VS Ratio.
4. Implementasikan resolver Stock Universe untuk Index, Sector, dan Watchlist.
5. Bangun execution service yang mengembalikan result count, rows, timestamp, dan error.
6. Tambahkan grid hasil dengan sorting, horizontal virtualization, dan Add Metrics.
7. Tambahkan Saved, Favorite, edit/clone preset, dan versioning.
8. Integrasikan selection mode dengan Watchlist serta audit hasil penambahan.

Fondasi terpenting adalah metric registry dan rule evaluator. Preset, builder, Add Metrics, dan tabel hasil semuanya bergantung pada definisi metrik yang konsisten.
