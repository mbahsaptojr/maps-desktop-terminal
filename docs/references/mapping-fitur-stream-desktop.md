# Mapping Fitur Stream — Stockbit Desktop

Tanggal observasi: 30 September 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi halaman utama Stream, feed komunitas, kategori konten, filter, pencarian, komposer post, berita, riset, laporan emiten, polling, prediksi harga, aktivitas insider, dan interaksi pada kartu konten.

Dokumen ini disusun sebagai dasar perencanaan replikasi. Isi post, identitas pengguna, simbol saham, dan angka pasar yang terlihat hanya digunakan untuk memahami struktur produk. Tidak ada post, komentar, reaction, vote, follow, order, atau perubahan akun yang dilakukan.

**Status bukti:**

- **Diamati:** layar, isi, atau hasil perpindahan sudah terlihat langsung.
- **Kontrol terlihat:** tombol atau opsi tersedia, tetapi hasil akhirnya tidak dijalankan.
- **Belum diperiksa:** belum ada bukti detail yang cukup.
- **Rekomendasi:** usulan untuk replika, bukan klaim tentang implementasi internal Stockbit.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| S01 | Workspace Stream | Navigasi Stream, News, Research, pencarian | Berpindah antara percakapan komunitas, berita, dan riset dalam satu workspace |
| S02 | Feed komunitas | Ideas, Reports, Predictions, Polling, Insider, Chart | Menjelajah konten investasi berdasarkan tipe dan tujuan |
| S03 | Filter feed | Trending, Followed, All, People, Watchlist | Menentukan sumber dan cakupan post yang ditampilkan |
| S04 | Kartu post | Identitas, waktu, status edit, teks, cashtag, mention, media, read more | Membaca konteks, isi, dan keterkaitan post dengan saham |
| S05 | Interaksi sosial | Reaction, like/dislike, komentar, preview balasan | Memberi respons dan mengikuti diskusi pada setiap post |
| S06 | Komposer post | Teks, media, attachment, emoji, GIF, polling, target price | Membuat post biasa atau konten terstruktur |
| S07 | Kontrol komentar | Everyone, followed accounts, mentioned accounts, only you | Mengatur siapa yang dapat berkomentar pada post baru |
| S08 | Polling | Pilihan jawaban, tambah pilihan, durasi, forever | Membuat dan mengikuti jajak pendapat berbatas waktu |
| S09 | Predictions | Saham, target price, durasi, bullish/bearish, agree/disagree | Mempublikasikan target harga dan mengukur respons komunitas |
| S10 | Reports | Dokumen emiten, kategori laporan, AI Summary | Membaca pengumuman emiten dan ringkasan isi |
| S11 | Insider | Investor, aksi, jumlah, kepemilikan, broker, tipe investor, sumber | Memantau transaksi orang dalam yang dipublikasikan |
| S12 | News | Headline, ringkasan, sumber, waktu, thumbnail | Menemukan berita pasar dan membuka artikel terkait |
| S13 | Research | Judul, penerbit, tanggal, thumbnail, detail Snips | Menelusuri riset dan membuka publikasi lengkap |

Stream bukan sekadar feed sosial tunggal. Halaman ini berfungsi sebagai hub konten investasi dengan tiga lapis navigasi: jenis sumber utama, kategori konten komunitas, dan filter distribusi. Sebuah replika perlu mempertahankan ketiga state tersebut secara terpisah.

## S01 — Workspace Stream

Stream dibuka dari sidebar kiri dan tampil sebagai tab workspace desktop. Area pusat memiliki kotak **Write a post** di bagian atas. Di bawahnya terdapat tiga konteks utama:

1. **Stream** untuk feed komunitas dan konten terstruktur.
2. **News** untuk artikel berita.
3. **Research** untuk publikasi riset.

Ikon pencarian berada di sisi kanan header. Saat dipilih pada konteks Stream, field **Search Stream** muncul tepat di bawah tab utama tanpa meninggalkan halaman.

| Subfitur | Kemampuan dan perilaku | Bukti |
|---|---|---|
| Navigasi utama | Mengganti isi pusat antara Stream, News, dan Research. | Diamati pada ketiga tab |
| Pencarian Stream | Membuka input pencarian inline di atas kategori feed. | Diamati; query tidak dimasukkan |
| Komposer persisten | Entry point Write a post tetap tersedia di atas tiga konteks. | Diamati |
| Workspace tab | Stream hidup berdampingan dengan tab Portfolio, Markets, dan detail konten. | Diamati |
| Ticker global | Ticker pasar tetap terlihat di bagian bawah aplikasi. | Diamati |

**Implikasi replikasi:** pisahkan `primaryContentType`, `streamCategory`, `audienceFilter`, dan `searchQuery`. Perubahan kategori tidak seharusnya menghapus draft komposer atau state tab lain.

## S02 — Kategori feed komunitas

Pada tab Stream terdapat enam kategori horizontal.

| Kategori | Struktur yang diamati | Kemampuan pengguna | Bukti |
|---|---|---|---|
| Ideas | Post bebas, teks panjang, media, cashtag, mention, Read more | Membaca opini, ide, dan percakapan komunitas | Diamati |
| Reports | Kartu dokumen emiten, simbol, judul, tipe laporan, AI Summary | Mengikuti keterbukaan informasi dan ringkasan dokumen | Diamati |
| Predictions | Kartu bullish/bearish, saham, target, harga awal, upside, durasi | Membandingkan proyeksi harga dan menyatakan agree/disagree | Diamati |
| Polling | Pertanyaan, pilihan jawaban, jumlah suara, sisa waktu | Mengikuti atau membuat jajak pendapat | Diamati |
| Insider | Data investor, action, shares traded, current/previous holding, broker, sumber | Membaca transaksi insider secara terstruktur | Diamati |
| Chart | Post edukasi/analisis dengan teks panjang dan gambar chart | Mengonsumsi analisis visual dan materi teknikal | Diamati |

Kategori mengubah bentuk data kartu, bukan hanya label. Reports, Predictions, Polling, dan Insider membutuhkan schema khusus; memodelkannya sebagai post teks dengan metadata bebas akan menyulitkan sorting, validasi, dan aksesibilitas.

## S03 — Filter sumber feed

Dropdown di sisi kanan kategori menampilkan pilihan berikut:

- **Trending**.
- **Followed**.
- **All**, terpilih saat observasi.
- **People**.
- **Watchlist**, dengan alur pemilihan tambahan.

Memilih Watchlist membuka modal **Filter**. Modal menampilkan bagian **Watchlist Selection**, indikator jumlah daftar yang dipilih, chip **All Watchlist**, chip Portfolio, chip untuk daftar watchlist pengguna, dan tombol **Apply**. Observasi memperlihatkan kemampuan multi-select melalui checkbox/chip.

| Subfitur | Kemampuan | Bukti |
|---|---|---|
| Trending | Memprioritaskan konten yang sedang mendapat perhatian. | Kontrol terlihat; hasil feed tidak dibandingkan |
| Followed | Membatasi post ke akun yang diikuti. | Kontrol terlihat |
| All | Menampilkan cakupan feed umum. | Diamati sebagai pilihan aktif |
| People | Membatasi sumber ke pengguna. | Kontrol terlihat |
| Watchlist | Membatasi konten berdasarkan satu atau lebih watchlist. | Modal dan opsi diamati; Apply tidak dijalankan |
| Selected count | Memberi umpan balik jumlah watchlist aktif. | Diamati |

**Batas:** algoritma Trending, hubungan People dengan akun resmi, urutan ranking, persistensi filter, dan perilaku saat satu saham berada di beberapa watchlist belum diperiksa.

**Implikasi replikasi:** filter Watchlist sebaiknya menyimpan ID daftar, bukan menyalin simbol. Dengan begitu perubahan anggota watchlist otomatis memengaruhi feed. Tampilkan selected count dan sediakan state kosong bila tidak ada post yang cocok.

## S04 — Struktur kartu post

Post komunitas memiliki struktur berulang:

- avatar dan nama akun;
- badge verifikasi pada akun tertentu;
- tanggal dan waktu;
- indikator **Edited** bila post pernah diperbarui;
- teks utama;
- cashtag saham berwarna dan dapat dikenali sebagai entitas;
- mention akun;
- **Read more** untuk isi panjang;
- media atau preview gambar;
- reaction dan jumlahnya;
- tombol penilaian positif/negatif;
- jumlah komentar dan ikon komentar;
- preview satu balasan serta **Lihat Komentar lainnya** pada post tertentu.

Beberapa post memuat lebih dari satu cashtag. Post media dapat menampilkan gambar besar di dalam kartu. Pada feed yang diamati, komentar dapat muncul sebagai kartu kecil di bawah post induk sehingga pembaca memperoleh konteks tanpa membuka detail penuh.

| Kemampuan | Perilaku | Bukti |
|---|---|---|
| Cashtag linking | Menghubungkan percakapan dengan instrumen saham. | Diamati secara visual; navigasi cashtag belum diuji |
| Mention | Mengarahkan percakapan kepada akun tertentu. | Diamati secara visual |
| Text truncation | Menjaga feed ringkas dan menawarkan Read more. | Diamati |
| Media preview | Menampilkan gambar di dalam post. | Diamati |
| Edit disclosure | Menandai post yang sudah diperbarui. | Diamati |
| Comment preview | Menampilkan sebagian diskusi langsung di feed. | Diamati |

## S05 — Interaksi sosial

Setiap post menyediakan reaction dan area komentar. Bentuk reaction yang terlihat mencakup emoji dengan total jumlah. Di bawah post tersedia kontrol positif dan negatif, sedangkan sisi kanan menampilkan jumlah komentar dan ikon untuk membuka diskusi.

**Kemampuan yang terlihat:**

- memberikan reaction;
- memberi respons positif atau negatif;
- membuka komentar;
- membaca balasan singkat di feed;
- membuka komentar lain;
- menilai prediksi melalui Agree atau Disagree;
- memilih jawaban polling.

**Status:** seluruh kontrol terlihat, tetapi tidak digunakan agar observasi tidak mengubah data publik atau akun. Detail undo reaction, notifikasi kepada penulis, pagination komentar, reply bertingkat, edit komentar, report, mute, dan blokir belum diperiksa.

**Implikasi replikasi:** simpan reaction sebagai state per pengguna dan optimistic update yang dapat dibatalkan. Angka agregat harus direkonsiliasi dengan server. Poll vote dan Agree/Disagree perlu idempotensi agar klik berulang tidak menggandakan suara.

## S06 — Komposer post

Klik **Write a post** memperluas komposer secara inline. Komposer menampilkan avatar dan nama akun, kontrol siapa yang boleh berkomentar, area teks, toolbar konten, Cancel, serta tombol Post. Tombol Post tampak nonaktif ketika belum ada isi.

Toolbar yang berhasil diidentifikasi:

| Alat | Kemampuan | Bukti |
|---|---|---|
| Image | Menambahkan gambar ke post. | Kontrol terlihat |
| Attachment | Menambahkan lampiran atau tautan. | Kontrol terlihat; picker tidak dibuka |
| Emoji | Membuka picker emoji dengan pencarian dan kategori. | Diamati |
| GIF | Menambahkan GIF. | Kontrol terlihat; katalog belum diperiksa |
| Poll | Membuka builder polling. | Diamati |
| Target Price | Membuka builder prediksi harga saham. | Diamati |
| Cancel | Menutup komposer tanpa publikasi. | Diamati |
| Post | Menerbitkan isi saat valid. | Kontrol terlihat; tidak digunakan |

Picker emoji memiliki field **Search Emoji**, daftar kategori berbasis ikon, bagian Frequent, dan grid emoji. Saat belum pernah dipakai, bagian Frequent menampilkan empty state bahwa belum ada emoji yang digunakan.

**Batas:** panjang maksimum teks, jumlah media, tipe dan ukuran file, preview link, draft autosave, validasi cashtag, mention suggestion, moderasi, scheduled post, dan error publishing belum diperiksa.

## S07 — Pengaturan siapa yang dapat berkomentar

Dropdown pada bagian identitas komposer berjudul **Who Can Comment?** dengan penjelasan singkat. Empat opsi tersedia:

1. **Everyone** — terpilih saat observasi.
2. **Only people you follow**.
3. **Only people you mention**.
4. **Only you**.

Kontrol ini melekat pada post baru, bukan filter tampilan feed. Pengaturan perlu disimpan sebagai atribut post agar aturan tetap berlaku ketika post dibuka dari halaman lain.

**Batas:** apakah aturan dapat diubah setelah publikasi, bagaimana komentar lama diperlakukan, dan apakah akun resmi memiliki pengecualian belum diperiksa.

## S08 — Polling

Builder Poll muncul di dalam komposer dan memuat:

- Choice 1 dan Choice 2 sebagai pilihan awal;
- **Add a Choice** untuk menambah opsi;
- **Poll Length**;
- input Day, Hour, dan Min;
- opsi **Forever**;
- kontrol untuk menutup builder.

Kartu polling yang sudah terbit menampilkan badge Poll, pertanyaan, cashtag bila ada, setiap jawaban sebagai tombol lebar, jumlah votes, dan countdown waktu berakhir. Reaction dan komentar tetap tersedia seperti post biasa.

**Implikasi replikasi:** model Poll perlu menyimpan daftar pilihan berurutan, waktu mulai, waktu akhir atau flag forever, total suara, pilihan pengguna, dan kebijakan perubahan suara. Setelah berakhir, tombol jawaban harus berubah menjadi hasil read-only.

**Batas:** batas maksimum pilihan, panjang teks, visibilitas hasil sebelum memilih, perubahan vote, anonimitas, dan perilaku Forever belum diuji.

## S09 — Target Price dan Predictions

Alat Target Price pada komposer membuka form berisi:

- **Stock** dengan Search Symbol;
- **Target Price** dengan kontrol minus/plus dan nilai minimum yang terlihat;
- **Target Price Duration**, default yang terlihat satu minggu.

Di feed Predictions, kartu hasil mempunyai:

- label **MY BULLISH PREDICTION** atau **MY BEARISH PREDICTION**;
- simbol dan nama perusahaan;
- tombol aksi bertuliskan Buy pada contoh yang diamati;
- target price;
- initial price;
- upside dalam persen;
- timing dan sisa hari;
- tombol **Disagree** dan **Agree**;
- reaction dan komentar standar.

**Implikasi replikasi:** prediction harus menyimpan snapshot initial price pada saat publikasi, target, arah, horizon waktu, serta status aktif/selesai. Upside sebaiknya dihitung dari snapshot, bukan harga live, agar konteks historis tidak berubah.

**Batas:** pilihan durasi lengkap, prediksi Sell, validasi tick size, aksi ketika target tercapai atau waktu habis, performa historis penulis, dan hubungan tombol Buy dengan order ticket belum diuji.

## S10 — Reports

Reports menampilkan kartu resmi yang berorientasi dokumen. Struktur yang diamati mencakup:

- akun penerbit terverifikasi;
- tanggal dan waktu;
- simbol emiten;
- judul laporan atau keterbukaan;
- kategori dokumen seperti laporan keuangan atau Others;
- reaction dan komentar;
- preview komentar;
- panel **AI Summary** pada dokumen tertentu.

AI Summary terlihat sebagai panel hijau yang dapat diperluas, berisi judul ringkasan dan narasi singkat. Ini membantu pengguna memahami dokumen tanpa membaca seluruh lampiran terlebih dahulu.

**Batas:** sumber dokumen, tautan PDF, disclaimer AI, bahasa, refresh setelah revisi emiten, dan detail halaman dokumen belum diperiksa.

**Implikasi replikasi:** tampilkan sumber asli dan waktu publikasi bersama ringkasan. Simpan versi ringkasan, model atau pipeline yang menghasilkan, serta referensi dokumen agar perubahan dapat diaudit.

## S11 — Insider

Post Insider memakai format data terstruktur. Field yang terlihat:

- cashtag dan tanggal transaksi;
- **Investor**;
- **Action** berupa Buy atau Sell;
- **Shares Traded**, termasuk persentase;
- **Current** holding;
- **Previous** holding;
- **Broker**;
- **Investor Type**;
- **Source**, pada contoh mengacu pada sumber resmi pasar;
- reaction dan komentar.

Warna hijau/merah membedakan Buy dan Sell. Format ini memberi pembaca konteks perubahan kepemilikan, bukan hanya nilai transaksi tunggal.

**Batas:** definisi insider, satuan saham, metode kalkulasi persentase, koreksi laporan, keterlambatan publikasi, dan link ke sumber asli belum diuji.

## S12 — News

Tab News menampilkan daftar artikel. Setiap kartu berisi headline, ringkasan singkat, nama sumber, tanggal/waktu, thumbnail di sisi kanan, reaction, serta komentar. Struktur memungkinkan pengguna memindai beberapa berita tanpa membuka artikel satu per satu.

| Elemen | Fungsi | Bukti |
|---|---|---|
| Headline | Menyampaikan topik utama. | Diamati |
| Snippet | Memberi konteks sebelum membuka artikel. | Diamati |
| Publisher dan timestamp | Menjelaskan asal dan kebaruan. | Diamati |
| Thumbnail | Mempercepat pemindaian visual. | Diamati |
| Social layer | Reaction dan komentar pada berita. | Diamati |

**Batas:** detail reader, link eksternal, deduplikasi berita, personalisasi, bookmark, share, paywall, dan pencarian News belum diperiksa.

## S13 — Research dan detail Snips

Tab Research menampilkan daftar publikasi dengan judul, nama penerbit, tanggal, dan thumbnail. Klik salah satu kartu membuka tab workspace baru berlabel **Snips**. Detail yang diamati menampilkan:

- branding Stockbit;
- judul riset besar;
- tanggal publikasi;
- nama penulis atau unit riset;
- navigasi **Stockbit Snips** dan **Open Stockbit**;
- tautan kanal sosial pada header.

Konten detail dimuat sebagai halaman artikel yang berbeda dari feed, sementara tab Stream tetap tersedia sehingga pengguna dapat kembali tanpa kehilangan konteks.

**Batas:** isi artikel penuh, daftar isi, download, share, simbol terkait, rekomendasi analis, disclaimer, histori revisi, dan akses premium belum diperiksa.

**Implikasi replikasi:** buka detail riset sebagai route atau tab tersendiri dengan state kembali yang terjaga. Sediakan loading dan error state karena detail memerlukan pemuatan terpisah.

## Alur pengguna utama

### Alur A — Menemukan percakapan saham dari watchlist

1. Pengguna membuka Stream.
2. Pengguna memilih kategori konten yang relevan.
3. Pengguna membuka dropdown cakupan dan memilih Watchlist.
4. Modal Filter menampilkan daftar watchlist.
5. Pengguna memilih satu atau beberapa daftar lalu Apply.
6. Feed menampilkan post yang berhubungan dengan simbol dalam daftar tersebut.
7. Pengguna membaca post, membuka komentar, atau berpindah ke simbol terkait.

Langkah 1–5 telah diamati sampai modal; Apply dan hasil langkah 6–7 belum dijalankan.

### Alur B — Membuat polling

1. Pengguna membuka Write a post.
2. Pengguna mengatur siapa yang boleh berkomentar.
3. Pengguna menulis konteks pertanyaan.
4. Pengguna memilih alat Poll.
5. Pengguna mengisi minimal dua pilihan dan dapat menambah pilihan.
6. Pengguna menentukan durasi atau Forever.
7. Post diaktifkan setelah validasi terpenuhi.
8. Setelah diterbitkan, komunitas memilih jawaban dan melihat jumlah suara serta sisa waktu.

Langkah 1–6 diamati melalui kontrol. Publikasi dan vote tidak dilakukan.

### Alur C — Membuat prediksi harga

1. Pengguna membuka komposer.
2. Pengguna memilih alat Target Price.
3. Pengguna mencari simbol saham.
4. Pengguna menentukan target price.
5. Pengguna memilih durasi.
6. Sistem menyimpan harga awal dan menentukan arah bullish/bearish.
7. Post diterbitkan sebagai kartu prediction.
8. Komunitas memberi Agree atau Disagree dan berdiskusi.

Langkah 1–5 diamati. Langkah 6 merupakan inferensi dari kartu hasil dan perlu diverifikasi.

### Alur D — Membaca riset

1. Pengguna membuka tab Research.
2. Pengguna memindai judul, penerbit, tanggal, dan thumbnail.
3. Pengguna memilih publikasi.
4. Aplikasi membuka tab Snips dengan judul, tanggal, dan penulis.
5. Pengguna membaca artikel lalu kembali ke Stream melalui tab workspace.

Alur ini diamati sampai pembukaan halaman detail.

## State dan aturan yang perlu dimiliki replika

| Area | State minimum |
|---|---|
| Workspace | tab aktif, riwayat tab detail, scroll position per tab |
| Stream navigation | primary tab, category, audience filter, watchlist IDs, search query |
| Feed | cursor pagination, loading, empty, error, refresh, deduplication |
| Post | author, verification, timestamp, edited timestamp, text, entities, attachments |
| Social | reaction pengguna, agregat reaction, komentar, reply preview, permissions |
| Poll | choices, duration/end time, total votes, user vote, closed state |
| Prediction | symbol, initial price, target, direction, duration, outcome, agree/disagree |
| Report | issuer, document type, source, published time, attachment, AI summary version |
| Insider | investor, action, quantity, current/previous holding, broker, type, source |
| Composer | draft, attachment uploads, validation, comment policy, submit state, errors |

## Batas observasi dan pemeriksaan lanjutan

Hal berikut belum cukup terverifikasi dan tidak boleh dianggap sebagai perilaku final Stockbit:

- algoritma Trending dan urutan feed;
- hasil aktual filter Followed, People, dan Watchlist;
- pencarian dengan query serta cakupan indeksnya;
- detail profil pengguna dan mekanisme follow;
- klik cashtag menuju halaman saham;
- pembuatan, edit, hapus, report, share, bookmark, mute, dan blokir post;
- validasi upload gambar, attachment, dan GIF;
- seluruh opsi durasi Target Price;
- hasil polling setelah vote dan setelah waktu habis;
- lifecycle prediksi setelah target tercapai atau durasi berakhir;
- detail komentar, reply bertingkat, pagination, dan moderasi;
- halaman detail News dan isi penuh Research;
- notifikasi yang dipicu reaction, mention, komentar, vote, atau follow;
- hak akses premium dan pembatasan akun.

## Prioritas replikasi

1. Bangun shell Stream dengan tiga tab utama, enam kategori, pencarian, dan feed virtualized.
2. Implementasikan schema post umum beserta cashtag, mention, media, reaction, dan komentar.
3. Tambahkan filter All, Trending, Followed, People, dan Watchlist dengan state yang persisten.
4. Bangun komposer dan permission komentar, termasuk draft serta validasi.
5. Tambahkan tipe terstruktur Poll, Prediction, Report, dan Insider.
6. Implementasikan News dan Research sebagai sumber berbeda dengan detail route/tab.
7. Tambahkan moderasi, notifikasi, analytics, loading, empty, error, dan retry state.

Urutan ini mempertahankan fondasi feed dan entitas sosial lebih dahulu. Tipe konten khusus kemudian dapat memakai mekanisme author, timestamp, reaction, komentar, pagination, dan permission yang sama.
