# Mapping Fitur Chat — Stockbit Desktop

Tanggal observasi: 1 Oktober 2026. Sumber: pengamatan langsung aplikasi Stockbit desktop melalui Computer. Cakupan meliputi daftar percakapan, pencarian pengguna, percakapan baru, Message Requests, Chat Privacy, ruang percakapan, tipe pesan, composer, lampiran, status pesan, dan menu pengelolaan chat.

Dokumen ini disusun untuk perencanaan replikasi. Nama pengguna, isi percakapan, gambar, dan jumlah pesan akun tidak disalin sebagai data reusable. Contoh dalam laporan menggunakan istilah generik. Tidak ada pesan yang dikirim, permintaan yang diterima, pengguna yang diblokir, chat yang dihapus, atau pengaturan privasi yang diubah.

**Status bukti:**

- **Diamati:** layar, kontrol, atau hasil navigasi terlihat langsung.
- **Kontrol terlihat:** tindakan tersedia, tetapi tidak dijalankan.
- **Belum diperiksa:** belum ada bukti detail yang cukup.
- **Rekomendasi:** usulan untuk replika, bukan perilaku Stockbit yang telah dibuktikan.

## Peta induk

| ID | Fitur utama | Subfitur inti | Kemampuan pengguna |
|---|---|---|---|
| CH01 | Workspace Chat | Daftar percakapan dan ruang pesan | Berpindah antara percakapan tanpa meninggalkan aplikasi trading |
| CH02 | Conversation list | Avatar, nama, badge, preview, waktu, unread | Memindai percakapan dan melihat pesan yang membutuhkan perhatian |
| CH03 | Search | Contact or username | Menemukan akun atau percakapan berdasarkan identitas pengguna |
| CH04 | New Message | Pencarian penerima | Memulai percakapan baru dengan pengguna Stockbit |
| CH05 | Message Requests | Daftar permintaan dan privasi read state | Meninjau pesan dari akun yang belum diikuti sebelum menerima |
| CH06 | Chat Privacy | Message Request dan Group Chat permissions | Mengontrol siapa yang boleh mengirim permintaan atau menambahkan ke grup |
| CH07 | Conversation room | Header, histori, date separator, bubbles | Membaca percakapan personal secara kronologis |
| CH08 | Message types | Teks, gambar/GIF, link preview | Bertukar beberapa bentuk konten dalam percakapan |
| CH09 | Composer | Emoji, attachment, input, send | Menulis dan mengirim pesan beserta media atau dokumen |
| CH10 | Message status | Timestamp dan check mark | Memahami waktu serta status pengiriman pesan |
| CH11 | Conversation menu | Auto-Share Order, clear, delete, block | Mengatur perilaku dan lifecycle percakapan |
| CH12 | Group Chat | Privacy siapa yang dapat menambahkan | Mengendalikan undangan ke percakapan grup |
| CH13 | Empty/loading states | Start chatting dan skeleton | Memberi konteks saat belum memilih chat atau data sedang dimuat |

## CH01 — Workspace Chat

Chat dibuka melalui sidebar kiri dan tampil sebagai tab workspace desktop. Layout menggunakan dua kolom:

1. Panel kiri untuk search, navigasi Messages/Requests, percakapan, dan pembuatan pesan baru.
2. Panel kanan untuk ruang percakapan aktif atau empty state.

Ticker pasar di bagian bawah dan toolbar aplikasi di bagian atas tetap tersedia. Chat dengan demikian berfungsi sebagai komunikasi yang terintegrasi dengan konteks investasi, bukan aplikasi terpisah.

| Subfitur | Perilaku | Bukti |
|---|---|---|
| Master-detail | Pilihan percakapan di kiri membuka histori di kanan. | Diamati |
| Workspace tab | Chat mempunyai tab di bar atas seperti modul lain. | Diamati |
| Persistent navigation | Sidebar dan ticker tetap terlihat. | Diamati |
| Empty state | Panel kanan meminta pengguna memilih chat. | Diamati |

**Implikasi replikasi:** simpan selected conversation, scroll position, draft, dan unread state secara terpisah. Pergantian ke modul lain sebaiknya tidak menghapus draft yang belum dikirim.

## CH02 — Daftar percakapan

Panel Messages menampilkan kartu percakapan dengan elemen berikut:

- avatar;
- username atau nama akun;
- badge verifikasi pada akun tertentu;
- preview pesan terakhir;
- tanggal atau waktu pesan terakhir;
- badge jumlah unread;
- indikator percakapan aktif.

Daftar dapat berisi akun resmi serta akun pengguna. Badge unread memakai warna hijau dan dapat menampilkan angka besar dalam format ringkas.

**Kemampuan pengguna:**

- mengenali pengirim dari avatar dan identitas;
- membedakan akun terverifikasi;
- membaca sebagian pesan terakhir tanpa membuka chat;
- memprioritaskan percakapan berdasarkan unread count dan waktu;
- berpindah langsung ke percakapan.

**Batas:** sorting, pin, mute, archive, online presence, typing indicator, draft preview, dan pagination daftar belum diperiksa.

## CH03 — Search contact or username

Field **Search contact or username...** berada di bagian atas panel. Search juga muncul pada layar New Message.

Kedua konteks memiliki tujuan yang berbeda:

- search pada daftar utama kemungkinan menyaring kontak atau percakapan;
- search pada New Message mencari calon penerima untuk memulai percakapan.

**Status:** field dan placeholder diamati; query tidak dimasukkan agar tidak membuka profil atau mengubah state percakapan. Cakupan pencarian, debounce, recent searches, dan ranking hasil belum diperiksa.

## CH04 — New Message

Ikon pensil di samping menu membuka layar **New Message** pada panel kiri. Layar berisi:

- tombol kembali;
- judul New Message;
- field Search contact or username;
- area hasil yang awalnya kosong.

Tidak ada rekomendasi akun yang terlihat sebelum pengguna memasukkan query.

**Kemampuan:** memulai percakapan baru dari pencarian penerima. **Batas:** pemilihan multi-penerima, pembuatan grup, suggested contacts, validasi penerima, akun privat, dan kondisi ketika penerima memblokir pengirim belum diuji.

## CH05 — Message Requests

Label **Requests** tampil di samping Messages dan dapat membawa badge jumlah permintaan. Ketika dibuka, panel kiri berubah menjadi layar Message Requests dengan:

- tombol kembali;
- judul Message Requests;
- penjelasan singkat mengenai siapa yang dapat mengirim pesan;
- tautan/ajakan untuk menentukan siapa yang boleh mengirim;
- daftar akun pengirim, avatar, badge, timestamp, dan preview pesan.

Panel kanan menjelaskan bahwa permintaan berasal dari akun yang belum diikuti. Pengirim tidak diberi tahu bahwa pesan sudah dilihat sampai permintaan diterima.

**Kemampuan:** pengguna dapat meninjau identitas dan preview pesan sebelum menjadikannya percakapan normal.

**Status:** daftar dan penjelasan diamati. Permintaan tidak dibuka atau diterima. Tombol Accept, Decline, Delete, Block, atau Report belum terlihat dalam observasi ini.

**Implikasi replikasi:** request harus memiliki state pending yang terpisah dari conversation. Read secara lokal tidak boleh otomatis menghasilkan read receipt sebelum accept jika produk mempertahankan perilaku yang terlihat.

## CH06 — Chat Privacy

Menu elipsis pada panel kiri mempunyai opsi **Chat Privacy**. Modal Chat Privacy membagi kontrol menjadi dua kelompok.

### Message Request

Pertanyaan: siapa yang dapat mengirim message request?

- Everybody.
- Nobody.

Catatan pada opsi Nobody menyatakan bahwa orang yang diikuti atau pernah diajak chat tetap dapat mengirim pesan, kecuali diblokir.

### Group Chat

Pertanyaan: siapa yang dapat menambahkan pengguna ke group chat?

- Everybody.
- People You Follow.
- Nobody.

Pilihan aktif ditandai dengan radio/check hijau. Saat observasi, modal hanya dibaca dan ditutup tanpa perubahan.

**Implikasi replikasi:** aturan permission perlu dievaluasi pada server pada saat request atau invite dibuat. Pengecualian untuk followed, prior chat, dan blocked relationship harus memiliki prioritas yang jelas.

## CH07 — Ruang percakapan

Percakapan aktif mempunyai header dan body histori.

### Header

- avatar;
- username;
- badge verifikasi bila berlaku;
- menu elipsis.

### Histori

- date separator berbentuk pill;
- incoming message di sisi kiri;
- outgoing message di sisi kanan;
- warna bubble berbeda untuk incoming dan outgoing;
- timestamp di dekat kelompok pesan;
- check mark pada pesan keluar;
- konten media atau preview link berada di dalam bubble/card.

Percakapan lama dimuat dengan skeleton sebelum isi tampil. Histori dapat mencakup pesan dari beberapa tahun yang berbeda dan menggunakan date separator untuk memecah periode.

**Batas:** infinite scroll ke histori lama, jump to latest, unread divider, reply, forward, edit, delete per pesan, reaction, search in conversation, dan typing status belum diperiksa.

## CH08 — Tipe pesan

Tipe konten yang diamati dalam histori:

| Tipe | Bentuk tampilan | Bukti |
|---|---|---|
| Teks | Bubble kecil dengan pesan dan waktu | Diamati |
| Gambar/GIF | Preview media lebar di dalam bubble | Diamati |
| Link preview | Card dengan thumbnail, sumber, waktu, dan caption | Diamati |
| Emoji | Picker tersedia dalam composer | Kontrol diamati; tidak dikirim |
| Dokumen | Opsi attachment tersedia | Kontrol terlihat; tidak diunggah |

**Implikasi replikasi:** gunakan message schema dengan `type`, body, attachments, preview metadata, delivery state, dan fallback text. Link preview harus diproses aman dan tidak boleh mempercayai metadata situs sebagai instruksi aplikasi.

## CH09 — Composer pesan

Composer berada di bagian bawah ruang chat dan memuat:

- ikon emoji;
- ikon attachment;
- input **Write a message**;
- ikon send.

Send tampak sebagai ikon panah di ujung kanan. Tidak ada pesan diketik sehingga validasi tombol dan shortcut keyboard belum diuji.

### Emoji picker

Klik emoji membuka panel besar dengan:

- Search Emoji;
- kategori berbasis ikon;
- Frequent;
- empty state bila belum ada emoji yang sering dipakai;
- grid emoji.

### Attachment

Klik attachment membuka menu:

- Image.
- Document.

Picker file tidak dibuka dan tidak ada data yang diunggah.

**Batas:** ukuran file, format, multiple upload, preview, compression, progress, cancel, retry, virus scanning, drag-and-drop, clipboard image, dan caption belum diperiksa.

## CH10 — Timestamp dan status pesan

Outgoing message menampilkan timestamp dan check mark berwarna. Incoming message menampilkan waktu di dekat kelompok pesan. Ini mengindikasikan lifecycle pengiriman atau pembacaan.

Status yang mungkin dibutuhkan replika:

- local/pending;
- sending;
- sent;
- delivered;
- read;
- failed;
- retrying.

**Status bukti:** timestamp dan check mark diamati. Arti satu atau dua check, perubahan warna, serta perbedaan delivered/read belum diverifikasi dan tidak boleh disimpulkan dari satu contoh.

## CH11 — Menu percakapan

Menu elipsis pada header percakapan menampilkan:

- **Auto-Share My Order** dengan toggle.
- **Clear Chat**.
- **Delete Chat**.
- **Block [user]**.

### Auto-Share My Order

Kontrol mengindikasikan kemampuan membagikan aktivitas order secara otomatis ke percakapan. Toggle tampak nonaktif saat observasi dan tidak disentuh.

Karena order merupakan informasi finansial pengguna, replika perlu menjelaskan dengan konkret data apa yang dibagikan, event pemicu, apakah mencakup harga/lot/status, serta cara menghentikannya.

### Clear Chat dan Delete Chat

Dua tindakan ditampilkan terpisah, yang mengindikasikan semantics berbeda. Kemungkinan perbedaannya adalah membersihkan histori versus menghapus percakapan dari daftar, tetapi hasilnya belum diperiksa sehingga tidak diklaim sebagai perilaku pasti.

### Block

Block ditampilkan dengan warna merah. Tindakan tidak dijalankan. Dampak terhadap message request, histori, group chat, follow, dan Stream belum diperiksa.

**Implikasi replikasi:** tindakan clear, delete, dan block perlu dialog konfirmasi yang menjelaskan ruang lingkup dan kemampuan pemulihan. Auto-share memerlukan consent eksplisit dan audit log.

## CH12 — Group Chat

Keberadaan pengaturan Group Chat membuktikan dukungan konsep percakapan grup, tetapi layar grup aktual tidak dibuka selama observasi.

Kemampuan yang dapat dipastikan:

- pengguna dapat menentukan siapa yang boleh menambahkan dirinya ke grup;
- opsi dapat dibatasi ke People You Follow atau Nobody.

**Belum diperiksa:** pembuatan grup, nama/foto grup, tambah/hapus anggota, admin, leave group, invite, mention, read receipt per anggota, dan pembatasan jumlah anggota.

## CH13 — Empty dan loading states

### Belum memilih chat

Panel kanan menampilkan ilustrasi pesawat kertas, judul **Let's Start Chatting!**, dan petunjuk untuk memilih chat.

### Memuat percakapan

Saat percakapan dibuka, bubble dan header ditampilkan sebagai skeleton sebelum data selesai dimuat.

### New Message tanpa query

Area hasil kosong sampai pengguna mencari kontak atau username.

**Implikasi replikasi:** bedakan empty state, loading, search no result, error jaringan, dan blocked conversation. Setiap state membutuhkan pesan dan tindakan pemulihan yang berbeda.

## Alur pengguna utama

### Alur A — Membaca percakapan

1. Pengguna membuka Chat.
2. Daftar Messages menampilkan preview, waktu, dan unread count.
3. Pengguna memilih percakapan.
4. Panel kanan menampilkan skeleton.
5. Histori dimuat dengan date separator, bubble, media, timestamp, dan status.
6. Pengguna dapat menulis balasan melalui composer.

Langkah 1–5 diamati. Balasan tidak diketik atau dikirim.

### Alur B — Memulai percakapan baru

1. Pengguna menekan ikon pensil.
2. Layar New Message muncul.
3. Pengguna mencari contact atau username.
4. Pengguna memilih penerima.
5. Ruang chat baru dibuka.
6. Pengguna menulis dan mengirim pesan.

Langkah 1–2 diamati. Langkah 3–6 belum dijalankan.

### Alur C — Meninjau message request

1. Pengguna membuka Requests.
2. Daftar pengirim dan preview ditampilkan.
3. Pengguna membaca konteks privasi.
4. Pengguna membuka request.
5. Pengguna menerima, menolak, menghapus, atau memblokir.

Langkah 1–3 diamati. Tindakan terhadap request tidak dijalankan.

### Alur D — Mengatur privasi

1. Pengguna membuka menu panel.
2. Pengguna memilih Chat Privacy.
3. Pengguna menentukan Message Request permission.
4. Pengguna menentukan Group Chat permission.
5. Pengaturan berlaku untuk request atau invite baru.

Langkah 1–4 terlihat. Nilai tidak diubah sehingga persistensi belum diverifikasi.

## Model state minimum untuk replika

| Area | State yang diperlukan |
|---|---|
| Conversation list | conversation ID, type, participants, last message, unread count, updated time |
| Relationship | followed, prior conversation, blocked, request permission |
| Message request | sender, preview, received time, pending/accepted/rejected state |
| Conversation | messages, pagination cursor, selected state, draft, scroll anchor |
| Message | sender, type, body, attachments, created time, delivery/read state |
| Attachment | media type, filename, size, URL, thumbnail, upload state |
| Privacy | request permission, group invite permission, exceptions |
| Auto-share | enabled, conversation, event scope, consent time, audit events |
| Group | name, avatar, members, roles, invite state, permissions |

## Batas observasi dan pemeriksaan lanjutan

- Hasil aktual search contact atau username.
- Pembuatan percakapan dan pemilihan lebih dari satu penerima.
- Accept, decline, delete, report, atau block pada Message Requests.
- Percakapan grup dan pengelolaan anggota.
- Arti check mark dan read receipt.
- Typing, online, last seen, dan presence.
- Reply, forward, copy, edit, delete, reaction, dan report per pesan.
- Search dalam percakapan.
- Batas panjang pesan dan sanitasi link.
- Format, ukuran, dan jumlah attachment.
- Upload progress, retry, dan download.
- Semantik Clear Chat versus Delete Chat.
- Data yang dibagikan oleh Auto-Share My Order.
- Notifikasi desktop dan deep link ke chat.
- Enkripsi, retention, multi-device sync, dan data export.

## Prioritas replikasi

1. Bangun conversation list, request list, dan ruang chat dengan pagination.
2. Implementasikan message lifecycle, unread count, timestamp, dan retry.
3. Tambahkan text, image, document, emoji, serta link preview.
4. Bangun relationship dan privacy engine untuk requests, groups, dan block.
5. Tambahkan New Message dan group chat lifecycle.
6. Implementasikan clear/delete/block dengan konfirmasi dan audit.
7. Rancang Auto-Share My Order dengan consent, granular scope, preview, dan revoke.
8. Lengkapi notification, search, attachment security, abuse reporting, dan observability.

Auto-Share My Order adalah integrasi yang paling sensitif dalam modul ini. Implementasinya perlu default nonaktif, penjelasan data yang dibagikan, preview penerima, dan cara mencabut izin agar pengguna tidak membagikan informasi finansial tanpa sadar.
