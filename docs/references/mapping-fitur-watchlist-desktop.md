# Mapping Fitur Watchlist — Stockbit Desktop

Disusun 28 September 2026 berdasarkan pengamatan langsung aplikasi desktop melalui Computer pada sesi ini dan sesi sebelumnya. Ini pemetaan antarmuka dan kemampuan untuk dasar replikasi, bukan dokumentasi resmi Stockbit. Tanggal atau harga pasar pada layar bukan penanda tanggal pengamatan maupun bukti data real-time.

Cakupan: pemilih daftar, pengelolaan kelompok, item pemantauan, pencarian instrumen, pengurutan, menu konteks, dan hubungan Watchlist dengan panel analisis. Formulir diperiksa tanpa menyimpan perubahan daftar, pengurutan, pin, atau alert. Tidak ada transaksi dijalankan. Nama daftar pribadi dan angka akun tidak disalin.

**Status bukti:** **Diamati** = isi atau hasil interaksi sudah terlihat langsung; **Kontrol terlihat** = pilihan tersedia tetapi hasil tindakannya belum diuji; **Belum diperiksa** = belum ada bukti detail. Manfaat pengguna adalah interpretasi fungsi UI. Usulan replikasi dibedakan dari hasil pengamatan.

## Peta induk

| ID | Fitur utama | Subfitur | Kemampuan pengguna |
|---|---|---|---|
| W01 | Workspace pemantauan | Panel daftar, saham aktif, panel analisis/pasar | Memantau kumpulan instrumen sambil menganalisis satu saham |
| W02 | Pemilihan kelompok | All Watchlist, Portfolio, daftar kustom, Expand | Mengubah kumpulan simbol yang sedang dilihat |
| W03 | Pengelolaan kelompok | Add Watchlist, Rename, Delete, Favorite | Mengorganisasi daftar pemantauan menurut kebutuhan |
| W04 | Ringkasan instrumen | Logo, simbol, nama, harga, perubahan, badge | Memindai identitas dan pergerakan instrumen |
| W05 | Pencarian dan akses penambahan | Add New, Search Stocks, hasil pencarian, Add Stocks | Menemukan instrumen untuk dimasukkan ke daftar |
| W06 | Pengurutan | Kriteria pasar/fundamental, arah urut, Save | Menyusun prioritas pembacaan daftar |
| W07 | Organisasi item | Add to Watchlist, Remove, Pin | Mengakses pengelompokan dan penempatan item |
| W08 | Analisis dari Watchlist | Chart, Key Stats, fundamental, data pasar | Membuka informasi lanjutan dengan konteks simbol |
| W09 | Akses tindakan terkait saham | Alert, Notes, order, portfolio, transaksi | Menghubungkan pemantauan dengan tindak lanjut |
| W10 | Keadaan dan kontinuitas konteks | Daftar kosong, saham terpilih, dialog, penutupan | Mempertahankan konteks saat berpindah daftar atau membuka detail |

Kelompok di atas adalah pemetaan fungsional. W07–W09 berbagi menu klik kanan; W10 menjelaskan perilaku lintas layar, bukan menu tersendiri.

## W01 — Workspace pemantauan

Watchlist dibuka melalui ikon bintang pada sidebar kiri. Layar yang teramati menempatkan daftar instrumen pada kolom kiri, analisis saham pada area tengah, order book dan running trade di kanan, serta panel Stocks/Order/History di bawah area tengah. Struktur ini memungkinkan pengguna memindai kandidat sambil mempertahankan informasi pasar dan kepemilikan dalam workspace yang sama.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| Daftar pemantauan | Menyediakan deretan instrumen dengan ringkasan harga. | Diamati |
| Pemilihan saham | Klik baris PACK mengganti konteks aktif yang sebelumnya DRMA. | Diamati |
| Sinkronisasi panel | Judul/header saham, chart, order book, dan running trade berubah mengikuti pilihan baris. | Diamati pada contoh tersebut |
| Tab analisis tengah | Chart, Keystats, Analysis, Financials, Comparison, Seasonality, Corp. Action, Insider, Profile, Stream terlihat. | Kontrol terlihat; seluruh tab tidak diuji pada studi ini |
| Panel akun bawah | Stocks, Order, History tetap tersedia sebagai konteks akun. | Diamati secara visual; detailnya di luar scope Watchlist |

**Implikasi replikasi:** daftar yang aktif dan saham yang aktif perlu menjadi dua keadaan berbeda. Pemilihan item mengubah konteks analisis, sementara pergantian kelompok belum tentu mengubahnya. Susunan panel ini adalah layout yang teramati pada akun, bukan bukti bahwa seluruh pengguna selalu memperoleh layout identik.

## W02 — Pemilihan kelompok Watchlist

Dropdown pada bagian atas daftar membuka menu berjudul My Watchlist. Pengguna dapat memilih All Watchlist, Portfolio, atau kelompok kustom. Ini memungkinkan daftar pemantauan digunakan untuk beberapa konteks tanpa harus membangun workspace analisis baru.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| All Watchlist | Membuka daftar gabungan bernama All Watchlist yang berisi beberapa simbol pada sesi ini. | Diamati; aturan penggabungan/deduplikasi belum diketahui |
| Portfolio | Mengganti isi panel menjadi kelompok Portfolio. | Diamati; sinkronisasi otomatis dengan perubahan kepemilikan belum diuji |
| Daftar kustom | Memilih kelompok bernama buatan pengguna. Kelompok yang dibuka kosong. | Diamati |
| Expand | Menampilkan lebih banyak nama kelompok di menu pemilih. | Diamati |
| Indikator Favorite | Label/icon Favorite terlihat pada sejumlah kelompok. | Kontrol terlihat; pengubahan favorit belum diuji |
| Pilihan di bar atas | Tombol kelompok Portfolio dan kontrol pemilih tetap terlihat pada area daftar. | Diamati; hubungan lengkap dengan status favorit belum diverifikasi |

**Narasi alur:** pengguna membuka dropdown, memilih Portfolio, lalu melihat daftar simbol yang berbeda. Pada pengujian, chart masih menampilkan saham yang aktif sebelumnya. Pengguna kemudian memilih satu baris untuk mengganti saham analisis.

**Batas:** nama All Watchlist tidak cukup untuk memastikan apakah semua instrumen dari semua daftar selalu masuk, bagaimana simbol ganda diperlakukan, atau apakah kelompok Portfolio memiliki aturan khusus.

## W03 — Pengelolaan kelompok

Pengelolaan kelompok berada di menu yang sama dengan pemilihan daftar. Pengguna dapat menyiapkan kelompok berdasarkan tujuan pemantauan, kemudian mengubah nama atau mengakses penghapusan kelompok.

| Subfitur | Kemampuan dan alur | Bukti |
|---|---|---|
| Add Watchlist | Klik membuka field Watchlist Name dan kontrol Save di dalam menu. | Formulir diamati; pembuatan belum dijalankan |
| Rename watchlist | Pada interaksi dengan kelompok kustom, kontrol Rename muncul. Klik membuka field berisi nama lama dan Save. | Formulir diamati; perubahan belum disimpan |
| Delete watchlist | Kontrol Delete muncul di baris kelompok kustom. | Kontrol terlihat; dialog konfirmasi dan mekanisme pemulihan belum diperiksa |
| Favorite | Atribut/kontrol Favorite tersedia pada kelompok. | Kontrol terlihat; efek, penyimpanan, dan urutan favorit belum diuji |

Pada pengamatan, klik kanan kelompok memperlihatkan kontrol Rename dan Delete. Belum dipastikan apakah hover atau pemilihan biasa juga menampilkan kontrol yang sama.

**Implikasi replikasi:** model kelompok membutuhkan identitas stabil yang berbeda dari nama. Namun batas panjang nama, keunikan nama, jumlah maksimum kelompok, aturan nama kosong, dan perilaku penghapusan masih harus ditentukan atau diverifikasi. Jangan mengklaim validasi itu sudah sama dengan aplikasi asli.

## W04 — Ringkasan instrumen

Setiap baris membantu pengguna mengenali saham dan membaca perubahan pasar dengan cepat. Tampilan yang teramati memuat logo, simbol, nama perusahaan yang dapat terpotong, harga, serta perubahan nominal dan persentase. Beberapa simbol mempunyai badge tambahan.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Identitas | Logo, simbol, dan nama membedakan instrumen dengan kode yang mirip. | Diamati |
| Harga | Angka harga ditampilkan di sisi kanan baris. | Diamati; frekuensi pembaruan belum diuji |
| Perubahan pasar | Nominal dan persentase perubahan, warna merah/hijau, serta tanda/arah visual membantu pemindaian. | Diamati |
| Nilai tidak berubah | Baris dengan perubahan nol terlihat menggunakan tampilan netral. | Diamati |
| Badge | Beberapa baris menampilkan indikator tambahan; badge suspend terlihat pada kelompok Portfolio. | Diamati; arti seluruh badge belum diperiksa |
| Penanda pilihan | Baris saham terpilih diberi latar berbeda. | Diamati |

**Ketelitian:** perubahan harga di Watchlist bukan P&L kepemilikan. Harga yang terlihat tidak membuktikan quote sedang streaming real-time. Sesi studi ini juga tidak menetapkan adanya sparkline sebagai elemen wajib karena tidak terlihat pada layout Watchlist yang diperiksa.

## W05 — Pencarian instrumen dan akses penambahan

Tombol plus pada bar atas membuka popover Search Stocks. Pengguna dapat mencari tanpa berpindah dari workspace. Pencarian BBCA menghasilkan saham BBCA serta instrumen waran dengan kode terkait, sehingga cakupan hasil tidak terbatas pada saham biasa.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| Add New melalui plus | Membuka popover pencarian di dekat panel kiri. | Diamati |
| Search Stocks | Mengetik BBCA menghasilkan daftar kandidat yang relevan. | Diamati |
| Identitas hasil | Hasil menampilkan logo, simbol, dan nama/deskripsi instrumen. | Diamati |
| Tombol tambah hasil | Ikon plus terlihat di kanan hasil pencarian. | Kontrol terlihat; penambahan tidak dijalankan |
| Clear dan Close | Ikon clear terlihat; Close menutup popover. | Close diuji; clear belum diuji |
| Add Stocks pada daftar kosong | Membuka popover pencarian yang serupa dengan tombol plus di bar atas. | Diamati |

**Narasi alur:** pengguna membuka pencarian, mengetik kode, meninjau nama instrumen dan jenisnya, lalu mempunyai akses tombol tambah. Pengamatan berhenti sebelum penambahan, sehingga perubahan keanggotaan, penanganan duplikasi, dan daftar tujuan akhirnya belum diverifikasi.

**Implikasi replikasi:** hasil pencarian perlu menyimpan jenis instrumen dan nama, bukan hanya ticker. Formulir pencarian dan aksi tambah perlu dapat diuji terpisah agar pencarian tidak otomatis mengubah watchlist.

## W06 — Pengurutan dan prioritas pemantauan

Ikon sort membuka menu Sort by. Kriterianya meliputi metrik perdagangan dan fundamental, sehingga pengguna dapat menyusun daftar untuk tujuan yang berbeda. Sebagai contoh interpretasi manfaat, Price Change (%) membantu memprioritaskan gerakan harga, sedangkan Dividend Yield membantu membaca daftar dari sudut pandang dividen; hasil pengurutan tersebut belum diuji.

| Kategori | Pilihan yang benar-benar terbaca |
|---|---|
| Identitas | Alphabetical |
| Harga dan perdagangan | Price, Price Change (%), Volume, Value |
| Ukuran emiten | Market Cap |
| Valuasi | Current PE Ratio (Annualized), Current PE Ratio (TTM), Current Price to Book Value |
| Profitabilitas | Return on Equity (TTM) |
| Dividen | Dividend Yield |
| Arah urut | Ascending, Descending |
| Penyimpanan | Save |

Menu memperlihatkan Alphabetical dan Ascending sebagai pilihan aktif saat diperiksa. **Isi menu diamati**, tetapi kriteria baru tidak disimpan. Belum diketahui apakah preferensi berlaku per kelompok atau global, apakah tersimpan lintas sesi, bagaimana nilai kosong diurutkan, dan bagaimana item Pin berinteraksi dengan urutan.

## W07 — Organisasi item dalam daftar

Klik kanan baris saham membuka menu konteks yang luas. Bagian organisasi menyediakan Add to Watchlist, Remove, dan Pin. Kelompok tindakan ini berbeda dari mengelola nama atau menghapus kelompok.

| Subfitur | Kemampuan dan alur | Bukti |
|---|---|---|
| Add to Watchlist | Membuka submenu berisi daftar tujuan dan Add Watchlist. | Submenu diamati; tujuan tidak dipilih |
| Pilihan tujuan | All Watchlist dan daftar kustom terlihat. Portfolio tidak terlihat pada submenu yang diperiksa. | Diamati untuk menu tersebut; bukan jaminan aturan universal |
| Add Watchlist dari submenu | Menawarkan pintu masuk pembuatan kelompok dari konteks saham. | Kontrol terlihat; jalur ini belum dijalankan |
| Remove | Menyediakan tindakan mengeluarkan item. | Kontrol terlihat; cakupan penghapusan belum diketahui |
| Pin | Menyediakan tindakan penyematan item. | Kontrol terlihat; posisi dan persistensinya belum diketahui |

**Batas penting:** label Add to Watchlist tidak membuktikan bahwa item dipindahkan dari daftar asal. Remove juga belum dapat dipastikan berdampak hanya pada kelompok aktif atau lebih luas. Replika perlu menetapkan aturan keanggotaan secara eksplisit dan tidak menganggapnya sudah terkonfirmasi.

## W08 — Akses analisis dari Watchlist

Menu konteks memungkinkan pengguna membuka informasi terkait simbol tanpa mengetik kode kembali. Pengujian Keystats pada PACK membuka dialog besar di atas workspace, dengan identitas PACK dan tab Keystats aktif. Daftar Watchlist dan panel di belakangnya tetap terlihat. Ini berbeda dari klik biasa pada baris yang mengganti konteks panel utama.

| Kelompok analisis | Subfitur yang terlihat |
|---|---|
| Harga dan fundamental | Chart, Keystats, Analysis, Financials, Comparison, Seasonality |
| Emiten dan informasi | Corporate Action, Insider, Profile, Stream |
| Mikrostruktur pasar | Orderbook, Running Trade, Order Queue, Trade Flow |
| Aktivitas broker | Broker Flow, Broker Summary, Broker Distribution, Broker Daily Activity |
| Data tambahan | Foreign Flow, Historical Data |

**Bukti:** seluruh label menu diamati; hanya pintasan Keystats yang diuji sampai hasil pada studi Watchlist ini. Dialog Keystats menampilkan identitas instrumen, harga, tab analisis, serta kelompok data seperti valuasi, laba, neraca, dan arus kas. Detail seluruh metrik berada di luar cakupan studi Watchlist.

**Implikasi replikasi:** bedakan aksi memilih saham untuk workspace dengan aksi membuka analisis sebagai dialog. Jangan otomatis menganggap semua pintasan menu mempunyai bentuk tujuan yang sama dengan Keystats.

## W09 — Tindakan lanjutan dari simbol

Watchlist juga menyediakan pintu masuk tindakan lanjutan. Pengguna dapat berpindah dari pemantauan ke informasi kepemilikan, riwayat, catatan, pengingat, atau formulir transaksi.

| Subfitur | Kemampuan yang diindikasikan | Bukti |
|---|---|---|
| Notes | Mengakses catatan terkait simbol. | Kontrol terlihat; editor dan penyimpanan belum dibuka |
| Set Price Alert | Mengakses pengingat harga. | Kontrol terlihat; kondisi dan notifikasi belum diuji |
| Portfolio | Mengakses konteks kepemilikan saham. | Kontrol terlihat; tujuan belum diperiksa di studi ini |
| Order List / Transaction History | Mengakses order atau riwayat terkait simbol. | Kontrol terlihat |
| BUY / SELL | Mengakses alur perdagangan. | Kontrol terlihat; tidak dijalankan |
| Stop Loss / Take Profit / Trailing Stop / Limit If Touched | Mengakses jenis instruksi bersyarat. | Kontrol terlihat; formulir dan validasi belum diperiksa |

Header saham juga menampilkan Alert dan ikon bintang Watchlist. Keberadaannya teramati, tetapi hubungan ikon bintang dengan keanggotaan satu atau banyak kelompok belum diuji. Pengamatan keberadaan kontrol tidak membuktikan seluruh kemampuan layanan di belakangnya.

## W10 — Keadaan kosong dan kontinuitas konteks

Kelompok kustom yang dibuka menampilkan ilustrasi bintang, judul “Your Watchlist is Empty”, kalimat “Add your favorite stocks and monitor them here.”, dan tombol Add Stocks. Tombol tersebut benar-benar membuka pencarian instrumen.

Hal yang penting: kelompok kosong tidak mengosongkan chart atau order book. PACK tetap aktif di panel analisis. Perilaku ini memperkuat pemisahan antara kelompok pemantauan dan konteks saham aktif.

| Keadaan | Hasil terverifikasi |
|---|---|
| Beralih dari All Watchlist ke Portfolio | Isi daftar berubah, saham analisis sebelumnya tetap aktif. |
| Memilih baris saham | Header, chart, order book, dan running trade mengikuti simbol terpilih pada contoh pengujian. |
| Membuka kelompok kosong | Empty state tampil; panel analisis mempertahankan saham aktif. |
| Memilih Add Stocks pada empty state | Pencarian dibuka. |
| Membuka Keystats melalui klik kanan | Dialog tampil di atas workspace dengan konteks simbol yang sesuai. |

Keadaan loading, gagal memuat, offline, hasil pencarian kosong, batas jumlah item, dan daftar sangat panjang belum diuji.

## Narasi alur lintas fitur

**Memantau dan mendalami saham.** Pengguna membuka Watchlist, memilih kelompok, lalu membaca harga dan perubahan tiap baris. Klik suatu saham mengganti konteks analisis. Untuk melihat fundamental tanpa mengganti workspace menjadi halaman baru, pengguna dapat membuka Keystats dari menu konteks; bentuk dialognya telah diverifikasi.

**Menyiapkan kelompok pemantauan.** Pengguna membuka My Watchlist lalu Add Watchlist. Field nama dan Save tersedia. Pengamatan mengonfirmasi formulir, tetapi tidak melanjutkan penyimpanan. Rename juga telah dibuka sampai field nama lama terlihat. Aturan validasinya masih terbuka.

**Mengisi kelompok kosong.** Pengguna memilih kelompok kosong, melihat penjelasan dan Add Stocks, lalu membuka pencarian. Query BBCA menghasilkan kandidat saham dan waran terkait pada pengujian pencarian sebelumnya. Ikon tambah tersedia, tetapi efek penambahan belum diuji.

**Menyusun prioritas.** Pengguna membuka Sort by, memilih kriteria dan arah, lalu mempunyai kontrol Save. Seluruh opsi telah dibaca, tetapi belum ada bukti hasil setelah penyimpanan. Pola ini harus ditulis sebagai alur yang ditawarkan UI, bukan alur yang sudah diuji menyeluruh.

## Implikasi model data untuk replika

Berikut usulan rancangan, bukan klaim kode internal Stockbit:

- Pisahkan `activeWatchlistId` dan `activeSymbol`, agar daftar kosong atau perpindahan kelompok tidak otomatis menghapus konteks analisis.
- Pisahkan metadata kelompok, keanggotaan instrumen, dan metadata instrumen. Nama kelompok tidak perlu menjadi identitas permanennya.
- Simpan harga, perubahan nominal, dan perubahan persen secara terpisah dari P&L akun.
- Bedakan jenis instrumen dalam hasil pencarian karena saham dan waran muncul bersama.
- Modelkan pengurutan sebagai kriteria dan arah. Scope penyimpanan dan interaksi dengan Pin perlu diputuskan setelah verifikasi.
- Bedakan perintah navigasi, membuka dialog, serta mutasi seperti tambah/hapus/pin/simpan. Ini membantu replika menjaga alur dan konteks secara konsisten.

## Cakupan yang belum terverifikasi

1. Penyimpanan Add Watchlist/Rename, validasi nama, batas jumlah, konfirmasi Delete, dan pemulihan.
2. Mutasi keanggotaan, duplikasi, arti Remove pada All Watchlist, serta aturan kelompok Portfolio.
3. Favorite, Pin, pengurutan tersimpan, drag-and-drop, dan persistensi lintas sesi/perangkat.
4. Efek setiap kriteria sort, penanganan data fundamental kosong, serta sinkronisasi data harga.
5. Pencarian berdasarkan nama penuh, hasil kosong, pagination/scroll panjang, dan pemilihan jenis instrumen.
6. Isi Notes, formulir alert, formulir order, serta tujuan semua pintasan selain Keystats.
7. Resize panel/jendela, keyboard navigation, loading, error, dan offline.

Pengamatan menghasilkan dasar replikasi yang terperinci untuk struktur dan navigasi Watchlist. Pengujian penyimpanan/mutasi tidak dilakukan dalam review ini, sehingga kemampuan tersebut ditandai sesuai tingkat bukti dan tidak diklaim sudah berfungsi identik.
