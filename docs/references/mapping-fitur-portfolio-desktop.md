# Peta Fitur Portfolio — Stockbit Desktop

Dokumen ini memetakan fitur utama, subfitur, kemampuan, dan alur penggunaan Portfolio sebagai dasar replikasi aplikasi desktop. Sumbernya adalah pengamatan langsung pada aplikasi tanggal 25 September 2026. Nilai saldo dan transaksi pribadi tidak disertakan.

Cara membaca bukti: **Diamati** berarti layar atau isi fitur sudah dibuka dan terlihat; **Kontrol terlihat** berarti tombol, tab, atau pilihan tersedia tetapi efeknya belum diuji; **Belum diperiksa** berarti detailnya belum memiliki bukti pengamatan. Penjelasan manfaat merupakan interpretasi fungsi antarmuka, bukan dokumentasi resmi atau kepastian rumus internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan bagi pengguna |
|---|---|---|---|
| P01 | Navigasi portfolio | Stocks, Bonds, All Portfolio, Performance | Memilih sudut pandang aset dan evaluasi kinerja |
| P02 | Ringkasan akun | Trading Balance, Invested, Open, P&L, Total Equity | Membaca kondisi akun secara ringkas |
| P03 | Kepemilikan saham | Identitas saham, harga, lot, nilai posisi, P&L | Membandingkan posisi yang sedang dimiliki |
| P04 | Detail kepemilikan | Lot tersedia, harga rata-rata, alokasi, riwayat saham | Menelusuri kondisi satu posisi secara mendalam |
| P05 | Akses tindakan dari posisi | Buy/Sell, order bersyarat, watchlist, alert, analisis | Berpindah dari posisi ke tindakan atau informasi terkait |
| P06 | Pemantauan order | Order, Exercise, pencarian, filter, refresh | Mengorganisasi pemantauan instruksi transaksi |
| P07 | Riwayat akun | All, transaksi, biaya, pencarian, periode | Menelusuri aktivitas historis akun |
| P08 | Hasil terealisasi | Realized P&L, subtotal bulanan, filter sumber hasil | Menilai hasil transaksi yang telah terealisasi |
| P09 | Perkembangan investasi | Total Equity, return versus IHSG, tabel return | Mengamati perubahan nilai dan kinerja sepanjang waktu |
| P10 | Alokasi portfolio | Stocks, Sub-Sector, donut dan daftar distribusi | Memahami konsentrasi kepemilikan |
| P11 | Statistik perdagangan | Trade Summary, win rate, profit/loss, peringkat | Mengevaluasi pola hasil perdagangan |
| P12 | Akses pengelolaan dana | Deposit, Withdraw | Mengakses tindakan dana dari halaman portfolio |

Pemetaan ini mengelompokkan kemampuan secara fungsional. Tidak semua fitur utama di atas berupa menu terpisah: P09–P11 berada di halaman Performance, sedangkan P07–P08 berbagi panel History.

## P01 — Navigasi portfolio

Portfolio menjadi ruang kerja untuk menjawab tiga pertanyaan: aset apa yang dimiliki, aktivitas apa yang terjadi, dan bagaimana hasil investasinya. Pada desktop, ruang ini menggunakan area lebar dengan ringkasan di atas dan dua panel berdampingan pada tab Stocks. Pengguna dapat membaca kepemilikan sambil melihat order atau riwayat tanpa berpindah halaman.

| Subfitur | Kemampuan dan narasi | Bukti |
|---|---|---|
| Stocks | Membuka ringkasan akun, daftar saham, dan panel Order/History. Ini pintu masuk utama pengamatan portfolio saham. | Diamati |
| Bonds | Menyediakan tab tersendiri untuk aset obligasi; komponen, detail kepemilikan, dan tindakannya belum diketahui. | Kontrol terlihat |
| All Portfolio | Menyediakan pilihan tampilan gabungan; cakupan dan struktur penggabungannya belum diverifikasi. | Kontrol terlihat |
| Performance | Membuka dashboard grafik, alokasi, dan statistik perdagangan yang dapat digulir vertikal. | Diamati |
| Persentase pada tab aset | Menampilkan persentase di dekat Stocks, Bonds, dan All Portfolio sebagai petunjuk komposisi. Dasar penghitungannya belum terverifikasi. | Diamati |

Implikasi replikasi: navigasi aset dan navigasi kinerja perlu dipisahkan dengan jelas. Bonds dan All Portfolio tetap masuk inventaris, tetapi belum cukup terdokumentasi untuk disalin secara akurat.

## P02 — Ringkasan akun

Ringkasan ditempatkan sebelum tabel agar pengguna mendapat konteks akun sebelum menilai satu saham. Lima metrik disajikan dalam satu baris, sehingga posisi kas, modal, order, dan hasil dapat dilihat bersama.

| Subfitur | Kemampuan yang ditampilkan | Batas pemahaman |
|---|---|---|
| Trading Balance | Menampilkan saldo dengan label Trading Balance. | Belum diverifikasi apakah seluruhnya bisa ditarik atau digunakan untuk semua jenis transaksi. |
| Invested | Menampilkan nilai investasi agregat. | Perlakuan biaya dan transaksi yang belum settlement belum diketahui. |
| Open | Menampilkan metrik order terbuka pada tingkat ringkasan. | Satuan, rumus, dan dampaknya terhadap saldo belum diverifikasi; nilainya nol saat diamati. |
| P&L | Menampilkan untung/rugi nominal dan persentase, memakai warna untuk membedakan arah hasil. | Rumus agregasi dan denominator persentase belum diverifikasi. |
| Total Equity | Menampilkan nilai equity akun dalam satu angka. | Komponen pembentuknya belum dikonfirmasi melalui penjelasan aplikasi. |

Seluruh label dan tampilan metrik **diamati**. Untuk replika, tiap metrik harus memiliki definisi data eksplisit; kemiripan label saja belum menjamin perhitungannya sama.

## P03 — Kepemilikan saham

Tabel kepemilikan berfungsi sebagai inventaris posisi aktif. Pengguna dapat membandingkan harga pasar, harga perolehan, jumlah lot, dan hasil tiap posisi dalam satu pandangan. Satu baris mewakili satu simbol saham dan menyediakan menu tindakan terkait.

| Subfitur | Kemampuan |
|---|---|
| Identitas posisi | Menampilkan logo, simbol, serta badge tertentu, termasuk status suspend yang terlihat pada salah satu saham. |
| Current Price | Menampilkan harga terkini dan persentase perubahan pasar di sampingnya. |
| Avg Price | Menampilkan harga rata-rata perolehan posisi. |
| Bal Lot | Menampilkan jumlah lot kepemilikan; lot pecahan juga terlihat. |
| Market Value | Menampilkan nilai pasar posisi. |
| Invested | Menampilkan nilai investasi pada posisi tersebut. |
| P&L dan % | Menampilkan hasil posisi dalam nominal dan persentase dengan warna positif/negatif. |
| Menu baris | Menyediakan akses ke detail, transaksi, dan analisis terkait simbol. |

Seluruh elemen ini **diamati**. Sorting, perilaku klik ganda, resize kolom, dan pencarian khusus pada tabel kepemilikan belum diuji.

Perbedaan yang penting untuk replikasi adalah persentase perubahan harga pasar dan persentase P&L kepemilikan. Keduanya muncul pada baris yang sama, tetapi mewakili informasi berbeda dan harus mempunyai field serta label yang terpisah.

## P04 — Detail kepemilikan saham

Alur yang telah dijalankan adalah menu tiga titik pada saham → Portofolio Detail. Aplikasi membuka dialog di tengah layar dengan latar belakang diredupkan. Konteks portfolio tetap terlihat sehingga pengguna bisa memeriksa satu posisi lalu kembali ke daftar.

| Subfitur | Kemampuan dan narasi | Bukti |
|---|---|---|
| Header saham | Memastikan konteks lewat logo, simbol, nama perusahaan, badge, harga, dan perubahan harga. | Diamati |
| Balance Lot dan Available Lot | Menyajikan kepemilikan total dan jumlah yang tersedia sebagai dua nilai terpisah. Penyebab perbedaannya belum diuji. | Diamati |
| Average Price dan Current Price | Memungkinkan perbandingan harga perolehan dengan harga pasar. | Diamati |
| Invested dan Market Value | Memperlihatkan modal posisi dan nilai pasar saat ini. | Diamati |
| Potential P&L dan Percentage | Memperlihatkan hasil potensial posisi dalam nominal dan persen. | Diamati |
| Portfolio Allocation | Menampilkan persentase bobot posisi. Dasar total yang digunakan belum diketahui. | Diamati |
| Stop Loss / Take Profit | Menyediakan pintu masuk pengaturan terkait posisi. Formulir dan penyimpanannya belum diperiksa. | Kontrol terlihat |
| Riwayat Transaksi — See All | Membuka riwayat khusus simbol yang dipilih. | Diamati |
| Buy, Sell, dan tutup | Menyediakan tindakan perdagangan serta jalan keluar dialog. Buy/Sell tidak dijalankan. | Kontrol terlihat; penutupan dialog diamati |

Riwayat khusus saham memiliki tab Order List dan Transaction History. Pada Transaction History, kolom yang terlihat adalah Action, Amount, Price, dan Date. Pilihan periode yang sudah dibuka adalah All Time, Last 1 Month, Last 3 Months, dan Last 1 Year. Navigasi kembali dan tutup tersedia. Isi Order List dan efek perubahan periode belum diuji.

Dalam replika, simbol yang dipilih harus tetap terbawa sepanjang perpindahan dari detail posisi ke riwayatnya. Pengguna tidak perlu memasukkan ulang simbol.

## P05 — Akses tindakan dan analisis dari posisi

Menu baris menghubungkan kepemilikan dengan bagian aplikasi lainnya. Artinya, Portfolio juga berfungsi sebagai titik awal investigasi dan tindakan terhadap saham yang sudah dimiliki.

| Kelompok subfitur | Pilihan yang terlihat | Kemampuan yang diindikasikan |
|---|---|---|
| Perdagangan | BUY, SELL | Memulai alur transaksi terkait simbol. |
| Order bersyarat | Stop Loss, Take Profit, Trailing Stop, Limit If Touched | Mengakses jenis instruksi bersyarat; parameter, validasi, dan eksekusinya belum diperiksa. |
| Pemantauan pribadi | Add to Watchlist, Set Price Alert | Mengakses pengelompokan pemantauan atau pengingat harga. |
| Informasi posisi dan saham | View Stock Details, Portofolio Detail | Memilih informasi emiten atau detail kepemilikan pengguna. |
| Aktivitas pasar | Orderbook, Running Trade, Order Queue, Trade Flow | Mengakses tampilan pasar yang terkait simbol. |
| Aktivitas broker dan asing | Broker Flow, Broker Summary, Broker Distribution, Foreign Flow | Mengakses analisis berdasarkan kelompok pelaku pasar. |

Keberadaan seluruh pilihan **diamati**. Selain Portofolio Detail, tujuan menu tersebut belum diperiksa dalam studi Portfolio ini. Nama menu tidak cukup untuk memastikan algoritma, kelengkapan data, atau perilaku finalnya.

## P06 — Pemantauan order

Panel Order berada di kanan tabel saham. Susunan ini memungkinkan pengguna melihat posisi sambil mengawasi instruksi transaksi. Saat pengamatan, panel kosong; karena itu struktur order terisi dan tindakan terhadap order belum dapat dipetakan dari bukti langsung.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Order / Exercise | Menyediakan dua kategori pada panel. Detail Exercise belum dibuka. | Kontrol terlihat |
| Empty state | Menampilkan ilustrasi dan pesan “Your Order Is Empty” saat daftar kosong. | Diamati |
| Search Symbol | Menyediakan pencarian menurut simbol. Perilaku pencocokan belum diuji. | Kontrol terlihat |
| Refresh | Menyediakan pemuatan ulang daftar. | Kontrol terlihat |
| Filter | Membuka kelompok pilihan checkbox untuk mempersempit daftar. | Isi filter diamati; penerapan belum diuji |
| Reset / Apply | Menyediakan penghapusan pilihan dan penerapan filter; Reset nonaktif ketika belum ada pilihan. | Diamati |

Filter yang terpetakan:

| Dimensi | Pilihan |
|---|---|
| Action | Buy, Sell |
| Status | Open, Waiting, Active, Pending, Ready, Partial, Amended, Withdrawn, Match, Rejected |
| Order Type | Limit Order, Limit If Touched, Market Order, Stop Loss, Take Profit |
| Account Type | Regular, Day Trade |
| Expiry | GTC, DAY, FAK |

Replika perlu menyimpan action, status, order type, account type, dan expiry sebagai atribut berbeda. Hubungan antarstatus, logika gabungan checkbox, serta dukungan amend/withdraw belum boleh dianggap sudah terverifikasi.

## P07 — Riwayat aktivitas akun

History → All memberikan catatan lintas saham dalam urutan waktu dan kelompok bulan. Pengguna dapat menelusuri transaksi sekaligus biaya yang memengaruhi akun. Ini lebih luas daripada riwayat satu saham pada dialog detail.

| Subfitur | Kemampuan |
|---|---|
| Daftar aktivitas | Menampilkan Buy, Sell, serta entri biaya seperti Bea Meterai dan Data Fee. |
| Detail nilai | Menampilkan Action, Net Amount, Qty, Price, dan Date. |
| Pengelompokan bulan | Membagi riwayat agar aktivitas per periode mudah dipindai. |
| Data tidak relevan | Menampilkan tanda pisah pada kolom yang tidak berlaku, seperti kuantitas untuk biaya. |
| Pencarian dan periode | Menyediakan kontrol pencarian simbol dan pemilihan periode; efeknya belum diuji. |

Tabel dan isi riwayat **diamati**, sedangkan kontrol pencarian/periode baru terlihat. Dalam replika, biaya perlu dimodelkan sebagai jenis entri tersendiri supaya tidak dipaksa mempunyai kuantitas atau harga saham.

## P08 — Hasil investasi yang terealisasi

History → Realized mengubah fokus dari daftar aktivitas ke hasil yang telah terealisasi. Pengguna bisa membaca total hasil, kontribusi tiap entri, dan subtotal per bulan tanpa mencampurnya dengan potensi P&L posisi yang masih dimiliki.

| Subfitur | Kemampuan dan narasi |
|---|---|
| Total Realized Gain | Menampilkan hasil agregat pada tampilan yang diamati. |
| Tabel Realized P&L | Menampilkan Action, Realized P&L, dan Date; hasil berisi nominal serta persentase. |
| Subtotal bulanan | Menampilkan ringkasan hasil dalam kelompok bulan. |
| Filter sumber hasil | Menawarkan Stock Realized Gain, Stock Dividend, Bond Realized Gain, dan Bond Coupon. |
| View Performance | Menyediakan penghubung ke evaluasi kinerja; tautannya terlihat tetapi jalur klik ini belum diuji. |
| Search Symbol dan periode | Menyediakan pembatasan konteks riwayat; hasil penerapannya belum diuji. |

Isi tabel dan pilihan filter **diamati**. Empat checkbox sumber hasil terlihat aktif. Ketersediaan kategori obligasi/dividen pada filter tidak membuktikan terdapat transaksi kategori tersebut pada akun.

## P09 — Perkembangan nilai dan return

Halaman Performance membantu pengguna melihat portfolio sebagai perjalanan waktu. Nilai equity, return kumulatif, dan perubahan per periode disajikan sebagai tiga sudut pandang yang saling melengkapi.

| Subfitur | Kemampuan | Status detail |
|---|---|---|
| Total Equity | Menampilkan angka equity dan grafik area historis. | Grafik diamati. |
| Rentang waktu grafik | Menawarkan 1W, 1M, 3M, YTD, 1Y, All. | Pilihan terlihat; perpindahan rentang belum diuji. |
| Cumulative Portfolio Return | Menampilkan dua seri pembanding: Portfolio dan IHSG, beserta angka return. | Grafik dan legenda diamati; rumus belum diverifikasi. |
| Total Equity Return | Menampilkan tabel Date, Equity, dan P&L. | Tabel diamati. |
| Daily / Monthly | Menawarkan tingkat agregasi waktu. | Kontrol terlihat; mode Monthly belum diuji. |
| Filter periode tabel | Membatasi rentang tabel; Last 1 Month terlihat saat pengamatan. | Pilihan lengkap belum diperiksa. |

Replika perlu membedakan grafik nilai uang dengan grafik return persen. Penyesuaian deposit, withdrawal, dividen, biaya, dan benchmark memerlukan definisi tersendiri; rumusnya tidak bisa dipastikan hanya dari bentuk grafik.

## P10 — Alokasi portfolio

Portfolio Allocation memperlihatkan bagaimana nilai kepemilikan tersebar. Donut chart membantu membaca komposisi secara keseluruhan, sementara daftar di bawahnya membantu membaca nominal dan bobot tiap aset.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Mode Stocks | Menampilkan distribusi menurut saham. | Diamati |
| Mode Sub-Sector | Menawarkan distribusi menurut subsektor. | Kontrol terlihat; hasil perpindahan belum diuji |
| Donut chart | Menampilkan komposisi, total nilai di tengah, dan jumlah saham. | Diamati |
| Daftar distribusi | Menampilkan logo/simbol, nilai uang, persentase, dan bar horizontal tiap saham. | Diamati |

Persentase pada panel ini tidak boleh diasumsikan memakai denominator yang sama dengan Portfolio Allocation pada dialog posisi. Perlakuan kas dan aset lain masih perlu ditelusuri.

## P11 — Statistik perdagangan

Trade Summary berada di bagian bawah Performance. Fitur ini membantu pengguna mengevaluasi pola hasil: seberapa sering transaksi menghasilkan keuntungan, seberapa besar keuntungan atau kerugiannya, dan saham mana yang berkontribusi.

| Subfitur | Kemampuan dan narasi |
|---|---|
| Periode evaluasi | Menyediakan dropdown; Month to Date terlihat. Pilihan lainnya belum dibuka. |
| Trades, Wins, Losses | Menampilkan jumlah trades serta pemisahan hasil melalui gauge dan angka. Definisi penghitungan trade belum diverifikasi. |
| Win Rate | Menampilkan persentase kemenangan sebagai ringkasan frekuensi hasil positif. Penanganan hasil nol belum diketahui. |
| Profit Factor | Menampilkan metrik berlabel Profit Factor; rumus aplikasi belum diverifikasi. |
| Total Transaction Value | Menampilkan agregat nilai transaksi. Komponen buy/sell/biaya belum dikonfirmasi. |
| Total Orders | Menampilkan jumlah order. Tidak boleh disamakan dengan jumlah trades tanpa validasi. |
| Statistik Profit | Menampilkan Max Profit, Max Profit %, dan Avg. Profit. |
| Statistik Loss | Menampilkan Max Loss, Max Loss %, dan Avg. Loss. |
| Peringkat saham | Menampilkan tabel Code, Trades, dan P&L; dropdown terlihat berlabel Top Gainer (Rp). Opsi peringkat lain belum diperiksa. |
| Grafik realized | Menampilkan perkembangan hasil terealisasi; judul yang terlihat adalah Total Realized Loss. |
| Rincian realized | Menampilkan Total Stocks Realized Loss, Realized Gain, Realized Loss, dan Total Dividend Received. |

Seluruh komponen **diamati** pada periode aktif, tetapi interaksi filter dan formula belum diuji. Saat implementasi, keadaan untung, rugi, tanpa transaksi, dan hasil nol perlu dirancang sebagai kebutuhan replika; tampilan semua keadaan itu belum diperoleh dari aplikasi asli.

## P12 — Akses pengelolaan dana

Deposit dan Withdraw terlihat di sisi kanan ringkasan Stocks. Penempatannya memungkinkan pengguna mengakses tindakan dana ketika sedang membaca kondisi akun. Pengamatan hanya memastikan kedua tombol ada; tujuan layar, rekening, validasi, biaya, batas nominal, dan langkah konfirmasi belum diperiksa. Tidak ada tindakan dana yang dijalankan.

## Narasi alur penggunaan menyeluruh

**Memeriksa kondisi portfolio.** Pengguna membuka Portfolio → Stocks, membaca ringkasan akun, lalu memindai tabel saham. Harga pasar dan P&L per posisi membantu menentukan saham mana yang perlu diperiksa lebih jauh. Melalui menu baris, pengguna membuka Portfolio Detail untuk melihat lot tersedia dan bobot posisi.

**Menelusuri asal posisi.** Dari Portfolio Detail, pengguna memilih See All pada Riwayat Transaksi. Dialog berikutnya menjaga konteks simbol dan menampilkan transaksi historis. Pilihan periode tersedia untuk mempersempit pemeriksaan; penerapannya belum diuji.

**Meninjau aktivitas dan hasil akun.** Pengguna beralih ke History → All untuk membaca transaksi dan biaya lintas saham. Kemudian Realized memberikan perspektif hasil yang telah terealisasi, termasuk subtotal bulanan. Perpindahan kedua tampilan ini telah diamati.

**Mengevaluasi performa.** Pengguna membuka Performance, membaca grafik equity dan return versus IHSG, lalu melihat konsentrasi di Portfolio Allocation. Dengan menggulir ke bawah, pengguna membaca Trade Summary dan kontribusi hasil per saham. Rangkaian tampilan ini telah diamati, sedangkan efek pilihan periode dan mode belum diuji.

**Memantau instruksi transaksi.** Panel Order menyediakan pencarian, refresh, dan filter untuk mengorganisasi order. Dalam sesi pengamatan, daftar kosong sehingga narasi setelah pemilihan order belum dapat diverifikasi.

## Batas cakupan dan langkah replikasi

Peta ini lebih lengkap secara struktur dibanding daftar layar, tetapi belum merupakan verifikasi seluruh kemampuan Portfolio. Bagian yang perlu pengamatan lanjutan: Bonds, All Portfolio, Exercise, order terisi, formulir order bersyarat, sorting, pencarian, seluruh filter, tooltip definisi metrik, resize desktop, serta kondisi loading/error/offline.

Prioritas implementasi yang disarankan: (1) P01–P04 untuk membaca kepemilikan; (2) P07–P08 untuk riwayat dan hasil; (3) P06 dengan order simulasi; (4) P09–P11 untuk evaluasi; kemudian tujuan menu lintas fitur dan alur dana. Urutan ini merupakan usulan pembangunan, bukan perilaku aplikasi yang diamati.

Kriteria dasar replika: konteks simbol tetap terjaga, uang dan persentase mempunyai field terpisah, lot mendukung pecahan, potensi P&L berbeda dari realized P&L, entri biaya tidak diperlakukan sebagai transaksi saham biasa, dan kontrol yang belum diverifikasi tidak diklaim sudah identik dengan Stockbit.

## Pembaruan observasi — 29 September 2026

Bagian ini memperbarui status bukti pada baseline 25 September di atas. Bila baseline menyebut fitur belum diperiksa, gunakan hasil terbaru di bagian ini untuk subfitur yang sama. Pengamatan dilakukan langsung pada Stockbit desktop. Angka saldo, nilai posisi, dan riwayat pribadi tidak disalin. Tidak ada transaksi atau perubahan pengaturan akun yang dilakukan.

### Peta tambahan fitur dan kemampuan

| ID | Fitur utama | Subfitur | Kemampuan dan hasil interaksi | Status terbaru |
|---|---|---|---|---|
| P01.01 | Navigasi portfolio | Stocks | Membuka ringkasan akun, tabel kepemilikan, dan panel Order/History. Struktur utama tetap sesuai baseline. | Diamati kembali |
| P01.02 | Navigasi portfolio | Bonds | Membuka konteks portfolio obligasi dengan ringkasan dan kondisi kepemilikan kosong. | Diamati: keadaan kosong |
| P01.03 | Navigasi portfolio | All Portfolio | Membuka tabel gabungan dan panel Order/History; kolom jumlah berlabel Qty. | Diamati pada akun tanpa obligasi |
| P06.01 | Pemantauan order | Exercise | Menampilkan subtab riwayat exercise dengan empty state tersendiri. | Diamati: keadaan kosong |
| P09.01 | Perkembangan investasi | Monthly | Mengubah baris Total Equity Return dari tanggal harian menjadi periode bulanan. | Interaksi dan hasil diamati |
| P09.02 | Perkembangan investasi | Periode Monthly | Setelah memilih Monthly, dropdown menampilkan Last 1 Year; sebelumnya Daily menampilkan Last 1 Month. | Perubahan label diamati |
| P10.01 | Alokasi portfolio | Sub-Sector | Mengganti daftar saham menjadi kelompok subsektor dengan nilai, persentase, dan bar alokasi. | Interaksi dan hasil diamati |
| P10.02 | Alokasi portfolio | Rincian subsektor | Membuka anggota kelompok di bawah subsektor yang dipilih. | Interaksi dan hasil diamati |

### P01.02 — Bonds: konteks aset dan keadaan kosong

Pengguna memilih Bonds dari tab atas Portfolio. Ringkasan tetap memuat Trading Balance, Invested, Open, P&L, dan Total Equity. Tombol Deposit serta Withdraw tetap tersedia. Pada akun yang diperiksa, bagian Invested, Open, dan P&L pada konteks Bonds menunjukkan keadaan tanpa investasi obligasi, sementara saldo tetap ditampilkan.

Bagian kepemilikan kiri berubah menjadi ilustrasi dengan judul **Your Portfolio is Empty**, penjelasan **Browse your favorite stocks and start investing.**, dan tombol **Discover Now**. Walaupun tab aktif adalah Bonds, teks penjelasannya menyebut stocks; ini dicatat sesuai layar, bukan diperbaiki menjadi klaim tentang obligasi. Panel kanan tetap memperlihatkan Order/History dan kondisi order kosong.

**Kemampuan:** pengguna dapat membedakan konteks aset walaupun belum mempunyai kepemilikan, membaca ringkasan, dan melihat pintu masuk penemuan instrumen. **Bukti:** perpindahan tab, ringkasan, dan empty state sudah terlihat. **Batas:** Discover Now belum diklik; tujuan navigasinya tidak diketahui. Tabel obligasi terisi, unit kuantitas, accrued interest, kupon, jatuh tempo, serta detail obligasi belum dapat dipetakan dari keadaan kosong ini.

**Implikasi replikasi:** keadaan tanpa aset tidak boleh dianggap sama dengan gagal memuat data. Gunakan konteks aset yang benar pada copy empty state. Rekomendasi copy tersebut adalah usulan implementasi, bukan perilaku asli yang sudah diterapkan.

### P01.03 — All Portfolio: tabel gabungan

Memilih All Portfolio mengembalikan daftar kepemilikan yang terisi pada akun saat ini. Tabel menampilkan Symbol, Current Price, Avg Price, **Qty**, Market Value, Invested, P&L, dan %. Pada tab Stocks, label yang diamati adalah **Bal Lot**. Perbedaan label ini perlu dipertahankan dalam pemetaan walaupun angka saham yang terlihat dapat sama.

Ringkasan dan panel Order/History tetap tersedia. Badge status instrumen dan lot pecahan juga terlihat pada konteks ini. Karena akun tidak mempunyai obligasi, pengamatan ini membuktikan bentuk All Portfolio untuk keadaan tersebut, bukan cara mencampur saham dan obligasi dalam satu tabel.

**Kemampuan:** pengguna membaca kepemilikan dalam satu konteks agregat. **Batas:** unit Qty untuk setiap jenis aset, pengelompokan lintas aset, sorting campuran, dan formula total masih belum terverifikasi. Jangan menganggap Qty selalu lot atau selalu jumlah lembar.

**Implikasi replikasi:** simpan nilai kuantitas bersama jenis instrumen dan satuannya. Label tampilan perlu mengikuti konteks, sementara rumus agregasi uang tetap membutuhkan definisi terpisah.

### P06.01 — Exercise: riwayat dengan keadaan tersendiri

Pada All Portfolio → Order, pengguna memilih Exercise. Subtab tersebut menjadi aktif dan panel kanan memperlihatkan ilustrasi dengan judul **Your Exercise History Is Empty**, diikuti penjelasan bahwa belum ada riwayat.

Pada keadaan yang terlihat, baris pencarian simbol, refresh, dan filter yang sebelumnya tersedia pada Order tidak terlihat pada Exercise. Tabel kepemilikan di kiri tetap berada pada konteks All Portfolio.

**Kemampuan:** pengguna dapat mengakses riwayat exercise secara terpisah dari order biasa tanpa meninggalkan daftar kepemilikan. **Bukti:** navigasi dan empty state sudah diuji. **Batas:** tidak ada entri exercise, sehingga kolom, detail, status, dan tindakan lanjutan belum diketahui. Tidak ada exercise dijalankan untuk mengisi data.

**Implikasi replikasi:** sediakan state dan pesan kosong berbeda untuk Order dan Exercise. Jangan menyalin struktur baris order ke exercise tanpa bukti atau rancangan eksplisit.

### P09.01–P09.02 — Total Equity Return: Daily ke Monthly

Pengguna membuka Performance, kemudian memilih Monthly pada Total Equity Return. Sebelum perpindahan, tabel berisi tanggal harian dan dropdown menunjukkan Last 1 Month. Setelah perpindahan, tabel berisi periode bulanan seperti bulan/tahun, dengan kolom Date, Equity, dan P&L tetap dipertahankan. Dropdown menunjukkan Last 1 Year.

**Kemampuan:** pengguna beralih dari pemeriksaan perubahan harian ke gambaran bulanan tanpa membuka halaman lain. Nominal equity serta P&L nominal/persentase tetap menjadi informasi utama.

**Bukti:** perpindahan tab aktif, perubahan granularitas baris, dan label periode telah diamati. **Batas:** pengamatan tidak membuktikan apakah Last 1 Year merupakan default universal atau preferensi mode yang diingat. Rumus return bulanan, perlakuan arus dana, penggunaan equity akhir bulan, dan perhitungan bulan berjalan belum dijelaskan oleh UI yang diperiksa.

**Implikasi replikasi:** granularitas dan rentang waktu perlu dimodelkan sebagai dua atribut berbeda. Perubahan mode bisa disertai perubahan rentang, tetapi aturan pastinya harus ditentukan atau diverifikasi sebelum menyatakan replika identik.

### P10.01 — Alokasi menurut subsektor

Pengguna memilih Sub-Sector pada Portfolio Allocation. Donut chart tetap tersedia, tetapi keterangan jumlah di tengah berubah dari jumlah saham menjadi jumlah subsektor. Daftar bawahnya menampilkan nama kelompok, nilai uang, persentase, bar distribusi, dan kontrol untuk memperluas masing-masing kelompok.

**Kemampuan:** pengguna membaca konsentrasi investasi berdasarkan kelompok bisnis, bukan hanya simbol individual. Ini melengkapi mode Stocks tanpa harus meninggalkan Performance.

**Bukti:** perpindahan mode dan hasil tampilannya sudah diuji. **Batas:** sumber taksonomi subsektor, penanganan instrumen yang belum diklasifikasikan, dan denominator persentase belum diverifikasi. Total yang ditampilkan tidak otomatis membuktikan perlakuan kas atau aset non-saham.

### P10.02 — Menelusuri saham anggota subsektor

Kontrol perluasan pada satu subsektor dibuka. Daftar saham anggota muncul di bawah baris kelompok, disertai logo/simbol, nilai uang, dan persentase. Baris kelompok tetap terlihat sebagai induk. Panel mempunyai area gulir untuk konten yang melampaui tinggi panel.

**Kemampuan:** pengguna bergerak dari konsentrasi tingkat subsektor ke kontribusi posisi individual dalam konteks yang sama. Ia dapat memahami saham mana yang membentuk bobot suatu kelompok.

**Bukti:** satu kelompok berhasil diperluas dan anggota terlihat. **Batas:** collapse kembali, beberapa kelompok terbuka sekaligus, klik anggota menuju detail, dan dasar persen pada anggota belum diuji. Jangan menganggap persentase anggota selalu relatif terhadap kelompok; denominator belum dipastikan.

### Narasi alur yang kini terverifikasi

**Membandingkan konteks aset.** Pengguna membuka Stocks untuk membaca saham, beralih ke Bonds dan mendapatkan penjelasan bahwa belum ada kepemilikan, lalu memilih All Portfolio untuk kembali ke konteks agregat. Pergantian tersebut mempertahankan struktur umum ringkasan dan panel order, tetapi keadaan isi serta label kuantitas dapat berbeda.

**Memeriksa exercise.** Dari All Portfolio, pengguna memilih Exercise di panel Order. Aplikasi menampilkan riwayat exercise tersendiri dengan pesan kosong. Pengguna tetap dapat melihat kepemilikan di sebelah kiri; tidak ada transaksi yang harus dibuat untuk membuka fitur ini.

**Menganalisis waktu dan konsentrasi.** Pengguna membuka Performance, mengganti Daily ke Monthly untuk membaca hasil per bulan, lalu memilih Sub-Sector pada panel alokasi. Memperluas satu kelompok memperlihatkan saham anggota sehingga evaluasi dapat berlanjut dari perubahan nilai sepanjang waktu ke komposisi kepemilikan.

### Pembaruan batas cakupan

Bonds kosong, All Portfolio tanpa obligasi, Exercise kosong, Monthly, Sub-Sector, dan perluasan satu kelompok kini telah diamati. Bagian ini menggantikan penanda belum diperiksa untuk konteks tersebut pada baseline. Cakupan yang tetap terbuka mencakup portfolio obligasi terisi, data exercise terisi, seluruh filter periode, pencarian dan sorting, definisi/rumus metrik, rincian formulir Amend/Cancel, serta loading/error/offline. Order terisi dan detail order kini dipetakan pada pembaruan berikutnya. Skill terpasang tidak diubah; pembaruan hanya berada pada dokumen hasil mapping.

## Pembaruan observasi Order terisi — 29 September 2026

Sesi lanjutan berhasil menemukan panel Order dengan beberapa entri. Ini memperbarui bagian P06 yang sebelumnya hanya memiliki bukti empty state. Pemeriksaan bersifat baca saja: menu dan detail dibuka, sedangkan Amend Order dan Cancel Order tidak dijalankan.

### Peta tambahan Order

| ID | Fitur utama | Subfitur | Kemampuan dan hasil interaksi | Status terbaru |
|---|---|---|---|---|
| P06.02 | Daftar order | Kolom order | Membaca Action, Qty, Price, Amount, Expiry, dan Status untuk setiap instruksi. | Diamati |
| P06.03 | Daftar order | Arah transaksi | Buy ditampilkan hijau dan Sell merah bersama simbol saham. | Diamati |
| P06.04 | Daftar order | Status | Open, Match, dan Amended terlihat pada daftar yang sama. | Diamati |
| P06.05 | Tindakan order | Menu order Open | Menawarkan Amend Order, Cancel Order, Order Detail, dan My Order Queue. | Menu diamati; mutasi tidak dijalankan |
| P06.06 | Tindakan order | Menu order Match | Menawarkan Order Detail dan My Order Queue tanpa Amend/Cancel. | Menu diamati |
| P06.07 | Detail order | Sell Order Open | Menampilkan parameter instruksi, identitas bursa, waktu, hasil eksekusi kosong, dan posisi tersedia. | Diamati |
| P06.08 | Detail order | Buy Order Match | Menampilkan parameter instruksi serta rincian transaksi selesai, biaya, dan trading balance. | Diamati |

### P06.02–P06.04 — Struktur daftar order

Panel kanan pada Portfolio → Stocks → Order menampilkan tabel dengan kolom **Action, Qty, Price, Amount, Expiry,** dan **Status**. Action menggabungkan arah transaksi dengan simbol: Buy menggunakan warna hijau dan Sell menggunakan warna merah. Setiap baris mempunyai menu tiga titik.

Status yang terlihat dalam satu sesi adalah **Open, Match,** dan **Amended**. Expiry pada baris yang diamati ditulis **Day**. Data ini membuktikan bahwa daftar menggabungkan order dengan beberapa tahap siklus hidup, tetapi tidak membuktikan seluruh transisi status atau arti waktu tiap status.

**Kemampuan:** pengguna dapat membandingkan instruksi beli/jual, kuantitas, harga, nilai, masa berlaku, dan status tanpa membuka detail. **Batas:** Waiting, Active, Pending, Ready, Partial, Withdrawn, dan Rejected sebelumnya terlihat sebagai opsi filter tetapi belum muncul sebagai baris nyata. Amount tidak boleh diasumsikan selalu sama dengan Qty × Price setelah biaya tanpa definisi produk.

### P06.05–P06.06 — Menu tindakan berdasarkan status

Menu tiga titik pada order berstatus Open berisi **Amend Order, Cancel Order, Order Detail,** dan **My Order Queue**. Menu pada order berstatus Match hanya menampilkan **Order Detail** dan **My Order Queue**.

Perbedaan ini menunjukkan bahwa tindakan yang tersedia mengikuti keadaan order. Pengguna dapat meninjau order selesai, sedangkan order yang masih terbuka mempunyai akses ke perubahan atau pembatalan. Pemeriksaan berhenti pada daftar menu; tidak ada amend maupun cancel yang dijalankan.

**Implikasi replikasi:** action availability perlu diturunkan dari status dan hak akses, bukan sekadar ditampilkan sama untuk semua baris. Matriks lengkap status-ke-tindakan tetap memerlukan verifikasi lebih lanjut.

### P06.07 — Order Detail untuk Sell Order berstatus Open

Order Detail membuka dialog di tengah layar dengan backdrop. Header memuat logo, simbol, nama perusahaan, badge bursa, harga terkini, dan perubahan harga. Bagian **Sell Order** menampilkan:

- Status: Open.
- Order Type: Limit Order.
- Expiry: Good For Day.
- Lot dan Price.
- Proceeds (Net Fee).
- IDX Order ID dan Order Time.

Bagian **Sell Done** tetap tersedia tetapi field Match Time, Price, Lot, Proceeds, Broker Fee, Exchange Fee, dan Proceeds (Net Fee) berisi tanda pisah karena order belum selesai. Bagian **In My Portfolio** menampilkan Available Lot untuk simbol tersebut. Tombol bawah menyediakan Cancel Order dan Amend.

**Kemampuan:** pengguna membedakan instruksi yang dikirim, estimasi hasil bersih, identitas order bursa, dan eksekusi aktual. **Batas:** rumus Proceeds (Net Fee), perilaku tautan IDX Order ID, validasi amend, dan konfirmasi cancel belum diperiksa.

### P06.08 — Order Detail untuk Buy Order berstatus Match

Dialog order selesai menggunakan struktur yang sama, tetapi bagian **Buy Order** menampilkan Status Match, Limit Order, Good For Day, Lot, Price, **Investment (Plus Fee),** IDX Order ID, dan Order Time.

Bagian **Buy Done** terisi dengan Match Time, Price, Lot, Investment, Broker Fee, Exchange Fee, dan Investment (Plus Fee). Bagian bawah **In My Portfolio** menampilkan Trading Balance. Dialog tidak menampilkan tombol Amend atau Cancel pada keadaan yang diperiksa.

**Kemampuan:** pengguna merekonsiliasi instruksi beli dengan hasil transaksi serta komponen biaya. Perbedaan label Buy/Sell penting: pembelian memakai Investment (Plus Fee), sedangkan penjualan memakai Proceeds (Net Fee).

**Batas:** satu contoh Match tidak membuktikan perilaku partial match, beberapa fill, pembulatan biaya, settlement, atau perubahan balance secara real-time.

### Narasi alur order yang kini terverifikasi

Pengguna membuka Portfolio → Stocks dan melihat daftar order di panel kanan. Baris ringkas cukup untuk memindai aksi, jumlah, harga, nilai, expiry, dan status. Pada order Open, menu menyediakan Amend/Cancel serta akses detail dan antrean. Pengguna memilih Order Detail untuk melihat parameter asli dan bagian eksekusi yang masih kosong. Pada order Match, menu tidak lagi menawarkan Amend/Cancel; Order Detail memperlihatkan waktu match dan rincian biaya yang telah terisi.

### Implikasi model data order

Ini rekomendasi untuk replika, bukan klaim struktur internal Stockbit:

- Pisahkan `orderStatus`, `orderType`, `expiry`, `side`, `orderTime`, dan `exchangeOrderId`.
- Modelkan instruksi order dan hasil eksekusi sebagai kelompok data berbeda; hasil dapat kosong saat Open.
- Dukung terminology sisi transaksi: `investmentPlusFee` untuk Buy dan `proceedsNetFee` untuk Sell.
- Simpan Broker Fee dan Exchange Fee secara terpisah dari nilai bruto.
- Tentukan action availability berdasarkan status. Jangan izinkan Amend/Cancel pada status final tanpa aturan eksplisit.
- Siapkan model untuk lebih dari satu fill walaupun UI yang diamati hanya memperlihatkan satu kelompok Done.

### Batas cakupan Order setelah pembaruan

Struktur daftar, status Open/Match/Amended, menu Open/Match, serta detail Buy Match dan Sell Open kini telah diamati. Yang tetap terbuka adalah Partial dan status lain sebagai data nyata, detail Amended, My Order Queue, pencarian simbol, hasil penerapan filter, alur Amend, konfirmasi Cancel, multi-fill, settlement, dan keadaan error/offline.
