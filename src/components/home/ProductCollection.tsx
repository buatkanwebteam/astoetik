"use client";

import Image, { getImageProps } from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal, preload } from "react-dom";
import { AnimatePresence, motion, useReducedMotion, type Variants } from "framer-motion";
import { FaChevronDown, FaChevronLeft, FaChevronRight, FaSliders, FaWhatsapp, FaXmark } from "react-icons/fa6";
import { formatRupiah, waLink, WA_NUMBER } from "@/lib/format";
import type { Product, ProductCategory } from "@/types";

// Katalog ala referensi (public/referensi_produk.jpeg), dibalik: katalog di kiri, pilihan di kanan.
// Tinggi section tidak pernah berubah: katalog dipecah per halaman (jumlah kolom/baris mengikuti
// ruang yang tersedia), dan panel pilihan menggulir di dalam dirinya sendiri.

type CategoryKey = "all" | ProductCategory;
type PriceKey = "all" | "low" | "mid" | "high";
type CertKey = "sni" | "tkdn";
type SortKey = "default" | "price-asc" | "price-desc" | "name";

const CATEGORIES: { key: CategoryKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "kompor", label: "Kompor" },
  { key: "kompor-cap", label: "Kompor Cap" },
  { key: "canting", label: "Canting" },
];

const CATEGORY_LABEL: Record<ProductCategory, string> = {
  kompor: "Kompor",
  "kompor-cap": "Kompor Cap",
  canting: "Canting",
};

const PRICES: { key: PriceKey; label: string; test: (n: number) => boolean }[] = [
  { key: "all", label: "Semua harga", test: () => true },
  { key: "low", label: "< Rp250rb", test: (n) => n < 250_000 },
  { key: "mid", label: "Rp250rb – Rp350rb", test: (n) => n >= 250_000 && n <= 350_000 },
  { key: "high", label: "> Rp350rb", test: (n) => n > 350_000 },
];

const CERTS: { key: CertKey; label: string; test: (p: Product) => boolean }[] = [
  { key: "sni", label: "Bersertifikat SNI", test: (p) => p.sni },
  { key: "tkdn", label: "Memiliki TKDN", test: (p) => !!p.tkdn },
];

const SORTS: { key: SortKey; label: string }[] = [
  { key: "default", label: "Rekomendasi" },
  { key: "price-asc", label: "Harga terendah" },
  { key: "price-desc", label: "Harga tertinggi" },
  { key: "name", label: "Nama A–Z" },
];

const EXTERNAL_CATEGORIES = [
  "Pelatihan Batik",
  "Paket Membatik",
  "Mesin Batik CNC",
  "Wajan & Loyang",
  "Pewarna Sintetis",
  "Pewarna Alami",
  "Kain",
  "Alat Bantu",
  "Perlengkapan Produksi",
  "Alat Pengolah Limbah",
  "Malam",
  "Paket Mencanting",
  "Servis Produk",
  "Sertifikasi Uji Kompetensi BNSP",
];

const chip = (on: boolean) =>
  `inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-[.85em] py-[.38em] text-[1em] font-medium transition duration-200 ${
    on ? "border-hm-dark bg-hm-dark text-white" : "border-hm-dark/15 bg-white/70 text-hm-dark hover:border-hm-dark/40 hover:bg-white"
  }`;

const CARD_SIZES = "(max-width: 768px) 45vw, 22vw";

/** Kartu produk: foto di bidang terang, label sertifikasi kiri atas, WhatsApp kanan atas, nama + harga di bawah. */
function Card({ p }: { p: Product }) {
  const badge = p.sni ? "SNI" : p.tkdn ? `TKDN ${p.tkdn}` : null;
  const photos = p.gallery.length ? p.gallery : [p.image];
  const [shot, setShot] = useState(0);
  const step = (d: number) => setShot((v) => (v + d + photos.length) % photos.length);
  // Panah muncul saat hover (desktop); di layar sentuh selalu terlihat.
  const arrow =
    "absolute top-1/2 z-10 grid size-7 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-hm-dark shadow-sm ring-1 ring-black/5 transition hover:bg-hm-dark hover:text-white md:size-8 md:opacity-0 md:group-hover:opacity-100 md:focus-visible:opacity-100 [@media(hover:none)]:opacity-100";
  return (
    <article className="group relative flex min-h-0 flex-col rounded-2xl bg-white/75 p-1.5 shadow-[0_6px_18px_-10px_rgba(62,36,20,.25)] ring-1 ring-white transition duration-300 hover:-translate-y-0.5 hover:shadow-[0_14px_28px_-14px_rgba(62,36,20,.35)] md:p-2">
      <div className="relative aspect-[4/3] w-full shrink-0 overflow-hidden rounded-xl bg-[#f1ebe2]">
        <Link href={`/p/${p.code}`} aria-label={p.name} className="absolute inset-0 block">
          {/* Semua foto berjajar; geser dengan transform supaya transisinya halus. */}
          <div className="flex h-full transition-transform duration-500 ease-out" style={{ transform: `translateX(-${shot * 100}%)` }}>
            {photos.map((src, i) => (
              <div key={src} className="relative h-full w-full shrink-0 overflow-hidden">
                <Image
                  src={src}
                  alt={i ? `${p.name} (foto ${i + 1})` : p.name}
                  fill
                  sizes={CARD_SIZES}
                  className="object-cover"
                />
              </div>
            ))}
          </div>
        </Link>
        {photos.length > 1 && (
          <>
            <button type="button" onClick={() => step(-1)} aria-label={`Foto sebelumnya ${p.name}`} className={`${arrow} left-1.5 md:left-2`}>
              <FaChevronLeft className="size-3" />
            </button>
            <button type="button" onClick={() => step(1)} aria-label={`Foto berikutnya ${p.name}`} className={`${arrow} right-1.5 md:right-2`}>
              <FaChevronRight className="size-3" />
            </button>
            <div className="pointer-events-none absolute inset-x-0 bottom-2 z-10 flex justify-center gap-1">
              {photos.map((src, i) => (
                <span key={src} className={`h-1.5 rounded-full transition-all ${i === shot ? "w-4 bg-hm-dark" : "w-1.5 bg-hm-dark/30"}`} />
              ))}
            </div>
          </>
        )}
      </div>
      {badge && (
        <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-hm-dark/85 px-2 py-0.5 text-[10px] font-semibold text-white md:left-4 md:top-4 md:text-[11px]">
          {badge}
        </span>
      )}
      <a
        href={waLink(WA_NUMBER, `Halo Astoetik, saya ingin bertanya tentang ${p.name} (${p.code}).`)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`Chat WhatsApp tentang ${p.name}`}
        className="absolute right-3 top-3 grid size-7 place-items-center rounded-full bg-white/90 text-emerald-600 shadow-sm transition hover:bg-emerald-600 hover:text-white md:right-4 md:top-4 md:size-8"
      >
        <FaWhatsapp className="size-3.5 md:size-4" />
      </a>
      <Link href={`/p/${p.code}`} className="flex flex-col gap-0.5 px-1 pb-0.5 pt-2 md:flex-row md:items-start md:justify-between md:gap-2">
        <span className="min-w-0">
          <span className="line-clamp-1 text-xs font-medium text-[#141414] md:text-sm">{p.name}</span>
          <span className="mt-0.5 block truncate text-[10px] text-hm-muted md:text-[11px]">
            {CATEGORY_LABEL[p.category]} · <span className="font-mono">{p.code}</span>
          </span>
        </span>
        <span className="shrink-0 text-xs font-semibold text-hm-dark md:text-sm">{formatRupiah(p.price)}</span>
      </Link>
    </article>
  );
}

// Transisi ganti halaman: arah geser mengikuti tombol (1 = ke kanan/berikutnya, -1 = ke kiri, 0 = ganti filter).
// Halaman lama keluar ke arah berlawanan sambil memudar, halaman baru masuk dengan pegas lembut,
// dan kartunya muncul berurutan sedikit demi sedikit.
const pageVariants: Variants = {
  enter: (d: number) => ({ x: d ? `${d * 14}%` : 0, opacity: 0, scale: d ? 1 : 0.985 }),
  center: {
    x: 0,
    opacity: 1,
    scale: 1,
    transition: { x: { type: "spring", stiffness: 260, damping: 30 }, opacity: { duration: 0.25 }, scale: { duration: 0.3 }, staggerChildren: 0.045 },
  },
  exit: (d: number) => ({ x: d ? `${-d * 14}%` : 0, opacity: 0, transition: { duration: 0.22, ease: "easeIn" } }),
};
const cardVariants: Variants = {
  enter: { opacity: 0, y: 10 },
  center: { opacity: 1, y: 0, transition: { duration: 0.35, ease: "easeOut" } },
  exit: { opacity: 0 },
};

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="border-b border-hm-dark/10 py-[.7em] first:pt-0 last:border-0">
      <p className="mb-[.55em] text-[1.05em] font-semibold uppercase tracking-wider text-hm-dark">{title}</p>
      {children}
    </div>
  );
}

export function ProductCollection({ products }: { products: Product[] }) {
  const [cat, setCat] = useState<CategoryKey>("all");
  const [price, setPrice] = useState<PriceKey>("all");
  const [certs, setCerts] = useState<CertKey[]>([]);
  const [sort, setSort] = useState<SortKey>("default");
  const [page, setPage] = useState(0);
  const [dir, setDir] = useState(0);
  const reduce = useReducedMotion();
  const [drawer, setDrawer] = useState(false);
  const [grid, setGrid] = useState({ cols: 3, rows: 2, cardW: 0, asideW: 0, stackH: 0, top: 0 });
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const side = useRef<HTMLElement>(null);
  const area = useRef<HTMLDivElement>(null);

  // Kolom/baris mengikuti ukuran area katalog, jadi isi selalu muat tanpa menambah tinggi section.
  useLayoutEffect(() => {
    const el = area.current;
    const outer = box.current;
    if (!el || !outer) return;
    const GAP = 24; // jarak katalog-panel (lg:gap-6)
    const fit = () => {
      const W = outer.getBoundingClientRect().width;
      const height = el.getBoundingClientRect().height;
      const lg = window.matchMedia("(min-width: 1024px)").matches;
      const minAside = W >= 1280 ? 340 : 320;
      const maxArea = lg ? W - GAP - minAside : W;
      const cols = maxArea >= 560 ? 3 : 2;
      // Kartu = foto 4:3 + padding (16) + teks (50). Lebar kartu dibatasi tinggi yang tersedia supaya
      // dua baris selalu muat dan foto tetap utuh 4:3 (tidak dipotong). Satu baris hanya jika dua baris terlalu kecil.
      const colW = (maxArea - (cols - 1) * 12) / cols;
      const fitW = (rows: number) => (((height - 16 - (rows - 1) * 12) / rows - 66) * 4) / 3 + 16;
      const rows = fitW(2) >= 220 ? 2 : 1;
      const cardW = Math.floor(Math.min(colW, fitW(rows)));
      // Jarak antar kartu tetap 12px; panel pilihan menyerap seluruh sisa lebar (melebar ke kiri), dan tingginya
      // disamakan dengan tumpukan kartu (sejajar dari tepi atas kartu sampai tepi bawah baris terakhir).
      const need = cols * cardW + (cols - 1) * 12;
      const asideW = lg ? Math.round(Math.max(minAside, W - GAP - need)) : 0;
      const stackH = lg ? Math.round(rows * (((cardW - 16) * 3) / 4 + 66) + (rows - 1) * 12) : 0;
      const hd = head.current;
      const top = lg && hd ? Math.round(hd.offsetHeight + parseFloat(getComputedStyle(hd).marginBottom)) : 0;
      setGrid((g) => (g.cols === cols && g.rows === rows && g.cardW === cardW && g.asideW === asideW && g.stackH === stackH && g.top === top ? g : { cols, rows, cardW, asideW, stackH, top }));
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(outer);
    ro.observe(el);
    if (head.current) ro.observe(head.current);
    return () => ro.disconnect();
  }, []);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: products.length };
    for (const p of products) c[p.category] = (c[p.category] ?? 0) + 1;
    return c;
  }, [products]);

  const list = useMemo(() => {
    const priceTest = PRICES.find((x) => x.key === price)!.test;
    const out = products.filter(
      (p) => (cat === "all" || p.category === cat) && priceTest(p.price) && certs.every((k) => CERTS.find((c) => c.key === k)!.test(p)),
    );
    if (sort === "price-asc") out.sort((a, b) => a.price - b.price);
    else if (sort === "price-desc") out.sort((a, b) => b.price - a.price);
    else if (sort === "name") out.sort((a, b) => a.name.localeCompare(b.name, "id"));
    return out;
  }, [products, cat, price, certs, sort]);

  const perPage = grid.cols * grid.rows;
  const pages = Math.max(1, Math.ceil(list.length / perPage));
  const current = Math.min(page, pages - 1);
  const shown = list.slice(current * perPage, current * perPage + perPage);
  const active = cat !== "all" || price !== "all" || certs.length > 0;

  // Pindah halaman: arah transisi mengikuti tujuan (maju = dari kanan, mundur = dari kiri).
  const goPage = (n: number) => {
    if (n === current || n < 0 || n >= pages) return;
    setDir(n > current ? 1 : -1);
    setPage(n);
  };
  // Filter berubah: kembali ke halaman pertama, transisi pudar tanpa geser.
  const change = <T,>(set: (v: T) => void) => (v: T) => {
    set(v);
    setDir(0);
    setPage(0);
  };
  const reset = () => {
    setCat("all");
    setPrice("all");
    setCerts([]);
    setDir(0);
    setPage(0);
  };
  // Pramuat foto utama halaman sebelum & sesudahnya, supaya saat transisi fotonya sudah siap (tidak muncul kosong).
  useEffect(() => {
    const near = [...list.slice((current + 1) * perPage, (current + 2) * perPage), ...list.slice(Math.max(0, (current - 1) * perPage), current * perPage)];
    for (const p of near) {
      const { props } = getImageProps({ src: p.image, alt: "", fill: true, sizes: CARD_SIZES });
      preload(props.src, { as: "image", imageSrcSet: props.srcSet, imageSizes: props.sizes, fetchPriority: "low" });
    }
  }, [list, current, perPage]);

  // Kunci animasi: berubah saat halaman, filter, urutan, atau ukuran grid berubah.
  // Ukuran huruf panel pilihan: terbesar yang masih muat penuh di tinggi panel (tanpa scrollbar).
  useLayoutEffect(() => {
    const a = side.current;
    if (!a || !grid.asideW) return;
    let fs = 16;
    a.style.height = `${grid.stackH}px`;
    a.style.fontSize = `${fs}px`;
    while (fs > 10 && a.scrollHeight > a.clientHeight + 0.5) {
      fs -= 0.25;
      a.style.fontSize = `${fs}px`;
    }
    // Layar pendek: huruf tidak dikecilkan lagi, panel memanjang secukupnya (maksimal setinggi area katalog).
    if (a.scrollHeight > a.clientHeight + 0.5) a.style.height = `${Math.min(a.scrollHeight, area.current?.clientHeight ?? a.scrollHeight)}px`;
  }, [grid.asideW, grid.stackH, active]);

  const viewKey = `${current}|${cat}|${price}|${certs.join(",")}|${sort}|${perPage}`;

  const filters = (
    <>
      <Group title="Kategori">
        <div className="flex flex-wrap gap-[.4em]">
          {CATEGORIES.filter((c) => counts[c.key]).map((c) => (
            <button key={c.key} type="button" aria-pressed={cat === c.key} onClick={() => change(setCat)(c.key)} className={chip(cat === c.key)}>
              {c.label}
              <span className={cat === c.key ? "text-hm-gold" : "text-hm-muted"}>{counts[c.key]}</span>
            </button>
          ))}
        </div>
      </Group>
      <Group title="Rentang harga">
        <div className="flex flex-wrap gap-[.4em]">
          {PRICES.map((x) => (
            <button key={x.key} type="button" aria-pressed={price === x.key} onClick={() => change(setPrice)(x.key)} className={chip(price === x.key)}>
              {x.label}
            </button>
          ))}
        </div>
      </Group>
      <Group title="Sertifikasi">
        <div className="flex flex-wrap gap-[.4em]">
          {CERTS.map((c) => {
            const on = certs.includes(c.key);
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                onClick={() => change(setCerts)(on ? certs.filter((k) => k !== c.key) : [...certs, c.key])}
                className={chip(on)}
              >
                {c.label}
              </button>
            );
          })}
        </div>
      </Group>
      <Group title="Kategori lainnya">
        <div className="flex flex-wrap gap-[.4em]">
          {EXTERNAL_CATEGORIES.map((c) => (
            <a
              key={c}
              href="https://astoetik.co.id/"
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`${c} (Buka di astoetik.co.id)`}
              className={`${chip(false)} group`}
            >
              {c}
              <span aria-hidden className="text-[10px] text-hm-muted group-hover:text-hm-dark">
                ↗
              </span>
            </a>
          ))}
        </div>
      </Group>
      <div className="pt-[.7em]">
        <p className="text-[1.1em] font-medium text-[#141414]">Butuh Pelayanan Jasa?</p>
        <a
          href={waLink(WA_NUMBER, "Produk dan teknologi untuk membatik\nHalo ASTOETIK, saya ingin berkonsultasi tentang pelayanan jasa ASTOETIK. Mohon informasi layanan yang tersedia, biaya, dan prosedurnya")}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-[.5em] inline-flex items-center gap-1.5 rounded-full bg-emerald-600 px-[1.1em] py-[.55em] text-[.95em] font-semibold text-white shadow transition hover:bg-emerald-700"
        >
          <FaWhatsapp className="size-3.5" />
          Konsultasi via WhatsApp
        </a>
      </div>
    </>
  );

  // Tombol pager: naik sedikit saat hover, mengecil saat ditekan, panah ikut menyorong ke arahnya.
  const pagerBtn =
    "grid size-9 place-items-center rounded-full bg-white/80 text-hm-dark shadow-sm ring-1 ring-white transition duration-300 ease-out enabled:hover:-translate-y-0.5 enabled:hover:bg-hm-dark enabled:hover:text-white enabled:hover:shadow-[0_8px_18px_-8px_rgba(62,36,20,.6)] enabled:active:translate-y-0 enabled:active:scale-90 enabled:active:duration-100 disabled:cursor-not-allowed disabled:opacity-35";

  return (
    <div ref={box} className="flex min-h-0 flex-1 gap-4 lg:gap-6">
      {/* Kiri: katalog */}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
        <div ref={head} className="mb-2 flex shrink-0 flex-wrap items-center justify-between gap-2 md:mb-3">
          <p className="text-xs text-hm-muted md:text-sm">
            {list.length ? (
              <>
                Menampilkan <span className="font-semibold text-hm-dark">{current * perPage + 1}–{current * perPage + shown.length}</span> dari{" "}
                <span className="font-semibold text-hm-dark">{list.length}</span> produk
              </>
            ) : (
              "Tidak ada produk yang cocok"
            )}
          </p>
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-xs text-hm-muted md:text-sm">
              <span className="max-sm:sr-only">Urutkan</span>
              {/* Panah bawaan select dimatikan (menabrak tepi pill); diganti ikon sendiri dengan ruang yang cukup. */}
              <span className="relative inline-flex">
                <select
                  value={sort}
                  onChange={(e) => change(setSort)(e.target.value as SortKey)}
                  className="cursor-pointer appearance-none rounded-full border border-hm-dark/15 bg-white/80 py-1.5 pl-3.5 pr-8 text-xs font-medium text-hm-dark outline-none focus-visible:ring-2 focus-visible:ring-hm-mid md:text-sm"
                >
                  {SORTS.map((s) => (
                    <option key={s.key} value={s.key}>
                      {s.label}
                    </option>
                  ))}
                </select>
                <FaChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 size-2.5 -translate-y-1/2 text-hm-dark/70" />
              </span>
            </label>
            <button
              type="button"
              onClick={() => setDrawer(true)}
              aria-haspopup="dialog"
              className="relative inline-flex items-center gap-1.5 rounded-full bg-hm-dark px-3 py-1.5 text-xs font-medium text-white lg:hidden"
            >
              <FaSliders className="size-3" aria-hidden />
              Filter
              {active && <span aria-label="Filter aktif" className="absolute -right-0.5 -top-0.5 size-2.5 rounded-full bg-hm-gold ring-2 ring-white" />}
            </button>
          </div>
        </div>

        {/* -m-2 p-2: ruang untuk bayangan & efek hover kartu, karena area ini memotong halaman yang sedang bergeser. */}
        <div ref={area} className="relative -m-2 min-h-0 flex-1 overflow-hidden p-2">
          {shown.length ? (
            <AnimatePresence mode="popLayout" initial={false} custom={reduce ? 0 : dir}>
              <motion.ul
                key={viewKey}
                custom={reduce ? 0 : dir}
                variants={reduce ? undefined : pageVariants}
                initial="enter"
                animate="center"
                exit="exit"
                className="grid h-full gap-3"
                style={{ gridTemplateColumns: `repeat(${grid.cols}, ${grid.cardW ? `${grid.cardW}px` : "minmax(0, 1fr)"})`, gridTemplateRows: `repeat(${grid.rows}, auto)`, alignContent: grid.asideW ? "start" : "space-evenly", justifyContent: "start" }}
              >
                {shown.map((p) => (
                  <motion.li key={p.code} variants={reduce ? undefined : cardVariants} className="min-h-0 self-start">
                    <Card p={p} />
                  </motion.li>
                ))}
              </motion.ul>
            </AnimatePresence>
          ) : (
            <div className="grid h-full place-items-center rounded-2xl bg-white/50 text-center ring-1 ring-white">
              <div>
                <p className="text-sm text-hm-muted">Belum ada produk untuk pilihan ini.</p>
                <button type="button" onClick={reset} className="mt-3 rounded-full bg-hm-dark px-4 py-2 text-xs font-medium text-white">
                  Atur ulang pilihan
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="mt-2 flex shrink-0 items-center justify-center gap-3 md:mt-3">
          <button type="button" onClick={() => goPage(current - 1)} disabled={current === 0} aria-label="Halaman sebelumnya" className={`group ${pagerBtn}`}>
            <FaChevronLeft className="size-3.5 transition-transform duration-300 group-enabled:group-hover:-translate-x-0.5" />
          </button>
          <div className="flex items-center gap-1.5" role="tablist" aria-label="Pilih halaman">
            {Array.from({ length: pages }, (_, n) => (
              <button
                key={n}
                type="button"
                role="tab"
                aria-selected={n === current}
                aria-label={`Halaman ${n + 1}`}
                onClick={() => goPage(n)}
                className={`h-2 rounded-full transition-all duration-500 ease-[cubic-bezier(.22,1,.36,1)] ${n === current ? "w-6 bg-hm-dark" : "w-2 bg-hm-dark/25 hover:bg-hm-dark/50"}`}
              />
            ))}
          </div>
          <button type="button" onClick={() => goPage(current + 1)} disabled={current >= pages - 1} aria-label="Halaman berikutnya" className={`group ${pagerBtn}`}>
            <FaChevronRight className="size-3.5 transition-transform duration-300 group-enabled:group-hover:translate-x-0.5" />
          </button>
        </div>
      </div>

      {/* Kanan: pilihan (desktop). Menggulir di dalam panel agar tinggi section tetap. */}
      <aside
        ref={side}
        data-lenis-prevent
        aria-label="Pilihan katalog"
        style={grid.asideW ? { width: grid.asideW, height: grid.stackH, marginTop: grid.top } : undefined}
        className="hidden w-[20rem] shrink-0 self-start flex-col overflow-hidden rounded-3xl bg-white/60 p-[1.1em] text-[.8rem] shadow-[0_8px_24px_-14px_rgba(62,36,20,.3)] ring-1 ring-white lg:flex xl:w-[24rem]"
      >
        <div className="mb-[.6em] flex shrink-0 items-center justify-between">
          <p className="font-display text-[1.45em] font-medium text-[#141414]">Pilihan</p>
          {active && (
            <button type="button" onClick={reset} className="text-[.95em] text-hm-mid underline-offset-2 hover:underline">
              Atur ulang
            </button>
          )}
        </div>
        <div className="flex min-h-0 flex-1 flex-col justify-between">{filters}</div>
      </aside>

      <FilterDrawer open={drawer} onClose={() => setDrawer(false)} onReset={active ? reset : undefined} count={list.length}>
        {filters}
      </FilterDrawer>
    </div>
  );
}

/** Panel pilihan untuk layar kecil: meluncur dari kanan, di atas halaman. */
function FilterDrawer({
  open,
  onClose,
  onReset,
  count,
  children,
}: {
  open: boolean;
  onClose: () => void;
  onReset?: () => void;
  count: number;
  children: React.ReactNode;
}) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const mq = window.matchMedia("(min-width: 1024px)");
    const onWide = () => mq.matches && onClose();
    window.addEventListener("keydown", onKey);
    mq.addEventListener("change", onWide);
    return () => {
      window.removeEventListener("keydown", onKey);
      mq.removeEventListener("change", onWide);
    };
  }, [open, onClose]);

  if (!open) return null;
  return createPortal(
    <div data-lenis-prevent role="dialog" aria-modal="true" aria-label="Pilihan katalog" className="fixed inset-0 z-[9999] flex justify-end bg-hm-deep/40" onClick={onClose}>
      <div
        className="flex h-full w-[min(20rem,88vw)] flex-col bg-[#fbf6ee] shadow-2xl motion-safe:animate-[drawer-in_.25s_ease-out]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-hm-dark/10 px-4 py-3">
          <p className="font-display text-lg font-medium text-[#141414]">Pilihan</p>
          <div className="flex items-center gap-3">
            {onReset && (
              <button type="button" onClick={onReset} className="text-xs text-hm-mid hover:underline">
                Atur ulang
              </button>
            )}
            <button type="button" onClick={onClose} aria-label="Tutup" className="grid size-9 place-items-center rounded-full border border-hm-dark/20 bg-white">
              <FaXmark className="size-4" />
            </button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-3 text-[.8125rem]">{children}</div>
        <div className="border-t border-hm-dark/10 p-3">
          <button type="button" onClick={onClose} className="w-full rounded-full bg-hm-dark py-2.5 text-sm font-medium text-white">
            Lihat {count} produk
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
