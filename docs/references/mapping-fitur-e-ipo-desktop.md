# Mapping Fitur E-IPO — Stockbit Desktop

Tanggal observasi: 30 September 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi daftar saham E-IPO, pengelompokan status penawaran, detail emiten historis, timeline IPO, profil perusahaan, prospektus, underwriter, ranking underwriter, dan performa saham setelah IPO.

Dokumen ini disusun untuk perencanaan replikasi produk. Saldo akun, identitas pribadi, dan nilai spesifik milik pengguna tidak disalin. Tidak ada pemesanan IPO, perubahan pesanan, pembayaran, pembukaan dokumen eksternal, atau transaksi saham yang dilakukan. Pada saat observasi, tab Ongoing dan Upcoming tidak memiliki emiten sehingga alur order aktif tidak dapat diperiksa.

**Status bukti:**

- **Diamati:** layar, isi, atau hasil perpindahan sudah terlihat langsung.
- **Kontrol terlihat:** tombol atau opsi tersedia, tetapi hasil akhirnya tidak dijalankan.
- **Belum diperiksa:** belum ada bukti detail yang cukup.
- **Inferensi:** kesimpulan desain dari struktur UI yang perlu divalidasi pada penawaran aktif.
- **Rekomendasi:** usulan untuk replika, bukan klaim tentang implementasi internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| EI01 | Workspace E-IPO | Mode Saham E-IPO dan Underwriters | Berpindah antara penawaran emiten dan rekam jejak penjamin emisi |
| EI02 | Cash on Hand | Ringkasan dana akun | Memahami dana yang tersedia sebelum berpartisipasi |
| EI03 | Status penawaran | Ongoing, Upcoming, Past | Menjelajah IPO berdasarkan fase waktu |
| EI04 | Daftar emiten | Logo, simbol, Syariah, harga, perusahaan, tanggal IPO | Memindai penawaran dan memilih emiten |
| EI05 | Detail emiten | Identitas, Unboxing, About, metadata perusahaan | Mempelajari perusahaan sebelum membuka dokumen atau saham |
| EI06 | Timeline IPO | Penawaran Awal, Penawaran Umum, Penjatahan, Distribusi, IPO | Memahami urutan, tanggal, harga, dan status proses |
| EI07 | Prospektus | Prospektus dan Ringkasan Prospektus | Membuka dokumen resmi penawaran |
| EI08 | Pihak transaksi | Admin Partisipan dan Penjamin Emisi | Mengetahui sekuritas yang menangani proses IPO |
| EI09 | Detail saham | Lihat Detail E-IPO menuju workspace saham | Melanjutkan riset ke chart, financials, order book, dan data saham |
| EI10 | Underwriter discovery | Search, ranking, top underwriter | Membandingkan underwriter berdasarkan aktivitas dan hasil historis |
| EI11 | Statistik underwriter | Total IPOs, dana dihimpun, Win Rate 1D, Avg Gain | Menilai rekam jejak agregat penjamin emisi |
| EI12 | Riwayat IPO underwriter | ARA streak, return 1D–20D, since IPO, IPO/last price | Memeriksa performa setiap emiten yang pernah ditangani |
| EI13 | Refresh data | Kontrol refresh underwriter | Memuat ulang statistik dan tabel performa |
| EI14 | Empty state | Tidak ada saham E-IPO | Menjelaskan kondisi tanpa penawaran aktif atau mendatang |

## EI01 — Struktur workspace E-IPO

E-IPO dibuka melalui sidebar kiri dan tampil sebagai tab workspace. Layout utama menggunakan dua panel:

1. Panel kiri berisi mode produk, ringkasan dana, tab fase, dan daftar emiten atau underwriter.
2. Panel kanan berisi detail item yang dipilih.

Dropdown di kiri atas menyediakan dua mode:

- **Saham e-IPO** — perusahaan yang sedang, akan, atau sudah IPO.
- **Underwriters** — daftar penjamin emisi yang menangani IPO.

Tombol **Lihat Underwriters** pada mode Saham E-IPO menjadi jalan pintas ke mode kedua.

| Subfitur | Perilaku | Bukti |
|---|---|---|
| Product switcher | Mengganti keseluruhan katalog dan detail antara emiten dan underwriter. | Diamati |
| Master-detail | Pilihan di kiri menentukan detail di kanan. | Diamati |
| Workspace tab | Detail saham dapat terbuka sebagai tab baru tanpa menutup E-IPO. | Diamati |
| Split layout | Daftar dan detail dapat dibaca bersamaan. | Diamati |

**Implikasi replikasi:** pertahankan state terpisah untuk mode, fase aktif, item terpilih, scroll daftar, dan scroll detail. Ketika pengguna kembali dari tab saham, konteks emiten E-IPO harus tetap tersedia.

## EI02 — Cash on Hand

Panel ringkasan **Cash on Hand** berada di bagian atas katalog. Komponen menampilkan nominal rupiah dana akun.

Kemampuan yang diindikasikan:

- memberi konteks kemampuan dana sebelum pemesanan;
- mengurangi perpindahan ke Portfolio hanya untuk melihat kas;
- menjadi dasar validasi kemampuan order saat penawaran aktif.

**Status:** komponen dan format saldo diamati. Nominal pengguna tidak disalin ke dokumen. Hubungan dengan buying power, saldo RDN, reserved cash, settlement, top up, dan validasi order belum diperiksa.

**Implikasi replikasi:** tampilkan sumber saldo dan waktu pembaruannya. Pada alur order, bedakan cash available, cash reserved untuk order IPO, serta saldo yang belum settled.

## EI03 — Fase Ongoing, Upcoming, dan Past

Mode Saham E-IPO mempunyai tiga tab.

| Tab | Tujuan | Hasil observasi |
|---|---|---|
| Ongoing | Penawaran yang sedang dapat dipelajari atau diikuti | Empty state |
| Upcoming | Penawaran yang akan datang | Empty state |
| Past | Emiten yang proses IPO-nya telah selesai | Daftar historis tersedia |

Empty state menampilkan ilustrasi, judul **Belum Ada Saham e-IPO**, dan penjelasan bahwa perusahaan yang akan melantai di Bursa Efek akan ditampilkan di area tersebut.

Karena Ongoing dan Upcoming kosong, tidak ada tombol order aktif, input harga/lot, konfirmasi risiko, perubahan pesanan, penjatahan pengguna, atau status pembayaran yang dapat diamati.

**Implikasi replikasi:** fase sebaiknya dihitung dari milestone dan waktu server, bukan status manual tunggal. Perubahan tanggal regulator harus dapat memperbarui fase tanpa membuat entitas baru.

## EI04 — Kartu daftar emiten

Tab Past menampilkan kartu vertikal. Struktur yang terlihat:

- logo perusahaan;
- simbol saham;
- badge **Syariah** pada emiten tertentu;
- harga IPO di sisi kanan;
- nama perusahaan;
- label jenis penawaran **IPO**;
- tanggal pencatatan.

Daftar dapat digulir dan mempertahankan detail emiten terpilih di panel kanan. Kartu pertama aktif secara visual saat observasi.

| Kemampuan | Perilaku | Bukti |
|---|---|---|
| Quick scan | Membandingkan simbol, harga, dan tanggal tanpa membuka detail. | Diamati |
| Syariah marker | Menandai klasifikasi syariah langsung pada kartu. | Diamati |
| Selection | Klik kartu mengganti detail di panel kanan. | Struktur diamati; beberapa kartu terlihat |
| History browsing | Daftar memuat emiten dari beberapa tanggal dan periode. | Diamati |

**Batas:** search, sort, filter Syariah, filter tahun, pagination, delisted/cancelled offering, dan penawaran non-IPO belum diperiksa.

## EI05 — Header dan konten detail emiten

Panel detail emiten historis memuat:

- logo;
- simbol saham;
- nama perusahaan;
- CTA edukasi **Unboxing [symbol]**;
- subteks untuk mempelajari prospek IPO;
- timeline proses;
- bagian **Tentang [symbol]**;
- tombol **Lihat Detail E-IPO**.

Narasi Tentang perusahaan menjelaskan sejarah, perubahan nama, bidang kegiatan, model usaha, awal operasi komersial, dan domisili.

**Unboxing** tampak sebagai konten edukasi terpisah dengan ikon play dan chevron. Kontrol terlihat tetapi tidak dibuka, sehingga format video, artikel, akses premium, dan disclaimer belum diketahui.

## EI06 — Timeline proses IPO

Detail emiten menampilkan timeline vertikal lima tahap:

1. **Penawaran Awal** — rentang harga dan rentang tanggal.
2. **Penawaran Umum** — harga final dan rentang tanggal.
3. **Penjatahan Efek** — status selesai dan tanggal.
4. **Distribusi Saham** — status selesai dan tanggal.
5. **IPO** — tanggal pencatatan di bursa.

Tahap yang selesai memakai indikator hijau dan checkmark. Tahap IPO memiliki ikon perayaan. Struktur ini membantu pengguna memahami hubungan antara bookbuilding, penawaran final, alokasi, distribusi, dan listing.

| Data timeline | Kebutuhan replikasi |
|---|---|
| Stage type | Enum yang stabil dan berurutan |
| Start/end time | Zona waktu bursa serta waktu cutoff |
| Price mode | Range untuk awal, nilai final untuk umum |
| Status | Upcoming, active, completed, delayed, cancelled |
| Revision | Alasan dan timestamp bila jadwal atau harga berubah |

**Batas:** waktu intraday, countdown, perubahan jadwal, penundaan, pembatalan, oversubscription, dan hari libur belum diperiksa.

## EI07 — Profil dan metadata perusahaan

Bagian detail lanjutan yang terdeteksi memuat pasangan label–nilai:

- Kode Saham.
- Sektor.
- Sub-Sektor.
- Bidang Usaha.
- Alamat.
- Website.
- Jumlah Saham yang Ditawarkan, ditampilkan dalam lot.
- Persentase Total Saham.
- Admin Partisipan.
- Penjamin Emisi.
- Prospektus.

Metadata menghubungkan penawaran dengan klasifikasi perusahaan dan pihak yang menangani transaksi. Website memberi jalur riset tambahan ke sumber perusahaan.

**Implikasi replikasi:** pisahkan issuer master data dari offering data. Alamat, sektor, dan website milik issuer, sementara jumlah ditawarkan, persentase, admin, underwriter, dan prospektus perlu diberi versi per offering.

## EI08 — Prospektus dan dokumen

Bagian Prospektus menyediakan dua kontrol:

- **Prospektus**.
- **Ringkasan Prospektus**.

Dokumen tidak dibuka dalam observasi. Belum diketahui apakah aplikasi memakai PDF viewer internal, tab baru, browser eksternal, atau download.

**Kebutuhan replikasi:**

- nama dan tipe dokumen;
- versi dan tanggal publikasi;
- sumber resmi;
- ukuran file dan status download;
- checksum atau identifier dokumen;
- revised/superseded state;
- loading, error, dan retry;
- disclosure bahwa ringkasan tidak menggantikan prospektus penuh.

## EI09 — Admin Partisipan dan Penjamin Emisi

Admin Partisipan dan Penjamin Emisi ditampilkan sebagai entitas sekuritas dengan kode broker dan nama perusahaan. Keduanya dapat muncul sebagai tombol yang dapat dibuka.

**Kemampuan:** pengguna mengetahui siapa yang mengadministrasikan partisipasi serta pihak yang menjamin emisi. **Bukti:** label dan tombol entitas diamati. **Batas:** detail yang dibuka, multiple underwriter, lead versus co-underwriter, porsi penjaminan, dan sindikasi belum diperiksa.

**Implikasi replikasi:** jangan menyatukan kedua peran. Modelkan role secara eksplisit karena satu sekuritas dapat memiliki beberapa peran dan satu offering dapat memiliki beberapa penjamin.

## EI10 — Lihat Detail E-IPO dan transisi ke halaman saham

Pada emiten historis, tombol **Lihat Detail E-IPO** membuka tab workspace saham dengan simbol terkait. Halaman tujuan menyediakan konteks pasar umum seperti:

- chart;
- Key Stats;
- Analysis;
- Financials;
- Comparison;
- Seasonality;
- Corporate Action;
- Insider;
- Profile;
- Stream;
- quote dan order book;
- Running Trade;
- tombol Buy.

Dalam kondisi historis, CTA berfungsi sebagai jembatan dari riset pra-listing menuju analisis saham setelah tercatat.

**Catatan keamanan observasi:** tombol Buy tidak digunakan dan tidak ada transaksi dilakukan.

## EI11 — Mode Underwriters

Mode Underwriters mengganti panel kiri menjadi search dan ranking. Setiap kartu underwriter memuat:

- kode broker;
- nama sekuritas;
- nomor ranking;
- label Top Underwriter pada posisi teratas;
- Total IPOs;
- total dana yang dihimpun;
- Win Rate 1D dalam persen dan bentuk numerator/denominator;
- Avg Gain First-day.

Search tersedia di atas daftar. Daftar panjang dapat digulir dan berisi banyak underwriter.

| Metrik | Arti tampilan yang dapat diamati |
|---|---|
| Total IPOs | Jumlah penawaran yang masuk ke statistik underwriter |
| Amount raised | Akumulasi nilai dana dalam satuan B/T |
| Win Rate 1D | Persentase IPO dengan hasil positif pada hari pertama |
| X of Y | Jumlah kemenangan dibanding total observasi |
| Avg Gain | Rata-rata gain hari pertama |

**Batas:** periode perhitungan, treatment saham flat, corporate action, data outlier, penawaran bersama, bobot rata-rata, dan definisi amount raised belum dijelaskan pada layar yang diamati.

## EI12 — Detail dan riwayat underwriter

Panel kanan menampilkan underwriter terpilih. Ringkasan header memuat:

- nama sekuritas;
- **Avg ARA Streak**;
- Total IPOs dan total dana;
- Win Rate 1D beserta hitungan;
- Avg Gain First-day.

Di bawahnya terdapat tabel per emiten dengan kolom yang terlihat:

- Symbol.
- ARA.
- 1D.
- 3D.
- 5D.
- 10D.
- 15D.
- 20D.
- % Since IPO.
- IPO Price.
- Last Price.

Baris **Average** di bagian bawah merangkum ARA streak dan return pada setiap horizon. Warna hijau dan merah membedakan gain dan loss.

**Kemampuan pengguna:**

- membandingkan hasil awal dan jangka lebih panjang;
- melihat apakah performa hari pertama bertahan;
- memeriksa distribusi hasil per emiten, bukan hanya rata-rata;
- membandingkan harga IPO dengan harga terakhir;
- mengenali streak Auto Reject Atas secara agregat.

**Implikasi replikasi:** simpan return yang telah disesuaikan sesuai kebijakan corporate action dan gunakan kalender perdagangan untuk horizon D. Tampilkan formula Average dan jumlah sampel agar metrik tidak disalahartikan.

## EI13 — Refresh dan kebaruan data underwriter

Kontrol **Refresh underwriter data** tersedia pada mode Underwriters. Ini mengindikasikan statistik dapat diperbarui secara manual.

**Status:** kontrol terlihat tetapi tidak digunakan. Jadwal update otomatis, timestamp terakhir, loading, throttling, dan error belum diperiksa.

**Rekomendasi:** tampilkan `last updated`, state refreshing, serta perubahan terakhir. Gunakan snapshot terkoordinasi agar ringkasan, ranking, dan tabel detail dihitung dari dataset yang sama.

## EI14 — Status dan empty state

Ketika fase tidak memiliki emiten, kedua panel tidak dibiarkan kosong tanpa penjelasan. Empty state menampilkan:

- ilustrasi;
- judul bahwa belum ada saham E-IPO;
- teks bahwa saham perusahaan yang akan melantai akan ditampilkan di sana.

**Implikasi replikasi:** bedakan antara empty karena tidak ada penawaran, loading, masalah jaringan, belum memenuhi syarat akun, dan fitur tidak tersedia. Pesan dan tindakan lanjutan harus berbeda untuk setiap penyebab.

## Alur pengguna utama

### Alur A — Mempelajari IPO historis

1. Pengguna membuka E-IPO.
2. Pengguna memilih mode Saham E-IPO.
3. Pengguna membuka tab Past.
4. Pengguna memilih emiten dari daftar.
5. Pengguna membaca timeline dan Tentang perusahaan.
6. Pengguna meninjau sektor, jumlah saham, pihak penjamin, serta prospektus.
7. Pengguna memilih Lihat Detail E-IPO.
8. Aplikasi membuka halaman saham pada tab workspace baru.

Alur ini diamati hingga pembukaan halaman saham. Dokumen Prospektus dan Unboxing tidak dibuka.

### Alur B — Membandingkan underwriter

1. Pengguna membuka dropdown mode atau tombol Lihat Underwriters.
2. Pengguna memilih Underwriters.
3. Pengguna memindai ranking dan statistik pada panel kiri.
4. Pengguna mencari atau memilih sekuritas.
5. Panel kanan menampilkan ringkasan underwriter.
6. Pengguna membandingkan return tiap IPO pada 1D sampai 20D dan Since IPO.
7. Pengguna membaca baris Average.

Langkah 1–7 tersedia dan struktur hasil diamati. Search dengan query tidak dijalankan.

### Alur C — Berpartisipasi dalam IPO aktif

Alur berikut merupakan kebutuhan replikasi dan **belum diamati** karena tab Ongoing kosong:

1. Memilih IPO aktif.
2. Membaca prospektus dan disclosure.
3. Memeriksa harga/range serta periode order.
4. Memasukkan jumlah lot dan harga bila relevan.
5. Memeriksa estimasi dana dan cash available.
6. Mengonfirmasi pemesanan.
7. Memantau status order, penjatahan, refund, dan distribusi.

Tidak boleh menganggap field, validasi, atau urutan ini sama persis dengan Stockbit sebelum penawaran aktif diamati.

## Model state minimum untuk replika

| Area | State yang diperlukan |
|---|---|
| Workspace | mode, fase, selected entity, list/detail scroll, active tab |
| Offering | issuer ID, symbol, type, Syariah flag, price range/final, shares, percentage |
| Timeline | stage, start/end, status, revised time, notes |
| Issuer | company profile, sector, subsector, business, address, website |
| Documents | type, version, URL/source, published time, status |
| Participants | broker ID, role, lead flag, allocation/portion |
| Account summary | available cash, reserved cash, currency, as-of time |
| Underwriter aggregate | period, IPO count, amount, win rate, average gain, ARA streak |
| IPO performance | symbol, IPO price, last price, ARA, returns by horizon, adjustment policy |
| Order future | lot, price, amount, status, timestamps, allocation, refund, errors |

## Batas observasi dan pemeriksaan lanjutan

Hal berikut belum cukup terverifikasi:

- bentuk kartu dan CTA pada penawaran Ongoing atau Upcoming;
- eligibility akun untuk pemesanan;
- input harga, lot, jumlah maksimum/minimum, dan validasinya;
- order confirmation dan persetujuan disclosure;
- amend, cancel, expiry, rejection, serta duplicate order;
- reservasi dana, refund, dan penanganan saldo tidak cukup;
- status oversubscription dan hasil penjatahan pengguna;
- distribusi saham ke portfolio;
- notifikasi perubahan jadwal, harga, alokasi, dan listing;
- detail Unboxing;
- viewer Prospektus dan Ringkasan Prospektus;
- detail Admin Partisipan atau Penjamin Emisi;
- search dan sort daftar emiten;
- metodologi statistik underwriter;
- periode historis ranking underwriter;
- efek corporate action pada return Since IPO;
- filter rentang waktu, minimum sample, atau tipe penawaran;
- akses premium dan pembatasan akun.

## Prioritas replikasi

1. Bangun domain model issuer, offering, stage timeline, participant, dan document.
2. Buat workspace dua panel dengan mode Saham E-IPO dan Underwriters.
3. Implementasikan tab Ongoing, Upcoming, Past beserta empty/loading/error state.
4. Bangun detail emiten, timeline, metadata, dan document viewer yang dapat diaudit.
5. Tambahkan katalog dan detail underwriter dengan formula statistik transparan.
6. Integrasikan route ke halaman saham setelah listing.
7. Setelah alur aktif tervalidasi, bangun order lifecycle, reservasi dana, allocation, refund, dan notifikasi.
8. Tambahkan observability dan audit log untuk perubahan jadwal, dokumen, order, serta status dana.

Karena E-IPO menyentuh dana dan instruksi pemesanan, sumber data, timestamp, versi dokumen, idempotensi order, serta audit trail harus menjadi bagian inti desain, bukan tambahan setelah UI selesai.
