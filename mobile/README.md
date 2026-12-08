# LAFEYA Mobile (Flutter)

Aplikasi mobile Flutter untuk **LAFEYA Beauty Salon** yang terhubung ke project Supabase yang sama dengan aplikasi web React + Vite.

## Prasyarat Lingkungan

1. Install **Flutter SDK** (`>= 3.22` / Dart `>= 3.4`): https://docs.flutter.dev/get-started/install/windows
2. Pastikan `flutter doctor` bersih untuk target yang ingin dijalankan (Android Emulator / Device fisik / Chrome).
3. Jalankan `flutter create . --org com.lafeya --project-name lafeya_mobile` di dalam folder `mobile/` untuk men-generate folder platform native (`android/`, `ios/`) jika belum ada.
   > `flutter create .` tidak akan menimpa `lib/`, `pubspec.yaml`, maupun `test/`.

## Konfigurasi Environment Aman

Jangan menyalin `service_role` atau `sb_secret_...` ke aplikasi Flutter. Aplikasi hanya membaca `URL` dan `publishable/anon key` melalui `--dart-define-from-file`:

```powershell
cd mobile
flutter pub get
flutter run --dart-define-from-file=../.env
```

`SupabaseConfig` mendukung key berikut (dari `.env` web yang sudah ada maupun `mobile/.env`):
- `SUPABASE_URL` atau `VITE_SUPABASE_URL`
- `SUPABASE_ANON_KEY` atau `VITE_SUPABASE_ANON_KEY`

Jika key bertipe `service_role` atau diawali `sb_secret_`, aplikasi akan otomatis menolaknya sebelum inisialisasi Supabase.

## Build `.apk` di PC Ini (via WSL Ubuntu)

Flutter SDK 3.50.2, JDK 17, dan Android SDK 36 sudah terpasang di WSL Ubuntu (`~/dev/`), sehingga build `.apk` tidak terblokir Smart App Control Windows:

```powershell
wsl -d Ubuntu -- bash -lc "cd /mnt/c/Users/ASUS/Downloads/LAFEYA/mobile && flutter build apk --release --dart-define-from-file=../.env"
```

Hasil `.apk` berada di:
`mobile/build/app/outputs/flutter-apk/app-release.apk`

## Google OAuth Redirect (Mobile Deep Link)

Untuk login Google di Android/iOS melalui `supabase_flutter`:
1. Tambahkan Redirect URL `com.lafeya.mobile://login-callback` di Supabase Dashboard -> Authentication -> URL Configuration -> Redirect URLs.
2. Daftarkan custom URL scheme `com.lafeya.mobile` pada `AndroidManifest.xml` dan `Info.plist` setelah menjalankan `flutter create .`.

## Struktur Halaman

- `LoginScreen` & `RegisterScreen` (termasuk verifikasi OTP 6 digit & Google OAuth)
- `HomeScreen` (Beranda: sapaan, kartu reservasi aktif, Signature Treatments, Cabang LAFEYA)
- `CatalogScreen` (Katalog Layanan: pencarian, filter kategori, urutkan, toggle favorit)
- `ServiceDetailScreen` (Detail Layanan: gambar hero, rating, durasi, deskripsi, favorit, tombol Reservasi)
- `BookingScreen` (Reservasi 5 langkah: Cabang -> Layanan -> Stylist -> Jadwal via RPC `get_available_slots` -> Konfirmasi via RPC `create_booking_atomic`)
- `TicketScreen` (Tiket Antrean & QR Code `LAFEYA-CHECKIN-{queue_number}-{id}` + Reschedule & Batalkan via RPC)
- `ProfileScreen` (Profil, ringkasan statistik, preferensi notifikasi, Edit Profil, Logout)
- `BookingHistoryScreen` (Riwayat Reservasi & Perawatan dengan filter status)
- `FavoritesScreen` (Daftar Layanan Favorit tersinkronisasi dengan Supabase `favorites`)
