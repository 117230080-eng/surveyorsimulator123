# GeoMeasure Quest: Surveyor of Nayan City

GeoMeasure Quest adalah MVP web game 3D bertema simulasi surveyor di kota fiktif Nayan City. Pemain menjalankan misi Waterpass Levelling sebagai kontrak utama, lalu membuka misi Total Station Basic untuk mengukur titik detail dan menghasilkan output 3D sintetis, melanjutkan ke Drone Mapping Kit untuk menyusun flight planning dan preview orthomosaic, lalu membuka LiDAR Scanner untuk klasifikasi point cloud dan preview DTM/DSM sederhana.

Game ini dibuat khusus sebagai browser game ringan berbasis HTML, CSS, JavaScript, dan Three.js. Semua objek 3D menggunakan primitive geometry, tanpa backend, tanpa login, tanpa multiplayer, dan tanpa asset eksternal berat.

## Teknologi

- HTML5
- CSS3
- Vanilla JavaScript
- [Three.js CDN](https://threejs.org/)
- `localStorage` untuk save system
- JSON dataset lokal untuk STA, titik Total Station, dan parameter Drone Mapping

## Fitur

- HUD game-style dengan money, reputation, dan project level
- Layout simulator dengan panel kiri, area 3D tengah, dan panel kanan
- Scene 3D synthetic project site berbasis Three.js primitives
- Kontrol `WASD` untuk bergerak
- Mouse drag untuk rotate camera
- `Q / E` untuk pindah STA
- `F` atau `C` untuk membuka panel kalkulasi Waterpass
- Perhitungan `HI`, elevasi titik, `cut/fill`, error, rating, dan score
- Mini map canvas dengan BM, STA, player, dan issue cut/fill
- Story log otomatis
- Summary modal setelah semua STA selesai
- Export hasil Waterpass ke CSV
- Penyimpanan `money`, `reputation`, `projectLevel`, `completedRuns`, `lastResults`, `logHistory`, `unlockedOutputs`, `completedOutputs`, `totalStationLastResults`, `droneLastResult`, dan `lidarLastResult` ke `localStorage`
- Fallback dataset di `app.js` bila `fetch` JSON gagal
- Total Station Mission dengan input koordinat `X`, `Y`, `Z`
- Unlock rule: Waterpass completed -> Total Station unlocked
- Output Total Station:
  - `3D Building`
  - `Parcel Boundary`
  - `Road Edge`
  - `Detail Point Network`
- Drone Mapping Mission dengan parameter altitude, front overlap, side overlap, dan jumlah GCP
- Unlock rule lanjutan: Total Station completed -> Drone Mapping unlocked
- Output Drone:
  - `Drone Object`
  - `Flight Path`
  - `GCP Markers`
  - `Orthomosaic Tile`
  - `DSM Preview`
- LiDAR Mapping Mission dengan klasifikasi point cloud ground, building, vegetation, dan noise
- Unlock rule lanjutan: Drone Mapping completed -> LiDAR unlocked
- Output LiDAR:
  - `Classified Point Cloud`
  - `DTM Preview`
  - `DSM Preview`
  - `Building Blocks`
  - `Vegetation Objects`

## Roadmap Final

### Stage 1 - Waterpass Levelling

Mission:

- `Road Levelling STA 0+000 sampai STA 0+100`

Main concept:

- `BM`
- `BS`
- `FS`
- `HI`
- `Elevation`
- `Cut/Fill`
- `Error`
- `Accuracy Score`

3D output:

- `Levelled Road`
- `Cut/Fill Markers`
- `Elevation Profile`

### Stage 2 - Total Station Detail Survey

Mission:

- `Detail Point Survey`

Main concept:

- `Occupied Point`
- `Backsight`
- `Coordinate Measurement`
- `Horizontal Error`
- `Vertical Error`
- `Total Error`

3D output:

- `3D Building`
- `Parcel Boundary`
- `Road Edge`
- `Detail Point Network`

### Stage 3 - Drone Mapping

Mission:

- `Flight Planning Survey`

Main concept:

- `Altitude`
- `Front Overlap`
- `Side Overlap`
- `GCP`
- `Coverage Quality`

3D output:

- `Flight Path`
- `GCP Markers`
- `Orthomosaic Tile`
- `DSM Blocks`

### Stage 4 - LiDAR Mapping

Mission:

- `Point Cloud Classification`

Main concept:

- `Point Cloud`
- `Ground / Building / Vegetation / Noise Classification`
- `DTM`
- `DSM`

3D output:

- `Classified Point Cloud`
- `DTM Terrain`
- `DSM with Building and Vegetation`

### Stage 5 - Final Integration

Mission:

- `Final polish, save/load, UI cleanup, README, deployment`

## Rumus Waterpass

```text
HI = Elevasi BM + BS
Elevasi Titik = HI - FS
Cut/Fill = Existing Elevation - Design Elevation
Error = |Computed Elevation - Existing Elevation|
```

Decision:

- Jika `Cut/Fill > 0.020 m` = `CUT`
- Jika `Cut/Fill < -0.020 m` = `FILL`
- Jika `-0.020 m` sampai `0.020 m` = `OK`

Scoring:

- `0.000-0.020 m` = `Perfect` = `100`
- `>0.020-0.050 m` = `Good` = `80`
- `>0.050-0.100 m` = `Warning` = `50`
- `>0.100 m` = `Failed` = `0`

Reward:

- Base reward = `1000`
- Bonus precision = `500` jika average error `<= 0.020`
- Reputation `+15` jika average score `>= 90`
- Reputation `+10` jika average score `>= 75`
- Reputation `+5` jika average score `>= 50`

## Rumus Error Total Station

```text
horizontalError = sqrt((X_player - X_true)^2 + (Y_player - Y_true)^2)
verticalError = abs(Z_player - Z_true)
totalError = sqrt(horizontalError^2 + verticalError^2)
```

Scoring:

- `<= 0.020 m` = `Perfect` = `100`
- `<= 0.050 m` = `Good` = `80`
- `<= 0.100 m` = `Warning` = `50`
- `> 0.100 m` = `Failed` = `0`

## Rumus Drone Mapping

```text
score = 100

if altitude < 60 or altitude > 100: score -= 20
if frontOverlap < 80: score -= 20
if sideOverlap < 70: score -= 20
if gcpCount < 5: score -= 20
```

Clamp score ke rentang `0-100`.

Rating:

- `>= 90` = `Excellent`
- `>= 70` = `Good`
- `>= 50` = `Warning`
- `< 50` = `Poor`

Output quality:

- `Excellent` = Orthomosaic penuh, DSM rapi, GCP tersebar baik
- `Good` = Orthomosaic cukup baik, sedikit potensi gap
- `Warning` = Coverage kurang, overlap/GCP belum ideal
- `Poor` = Hasil mapping tidak layak

## Rumus LiDAR Mapping

```text
score = 100

if Ground tidak aktif: score -= 30
if Building tidak aktif: score -= 15
if Vegetation tidak aktif: score -= 10
if Noise tidak di-remove: score -= 25
```

Clamp score ke rentang `0-100`.

Rating:

- `>= 90` = `Excellent`
- `>= 70` = `Good`
- `>= 50` = `Warning`
- `< 50` = `Poor`

Output quality:

- `Excellent` = Noise terfilter, DTM/DSM bersih, bangunan dan vegetasi terbaca
- `Good` = Klasifikasi cukup baik, sedikit kehilangan detail
- `Warning` = Ada class penting yang kurang atau noise belum bersih
- `Poor` = Hasil LiDAR tidak layak untuk DTM/DSM

## Dataset

Dataset Waterpass utama ada di `data/sta_data.json`.

Isinya:

- Benchmark `BM01`
- BM Elevation `100.000`
- Default BS `1.500`
- 5 titik STA dari `STA 0+000` sampai `STA 0+100`
- Setiap STA punya `designElevation`, `existingElevation`, `trueFS`, dan posisi 3D sintetis

Jika file JSON gagal di-load, game otomatis memakai fallback dataset yang identik dari `app.js`.

### Dataset Total Station

Occupied Point:

- `ST01` = `X 500000.000`, `Y 9130000.000`, `Z 100.000`

Backsight:

- `BS01` = `X 500050.000`, `Y 9130025.000`, `Z 100.120`

Detail Points:

- `P001 Road Edge` = `X 500030.000`, `Y 9130010.000`, `Z 99.850`
- `P002 Building Corner 1` = `X 500040.000`, `Y 9130030.000`, `Z 100.300`
- `P003 Building Corner 2` = `X 500055.000`, `Y 9130030.000`, `Z 100.300`
- `P004 Building Corner 3` = `X 500055.000`, `Y 9130045.000`, `Z 100.300`
- `P005 Building Corner 4` = `X 500040.000`, `Y 9130045.000`, `Z 100.300`
- `P006 Parcel Boundary` = `X 500020.000`, `Y 9130040.000`, `Z 99.950`

### Dataset Drone Mapping

Ideal flight parameters:

- `Altitude = 80 m`
- `Front Overlap = 80%`
- `Side Overlap = 70%`
- `GCP Count = 5`

Synthetic mapping area:

- `Width = 10`
- `Height = 7`
- `Center = x 6, z -6`

GCP layout:

- `GCP01 = (2, -9)`
- `GCP02 = (10, -9)`
- `GCP03 = (2, -3)`
- `GCP04 = (10, -3)`
- `GCP05 = (6, -6)`

### Dataset LiDAR Mapping

Synthetic LiDAR area:

- `Center = x -4, z -6`
- `Width = 9`
- `Height = 6`

Classes:

- `ground`
- `building`
- `vegetation`
- `noise`

Point count:

- `ground = 60`
- `building = 35`
- `vegetation = 35`
- `noise = 20`

## Struktur Project

```text
project/
|- index.html
|- style.css
|- app.js
|- README.md
`- data/
   `- sta_data.json
```

## Completed Outputs

Game final ini hanya memakai output tersimpan berikut:

- `levelled_road`
- `ts_building_model`
- `drone_orthomosaic`
- `lidar_dtm_dsm`

## Cara Menjalankan Dengan Live Server

1. Buka folder project di VS Code.
2. Pastikan extension `Live Server` sudah terpasang.
3. Klik kanan file `index.html`.
4. Pilih `Open with Live Server`.
5. Browser akan membuka game di alamat lokal, biasanya seperti `http://127.0.0.1:5500/`.

Catatan:

- Disarankan menjalankan lewat Live Server agar `fetch('./data/sta_data.json')` berjalan normal.
- Jika dibuka langsung sebagai file statis dan fetch gagal, fallback dataset tetap menjaga game bisa dimainkan.

## Testing Input Waterpass

Gunakan input berikut untuk simulasi perfect run:

```text
BS = 1.500

FS:
STA 0+000 = 1.468
STA 0+025 = 1.422
STA 0+050 = 1.182
STA 0+075 = 1.208
STA 0+100 = 0.888
```

Expected result:

- `HI = 101.500`
- Semua rating `Perfect`
- Average score `100`
- Reward `1500`
- Reputation `+15`
- Progress `5/5 STA`
- Result Summary muncul
- Output `Levelled Road` muncul
- Total Station berubah `Unlocked`
- CSV berhasil di-export
- Tidak ada error merah di console

## Testing Input Total Station

Setelah Waterpass selesai dan output `levelled_road` terbuka, Total Station akan berubah menjadi `Unlocked`.

Gunakan input koordinat true atau klik `Auto Fill Target Coordinates` di panel Total Station:

```text
BS01 = 500050.000, 9130025.000, 100.120
P001 = 500030.000, 9130010.000, 99.850
P002 = 500040.000, 9130030.000, 100.300
P003 = 500055.000, 9130030.000, 100.300
P004 = 500055.000, 9130045.000, 100.300
P005 = 500040.000, 9130045.000, 100.300
P006 = 500020.000, 9130040.000, 99.950
```

Expected result:

- Semua titik `Perfect`
- Progress `7/7`
- Summary Total Station muncul
- `3D Building`, `Parcel Boundary`, `Road Edge`, dan `Detail Point Network` tampil di scene
- Output tersimpan di `localStorage`

## Testing Input Drone Mapping

Drone Mapping Kit akan berubah menjadi `Unlocked` setelah output `ts_building_model` terbuka dari misi Total Station.

Gunakan parameter ideal atau klik `Auto Fill Ideal Parameters` di panel Drone:

```text
Altitude = 80
Front Overlap = 80
Side Overlap = 70
GCP Count = 5
```

Expected result:

- `Score = 100`
- `Rating = Excellent`
- Drone object muncul di area mapping sintetis
- Flight path tetap terlihat
- Lima GCP aktif berwarna hijau
- Orthomosaic tile muncul penuh
- DSM preview muncul sebagai block biru/cyan
- Output tersimpan di `localStorage`

## Testing Input LiDAR Mapping

LiDAR Scanner akan berubah menjadi `Unlocked` setelah output `drone_orthomosaic` terbuka dari misi Drone Mapping.

Gunakan klasifikasi ideal atau klik `Auto Fill Ideal Classification` di panel LiDAR:

```text
Include Ground = checked
Include Building = checked
Include Vegetation = checked
Remove Noise = checked
```

Expected result:

- `Score = 100`
- `Rating = Excellent`
- LiDAR scanner object muncul di dekat area point cloud
- Point cloud terklasifikasi muncul
- Noise terfilter atau disembunyikan
- DTM preview muncul
- DSM preview muncul
- Tombol `Show DSM` / `Show DTM` bekerja
- Output tersimpan di `localStorage`

## Checklist Testing

- [ ] Halaman terbuka normal lewat Live Server
- [ ] HUD tampil dengan money, reputation, dan project level
- [ ] Scene 3D muncul di area tengah
- [ ] Ground, road, player, waterpass, BM, STA, levelling rod, dan total station terlihat
- [ ] Player bergerak dengan `W`, `A`, `S`, `D`
- [ ] Kamera rotate saat mouse drag di area scene
- [ ] `Q / E` berpindah STA aktif
- [ ] Tombol `Use Waterpass` membuka Calculation Panel
- [ ] Shortcut `F` dan `C` membuka panel
- [ ] Shortcut `Esc` menutup modal
- [ ] Validasi input BS/FS muncul jika kosong atau di luar `0-5`
- [ ] Rumus HI, elevasi, error, dan score berjalan benar
- [ ] Current Analysis ter-update setelah hitung
- [ ] Marker STA berubah warna setelah selesai
- [ ] Mini Map memperlihatkan BM, STA, player, dan issue cut/fill
- [ ] Total Station awalnya `Preview` / `Locked`
- [ ] Setelah Waterpass selesai, Total Station berubah `Unlocked`
- [ ] Tombol `Auto Fill Target Coordinates` mengisi target aktif
- [ ] Summary Total Station muncul saat `BS01` sampai `P006` selesai
- [ ] Output `3D Building`, `Parcel Boundary`, `Road Edge`, dan `Detail Point Network` tampil di scene
- [ ] Drone Mapping awalnya `Preview` / `Locked`
- [ ] Setelah Total Station selesai, Drone Mapping berubah `Unlocked`
- [ ] Tombol `Auto Fill Ideal Parameters` mengisi parameter Drone
- [ ] Score Drone `100` menghasilkan rating `Excellent`
- [ ] Output Drone menampilkan orthomosaic tile, DSM preview, flight path, dan GCP aktif
- [ ] LiDAR Scanner awalnya `Preview` / `Locked`
- [ ] Setelah Drone selesai, LiDAR Scanner berubah `Unlocked`
- [ ] Tombol `Auto Fill Ideal Classification` mengisi klasifikasi LiDAR
- [ ] Score LiDAR `100` menghasilkan rating `Excellent`
- [ ] Output LiDAR menampilkan classified cloud, DTM preview, DSM preview, dan toggle DSM/DTM
- [ ] Refresh browser tetap mempertahankan money, reputation, dan unlocked outputs
- [ ] Tidak ada error merah di console browser

## Deployment GitHub Pages

Karena project ini murni static site, deployment ke GitHub Pages cukup langsung:

1. Push semua file ke repository GitHub.
2. Pastikan `index.html` berada di root repository atau di folder publish yang dipilih.
3. Buka repository di GitHub.
4. Masuk ke `Settings` -> `Pages`.
5. Pada `Build and deployment`, pilih source `Deploy from a branch`.
6. Pilih branch yang ingin dipakai, misalnya `main`.
7. Pilih folder `/ (root)`.
8. Simpan, lalu tunggu URL GitHub Pages aktif.

Catatan deployment:

- Semua asset di project ini relatif dan cocok untuk GitHub Pages.
- Tidak ada backend atau database online, jadi tidak perlu konfigurasi server tambahan.
- File JSON lokal akan tetap bisa di-fetch saat di-host sebagai static website.

## Catatan Penting

Future development:

- `Bathymetry` tidak termasuk fitur final playable untuk versi ini.
- Jika dibutuhkan di versi berikutnya, Bathymetry dapat dibahas sebagai pengembangan masa depan saja.

Game ini memakai `synthetic project site` dan dataset simulasi untuk kebutuhan pembelajaran, demo, dan presentasi. Ini bukan sistem survei profesional, bukan alat ukur nyata, dan bukan pengganti prosedur Geomatika lapangan yang sebenarnya.
