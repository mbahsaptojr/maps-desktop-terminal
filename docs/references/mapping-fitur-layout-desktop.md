# Mapping Fitur Layout — Stockbit Desktop

Tanggal penyusunan: 28 September 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan: galeri Layout, template, New Layout, katalog widget, kontrol widget, serta akses penamaan/penyimpanan. Tujuan: dasar replikasi dengan penjelasan fitur utama, subfitur, kemampuan, dan alur penggunaan.

**Status bukti:** **Diamati** berarti isi atau hasil interaksi sudah terlihat; **Kontrol terlihat** berarti pilihan tersedia tetapi efek akhirnya belum diuji; **Belum diperiksa** berarti belum ada bukti detail. Manfaat pengguna dan usulan implementasi merupakan interpretasi, bukan dokumentasi resmi atau klaim kode internal Stockbit.

Pengujian membuka template dan membuat workspace sementara dengan satu widget Watchlist. Draft ditinggalkan melalui Skip tanpa menekan Save. Tidak ada order, perubahan keanggotaan watchlist, atau tindakan dana yang dilakukan. Angka akun dan daftar pribadi tidak disalin.

## Peta induk

| ID | Fitur utama | Subfitur | Kemampuan pengguna |
|---|---|---|---|
| L01 | Galeri Layout | All, Template, Saved, kartu preview | Menemukan titik awal workspace sesuai kebutuhan |
| L02 | Template siap pakai | Tujuh template dengan orientasi berbeda | Membuka susunan analisis dan pemantauan tanpa menyusun dari kosong |
| L03 | New Layout | Workspace Untitled, katalog Widgets otomatis | Memulai komposisi workspace sendiri |
| L04 | Pemilih cepat | Layouts, Widgets, ikon pencarian | Mengakses template dan komponen dari dalam workspace |
| L05 | Katalog widget | All, Trade, Stocks, Market | Menemukan komponen berdasarkan fungsi |
| L06 | Komposisi panel | Penambahan widget, panel mandiri, susunan multi-panel | Menggabungkan informasi dalam satu area kerja |
| L07 | Kontrol per widget | Menu konteks, Duplicate, Display Data/Display Mode | Mengakses tindakan atau presentasi khusus komponen |
| L08 | Identitas dan penyimpanan | Nama layout, Rename Layout, Save, Skip | Memberi identitas workspace dan memilih apakah menyimpannya |
| L09 | Penggunaan ulang | Saved, Duplicate pada kartu template | Mengakses entry point penggunaan ulang konfigurasi |

Kelompok ini bersifat fungsional. Pemilih cepat dan katalog widget berbagi popover. Penamaan dan penyimpanan berbagi dialog pada alur yang diamati.

## L01 — Galeri Layout

Menu Layout pada sidebar membuka galeri kartu. Setiap kartu template mempunyai thumbnail susunan panel, nama, badge Template, deskripsi singkat, dan menu tiga titik. Pengguna dapat memperkirakan kepadatan serta fokus workspace sebelum membukanya.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| All | Menampilkan New Layout dan tujuh kartu template pada akun yang diamati. | Diamati |
| Template | Menampilkan tujuh template; New Layout tetap tersedia di tab ini. | Diamati |
| Saved | Saat dibuka hanya menampilkan New Layout; tidak ada kartu layout tersimpan yang terlihat. | Diamati pada akun/sesi ini |
| Kartu preview | Menggabungkan thumbnail, nama, deskripsi, badge, dan menu. | Diamati |
| Membuka kartu | Klik Multi-chart dan Multi-orderbook membuka workspace masing-masing. | Diamati |

**Narasi:** pengguna masuk ke Layout untuk memilih pola kerja. All menjadi tampilan gabungan, Template berfokus pada konfigurasi bawaan, sedangkan Saved menyediakan jalur konfigurasi tersimpan. Keadaan Saved yang kosong tidak berarti fitur penyimpanan tidak tersedia; hanya belum ada kartu yang dapat diperiksa pada sesi ini.

**Implikasi replikasi:** tab galeri dan kartu harus dimodelkan terpisah dari workspace aktif. Jangan menganggap New Layout hanya muncul pada All, karena kontrol tersebut juga terlihat pada Template dan Saved.

## L02 — Template siap pakai

Template menawarkan susunan awal sesuai tugas pemantauan. Tujuh pilihan berikut benar-benar terlihat pada galeri. Tujuan pada kolom kedua merupakan parafrasa deskripsi kartu; hanya dua template dibuka dalam studi ini.

| Template | Tujuan yang ditawarkan | Tingkat verifikasi |
|---|---|---|
| Multi-orderbook Compact | Menampilkan banyak order book sesuai ruang layar. | Kartu dan deskripsi diamati; workspace belum dibuka |
| Multi-orderbook | Memantau order book beberapa saham; deskripsi kartu menyebut 10. | Workspace dibuka; delapan panel terlihat pada viewport pengamatan |
| Multi-chart | Mengamati beberapa chart saham. | Workspace dibuka; empat chart dalam grid 2×2 terlihat |
| Classic | Susunan dasar untuk aktivitas trading. | Kartu dan deskripsi diamati |
| Multi-stock | Memantau beberapa saham pada waktu yang sama. | Kartu dan deskripsi diamati |
| Single-stock | Dashboard yang berfokus pada satu saham. | Kartu dan deskripsi diamati |
| Fast Order | Workspace yang ditujukan untuk eksekusi order cepat. | Kartu dan deskripsi diamati; mekanisme order belum diperiksa |

### Multi-chart

Workspace yang dibuka menampilkan empat chart candlestick untuk saham berbeda dalam susunan 2×2. Salah satu chart mempunyai outline biru yang membedakannya sebagai panel terpilih. Toolbar chart, indikator, alat gambar, pilihan rentang waktu, dan kontrol chart lain terlihat. Nama Multi-chart muncul pada bagian atas workspace dan tab aplikasi.

Kemampuan yang terbukti adalah penyajian beberapa chart sekaligus. Sinkronisasi simbol, timeframe, crosshair, indikator, dan perubahan jumlah chart belum diuji. Tombol Save yang terlihat di toolbar chart tidak boleh otomatis dianggap menyimpan seluruh Layout; cakupan kontrol tersebut belum diverifikasi.

### Multi-orderbook

Workspace menampilkan beberapa panel order book dengan simbol, harga/perubahan, ringkasan pasar, tabel bid/offer, lot, frekuensi, serta total bagian bawah. Pada viewport sekitar 1208 × 768, delapan panel terlihat dalam susunan empat kolom dan dua baris.

Deskripsi kartu menyebut 10 order book. Studi ini belum memastikan apakah panel lain berada di luar viewport, susunan menyesuaikan layar, atau konfigurasi yang tampil berbeda. Karena itu delapan adalah jumlah **yang terlihat**, bukan batas maksimum yang sudah diverifikasi.

**Implikasi replikasi:** bedakan template sebagai konfigurasi awal dari instance workspace yang sedang digunakan. Jangan mengunci jumlah panel atau aturan responsif berdasarkan thumbnail saja.

## L03 — New Layout

Klik New Layout membuka workspace kosong bernama Untitled. Popover Widgets langsung terbuka, sehingga pengguna diarahkan memilih komponen pertama. Area kerja tetap mempunyai sidebar, header, kontrol global, dan ticker pasar.

| Subfitur | Kemampuan dan alur | Bukti |
|---|---|---|
| Workspace kosong | Memberikan ruang komposisi tanpa panel awal. | Diamati |
| Nama awal Untitled | Menandai workspace yang belum diberi nama khusus. | Diamati |
| Widgets otomatis terbuka | Menawarkan komponen segera setelah New Layout dipilih. | Diamati |
| Memilih Watchlist | Menambahkan panel Watchlist pada area kiri atas workspace. | Diamati |

**Narasi:** pengguna tidak harus memilih template. Ia dapat memulai dari ruang kosong, memilih Watchlist, lalu melihat komponen tersebut menjadi panel mandiri. Dalam pengujian ini satu widget cukup untuk membuktikan alur penambahan; susunan beberapa widget secara manual belum diuji.

**Batas:** New Layout belum diuji sampai penyimpanan dan pembukaan ulang. Kemungkinan auto-recovery draft, penyimpanan lokal sementara, dan sinkronisasi akun belum diketahui.

## L04 — Pemilih cepat Layouts dan Widgets

Ikon berbentuk beberapa kotak di toolbar membuka popover dengan dua tab: Layouts dan Widgets. Pada tab Layouts, pengguna melihat daftar template dengan thumbnail dan deskripsi ringkas. Pada tab Widgets, pengguna memilih komponen.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Layouts | Menyajikan pintasan template dari dalam workspace. | Isi popover diamati; perpindahan template dari jalur ini belum diuji |
| Widgets | Membuka katalog komponen. | Diamati |
| Ikon pencarian | Menawarkan akses pencarian di kanan tab popover. | Kontrol terlihat; pencarian belum diuji |
| Popover di atas workspace | Mempertahankan konteks layar saat pengguna memilih jenis konfigurasi atau komponen. | Diamati |

**Implikasi replikasi:** pemilih ini merupakan akses cepat yang berbeda dari galeri penuh. Keduanya dapat memakai sumber katalog yang sama, tetapi bentuk dan konteks navigasinya berbeda.

## L05 — Katalog widget

Katalog menyediakan filter All, Trade, Stocks, dan Market. Memilih Stocks atau Market benar-benar mengganti pilihan yang terlihat. Nama widget menunjukkan lingkup informasi atau tindakannya; keberadaannya dalam katalog tidak membuktikan seluruh fungsi internalnya telah diperiksa.

### Trade

Pada tampilan All, kelompok Trade yang terlihat memuat:

| Area kemampuan | Widget |
|---|---|
| Instruksi dan akun | Buy/Sell, Fast Order, Portfolio, Order List, History |
| Pemantauan saham | Watchlist, Chart |
| Transaksi dan antrean pasar | Orderbook, Running Trade, Running Trade (Merged), Trade Flow, Order Queue |
| Aktivitas broker | Broker Position, Broker Summary, Broker Flow, Broker Distribution, Broker Activity, Broker Daily Activity |

Daftar ini diamati pada katalog. Watchlist diuji sampai ditambahkan sebagai panel. Widget lain pada tabel belum ditambahkan satu per satu. Running Trade dan Running Trade (Merged) merupakan pilihan terpisah; aturan penggabungan versi Merged belum diketahui.

### Stocks

Filter Stocks menampilkan Keystats, Analysis, Financials, Seasonality, Foreign Flow, Bandar Detector, Corp Action, Insider Activity, Comparison, Company Profile, Stream, Notes, dan Ownership Allocation.

Secara fungsi, kelompok ini menyediakan akses ke analisis emiten, fundamental, kepemilikan, arus transaksi, dan konten terkait saham. Ini interpretasi kategori berdasarkan label; data, kontrol, serta batas tiap widget belum ditelusuri di studi Layout.

### Market

Filter Market menampilkan IHSG, Global, Papan Khusus, Calendar, Day Trade Stocks, Top Broker, Top Stock, Movers, Market Overview, dan Historical Data.

Kelompok ini memungkinkan rancangan workspace yang berorientasi pada pasar luas, bukan hanya satu simbol. Bentuk panel hasil penambahan dan sinkronisasinya belum diuji.

**Implikasi replikasi:** katalog memerlukan identitas tipe widget, kategori, label, dan cara membuat instance. Widget berbasis simbol, akun, atau pasar dapat memerlukan konteks berbeda; jangan menganggap semua widget mengikuti satu simbol global.

## L06 — Komposisi panel

Layout memungkinkan data dipresentasikan melalui panel yang berdiri sendiri. Bukti langsung diperoleh dari template multi-panel dan dari penambahan satu Watchlist ke Untitled.

| Subfitur | Perilaku teramati | Batas |
|---|---|---|
| Penambahan komponen | Memilih Watchlist menutup katalog dan menampilkan widget pada kiri atas. | Strategi penempatan widget kedua belum diuji |
| Panel mandiri | Watchlist mempunyai batas panel dan toolbar sendiri, sementara area lainnya masih kosong. | Drag, docking, dan resize belum diuji |
| Konten widget | Panel Watchlist menampilkan pemilih kelompok, saham, harga/perubahan, serta sparkline. | Tidak menetapkan sparkline sebagai elemen wajib semua tampilan Watchlist |
| Multi-panel template | Multi-chart dan Multi-orderbook menyediakan susunan panel siap pakai. | Perubahan jumlah serta respons terhadap resize jendela belum diuji |
| Kontrol tepi/header | Ikon tambahan dan penutup terlihat pada sebagian panel saat interaksi. | Fungsi semua ikon dan penghapusan panel belum diverifikasi |

**Narasi:** layout mengatur tempat komponen berada; widget mengatur konten di dalam tempat tersebut. Contoh Watchlist menunjukkan fitur yang juga memiliki halaman utama dapat digunakan sebagai komponen dalam workspace buatan pengguna.

## L07 — Pengaturan dan tindakan per widget

Tidak semua kontrol pada layar merupakan pengaturan layout. Sebagian bekerja pada widget tertentu atau bahkan subsistem chart. Pemisahan ini penting agar replika tidak menerapkan tindakan pada cakupan yang salah.

| Konteks | Kontrol | Status dan kemampuan |
|---|---|---|
| Widget Watchlist | Display Mode → Simple, Complete | Menu diamati; Simple terpilih. Complete belum diterapkan. |
| Widget Orderbook | Duplicate ⌘ D | Pilihan duplikasi instance terlihat; belum dijalankan. |
| Widget Orderbook | Display Data | Entry submenu terlihat. Klik belum menghasilkan opsi tambahan yang terbaca, sehingga isi belum terverifikasi. |
| Widget Orderbook | Pintasan Chart, Keystats, Analysis, Financials dan lainnya | Menu terkait simbol terlihat; tujuan tidak diuji dalam studi ini. |
| Widget Orderbook | Add to Watchlist, Set Price Alert | Entry tindakan terkait simbol terlihat; tidak dijalankan. |
| Toolbar chart | Save dan kontrol chart | Terlihat pada Multi-chart; lingkup penyimpanan belum diperiksa. |

Menu order book juga memperlihatkan akses ke Comparison, Seasonality, Corporate Action, Insider, Profile, Stream, Notes, Running Trade, Order Queue, Trade Flow, Broker Flow/Summary/Distribution/Daily Activity, Foreign Flow, Historical Data, Portfolio, Order List, dan Transaction History.

**Implikasi replikasi:** pisahkan pengaturan tingkat layout, tingkat instance widget, serta konfigurasi chart. Duplicate pada kartu template dan Duplicate pada widget adalah dua konteks berbeda, meskipun labelnya sama.

## L08 — Identitas, penamaan, dan penyimpanan

Nama layout ditampilkan pada toolbar atas. Klik nama Multi-chart membuat teks nama terlihat sebagai field yang dipilih. Tidak ada nama baru yang dimasukkan. Pada perpindahan keluar dari workspace dalam sesi tersebut, aplikasi menampilkan dialog Rename Layout.

Dialog yang sama juga teramati ketika keluar dari Untitled setelah menambahkan Watchlist. Isinya berupa Layout Name, nama saat ini, penghitung seperti 8/100 atau 11/100, kontrol clear, tombol Skip, Save, dan tutup.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Nama aktif | Menunjukkan identitas workspace pada header dan tab aplikasi. | Diamati |
| Edit nama pada header | Menampilkan teks nama dalam keadaan dapat diedit. | Diamati; perubahan tidak dilakukan |
| Rename Layout | Mengumpulkan nama sebelum pilihan penyimpanan pada alur yang teramati. | Dialog diamati |
| Penghitung nama | Menampilkan panjang teks dengan denominator 100. | Diamati; penolakan input lebih panjang belum diuji |
| Skip | Keluar dari dialog dan kembali ke galeri pada pengujian Multi-chart. | Diamati |
| Save | Menawarkan penyimpanan layout. | Kontrol terlihat; belum ditekan |

**Batas:** tidak semua navigasi keluar menampilkan dialog. Pada Multi-orderbook, kembali ke galeri berhasil tanpa dialog yang terlihat. Karena itu jangan menyimpulkan dialog selalu muncul atau mengklaim logika dirty-state tertentu sudah terbukti. Pemicu tepat, penyimpanan cloud/lokal, auto-save, serta perlakuan nama ganda belum diketahui.

## L09 — Penggunaan ulang konfigurasi

Tab Saved menyediakan tempat untuk layout tersimpan, sedangkan menu tiga titik pada kartu Multi-orderbook Compact menampilkan Duplicate. Menu duplikasi pada kartu sudah dibuka, tetapi tindakan tidak dijalankan. Tidak ada layout tersimpan yang tersedia untuk menguji rename, delete, duplicate, atau buka ulang pada kartu Saved.

Secara kebutuhan pengguna, penggunaan ulang mengurangi penyusunan berulang. Untuk replika, perlu dibedakan antara katalog template bawaan dan konfigurasi milik pengguna. Bentuk hasil duplikasi dan apakah langsung tersimpan masih harus diverifikasi.

## Narasi alur lintas fitur

**Memulai dari template.** Pengguna membuka Layout, membandingkan thumbnail, lalu memilih Multi-chart. Empat chart muncul berdampingan. Pengguna dapat membuka pemilih cepat untuk melihat template lain atau beralih ke Widgets. Alur membuka template dan katalog sudah diuji; perubahan konfigurasi chart belum dilakukan.

**Memulai dari kosong.** Pengguna memilih New Layout. Workspace Untitled muncul dengan katalog Widgets terbuka. Memilih Watchlist menghasilkan satu panel mandiri. Menu widget memperlihatkan Simple dan Complete sebagai pilihan Display Mode. Keluar melalui Layout membuka Rename Layout pada pengujian ini; Skip dipilih tanpa menyimpan.

**Memantau beberapa order book.** Pengguna memilih Multi-orderbook dan memperoleh grid panel saham berbeda. Menu suatu panel menyediakan tindakan terkait simbol serta Duplicate. Isi menu telah diperiksa, tetapi menambah duplikat dan mengatur data tampilan belum diuji sampai hasil akhir.

**Menggunakan kembali workspace.** Pengguna dapat membuka Saved untuk mencari konfigurasi yang sudah disimpan. Pada sesi ini hanya New Layout terlihat, sehingga alur simpan → kartu Saved → buka ulang masih belum terverifikasi.

## Rekomendasi model replikasi

Ini usulan implementasi berdasarkan struktur UI, bukan informasi kode internal:

- Pisahkan template bawaan, layout pengguna, instance widget, dan pengaturan internal chart.
- Simpan identitas dan nama layout terpisah dari daftar widget dan geometri panelnya.
- Setiap instance widget memerlukan tipe, konteks data, konfigurasi tampilan, posisi, dan ukuran; aturan penempatan perlu ditentukan lewat pengujian lanjutan.
- Dukung keadaan galeri kosong pada Saved, workspace kosong pada New Layout, dan workspace berisi panel sebagai keadaan berbeda.
- Tentukan perilaku perubahan belum tersimpan, Save, dan Skip secara eksplisit. Jangan menyalin asumsi auto-save tanpa bukti.
- Pertahankan pembedaan antara jumlah panel yang terlihat di viewport dan jumlah yang dijanjikan atau dikonfigurasi template.

## Pemeriksaan yang masih terbuka

1. Membuka Multi-orderbook Compact, Classic, Multi-stock, Single-stock, dan Fast Order sampai susunan sebenarnya terlihat.
2. Memastikan jumlah lengkap panel Multi-orderbook dan adaptasi terhadap ukuran layar.
3. Menambah beberapa widget, drag, resize, docking, close, duplicate, dan hubungan simbol antarwidget.
4. Menerapkan Display Mode Complete dan membaca isi Display Data.
5. Menguji pencarian katalog, scroll, serta batas jumlah widget.
6. Menyimpan layout, membuka ulang, menguji nama kosong/duplikat/panjang, serta mengelola kartu Saved.
7. Membedakan Save chart dan Save layout, serta memahami pemicu Rename Layout.
8. Menilai persistensi lintas sesi, loading, error, dan pemulihan draft.

Hasil ini memetakan kemampuan yang terlihat dan beberapa alur yang diuji secara langsung. Pengaturan yang belum diterapkan atau fitur yang baru terlihat tetap ditandai; laporan tidak mengklaim seluruh perilaku Layout telah direplikasi atau diverifikasi.
