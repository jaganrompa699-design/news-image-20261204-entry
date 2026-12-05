[![make.fun · news-image-20261204](https://make.fun/badge/news-image-20261204.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![rank](https://make.fun/badge/news-image-20261204/jaganrompa699-design/news-image-20261204-entry/rank.svg)](https://make.fun/bounty/news-image-20261204/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)
[![reward](https://make.fun/badge/news-image-20261204/jaganrompa699-design/news-image-20261204-entry/reward.svg)](https://make.fun/bounty/news-image-20261204?utm_source=github&utm_medium=readme&utm_campaign=news-image-20261204)

# 4 Desember 2026 — Satu Gambar untuk Berita Dunia

Entry make.fun **news-image-20261204**: merangkum berita dunia hari Jumat,
4 Desember 2026, dalam satu gambar 1024×1024.

Hero: ledakan di pusat riset senjata nuklir Sarov, Rusia (5 tewas, tanpa
radiasi). Delapan kartu berita + ticker: lapangan kerja AS, Bitcoin di bawah
$48.000, bantuan UE €1,79 miliar untuk Ukraina, serangan Rusia ke Kyiv,
kamp Gaza dinyatakan zona bencana, penyelidikan negara atas 7 Oktober,
pengawasan "shadow fleet" Rusia, dan penundaan harga karbon pelayaran IMO.
Daftar lengkap + sumber ada di `NEWS.md`.

## Menjalankan

```sh
node main.ts   # menulis /output/entry.png (atau $MAKEFUN_OUTPUT_DIR/entry.png)
```

`main.ts` (Node 22, stdlib saja, deterministik) me-render gambarnya sendiri:
canvas raster + encoder PNG + font bitmap 5×7 tulisan tangan, tanpa clock,
random, atau network. `poster.html` adalah versi HTML dari layout yang sama.
