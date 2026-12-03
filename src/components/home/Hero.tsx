"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { WordReveal } from "./motion";
import { GlassLink } from "./GlassLink";
import { HeroVideo } from "./HeroVideo";
import { FloatingNav } from "./FloatingNav";
import { Glass } from "glisse";
import { FaBars, FaVolumeHigh, FaVolumeXmark, FaXmark } from "react-icons/fa6";

export const NAV = [
  { href: "#tentang", label: "Tentang" },
  { href: "#produk", label: "Produk" },
  { href: "#panduan", label: "Smart Guide" },
  { href: "#panduan", label: "ASKA-AI" },
  { href: "#event", label: "Event & Partner" },
];

// Video latar hero: satu tampil, bisa diganti lewat pemilih di kanan bawah. Judul ikut berganti.
const VIDEOS = [
  { id: "uPyh9glWPvQ", start: 48, label: "Toko Batik", title: "Toko Batik Astoetik" },
  { id: "eEfqiqHZiUc", start: 26, label: "Kompor Batik Listrik", title: "Astoetik Pelopor Kompor Batik Listrik" },
  { id: "kinfaJ0TeiM", start: 0, label: "Profil Singkat", title: "Profil Singkat Astoetik" },
];

export function Hero() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const video = VIDEOS[active];
  const go = (step: number) => setActive((v) => (v + step + VIDEOS.length) % VIDEOS.length);

  // Suara video: default bersuara saat halaman dibuka. Jika browser menolak autoplay bersuara,
  // `soundBlocked` true dan video jalan bisu sampai interaksi pertama (ditangani HeroVideo).
  // Tombol speaker untuk bisu/bunyi manual.
  const [muted, setMuted] = useState(false);
  const [soundBlocked, setSoundBlocked] = useState(false);
  const silent = muted || soundBlocked;
  const toggleSound = () => {
    // Saat tertahan, klik ini sendiri yang membuka suara (listener di HeroVideo); jangan dibalik jadi bisu.
    if (soundBlocked) return;
    setMuted((m) => !m);
  };

  // Geser (swipe/drag) horizontal di hero untuk ganti video. Tautan dan tombol diabaikan.
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const headerRef = useRef<HTMLElement>(null);
  const onPointerDown = (e: React.PointerEvent) => {
    if ((e.target as Element).closest("a, button, input, textarea")) return;
    swipe.current = { x: e.clientX, y: e.clientY };
  };
  const onPointerUp = (e: React.PointerEvent) => {
    const s = swipe.current;
    swipe.current = null;
    if (!s) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
  };

  return (
    <>
    <section
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
      className="relative min-h-screen w-full touch-pan-y select-none overflow-hidden bg-hm-deep text-white"
    >
      <HeroVideo videoId={video.id} start={video.start} muted={muted} onBlockedChange={setSoundBlocked} />
      {/* Gradien halus: atas -> bawah dan bawah -> atas (sisi video tetap terlihat) */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[22%] bg-gradient-to-b from-hm-deep/60 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[55%] bg-gradient-to-t from-hm-deep/80 to-transparent" />
      <div className="pointer-events-none absolute inset-0 bg-hm-deep/15" />

      <div className="relative z-10 flex min-h-screen w-full flex-col px-4 md:px-6">
        <header ref={headerRef} className="relative z-30 -mx-4 grid h-20 grid-cols-[1fr_auto_1fr] items-center border-b border-white/10 bg-hm-deep/40 backdrop-blur-xl px-4 md:-mx-6 md:px-6">
          <Link href="/" aria-label="Astoetik, beranda" className="justify-self-start">
            <Image src="/home/logo-astoetik.png" alt="Astoetik" width={563} height={278} priority className="h-12 w-auto transition duration-300 hover:scale-105" />
          </Link>
          <Glass className="hidden rounded-full px-6 py-3 lg:block">
            <nav className="flex items-center gap-7 whitespace-nowrap text-base text-white" aria-label="Menu utama">
              {NAV.map((n) => (
                <a
                  key={n.label}
                  href={n.href}
                  className="relative py-1 text-white/85 transition-colors duration-300 hover:text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-hm-gold after:transition-transform after:duration-300 hover:after:scale-x-100"
                >
                  {n.label}
                </a>
              ))}
            </nav>
          </Glass>
          <div className="col-start-3 flex items-center justify-self-end gap-3 text-sm">
            <span className="hidden sm:block">
              <GlassLink href="#produk">Lihat produk</GlassLink>
            </span>
            <button
              onClick={() => setOpen((v) => !v)}
              aria-label={open ? "Tutup menu" : "Buka menu"}
              aria-expanded={open}
              className="grid size-10 place-items-center rounded-full border border-white/30 transition duration-300 hover:bg-white/15 lg:hidden"
            >
              {open ? <FaXmark className="size-4" /> : <FaBars className="size-4" />}
            </button>
          </div>
        </header>

        {open && (
          <div className="absolute right-4 top-20 z-20 w-56 rounded-2xl bg-white p-2 lg:hidden text-sm text-[#141414] shadow-2xl md:right-6">
            {NAV.map((n) => (
              <a key={n.label} href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-2.5 hover:bg-hm-sand">
                {n.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-1 flex-col justify-end gap-10 pb-12 pt-24 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <WordReveal
              key={video.id}
              as="h1"
              text={video.title}
              className="font-display text-5xl font-medium leading-[1.04] tracking-[-0.035em] md:text-7xl"
            />
            <p className="mt-6 max-w-lg text-lg text-white/80 md:text-xl">
              Teknologi batik, pengetahuan produk, pendampingan AI, dan kemudahan digital commerce dalam satu ekosistem.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <GlassLink href="#kebutuhan" variant="filled" tint="#8c5a2f">
                Mulai sekarang
              </GlassLink>
              <GlassLink href="#produk">Jelajahi produk</GlassLink>
            </div>
          </div>
        </div>
      </div>

      {/* Dot pemilih video di tengah bawah. Tombol biasa (bukan kaca) supaya tidak menambah backdrop-filter di atas video. */}
      <div role="tablist" aria-label="Pilih video latar" className="absolute inset-x-0 bottom-4 z-20 flex justify-center gap-1">
        {VIDEOS.map((v, i) => {
          const on = i === active;
          return (
            <button
              key={v.id}
              type="button"
              role="tab"
              aria-selected={on}
              aria-label={`Video ${i + 1}: ${v.label}`}
              onClick={() => setActive(i)}
              className="group grid h-6 place-items-center px-1"
            >
              <span className={`block h-2 rounded-full transition-all duration-300 ${on ? "w-6 bg-white" : "w-2 bg-white/45 group-hover:bg-white/75"}`} />
            </button>
          );
        })}
      </div>

      {/* Tombol bisu/bunyi video latar di kanan bawah. */}
      <button
        type="button"
        data-sound-toggle
        onClick={toggleSound}
        aria-label={silent ? "Nyalakan suara video" : "Matikan suara video"}
        aria-pressed={!silent}
        className="absolute bottom-3 right-4 z-20 grid size-10 place-items-center rounded-full border border-white/30 bg-hm-deep/30 text-white transition duration-300 hover:bg-white/15 md:right-6"
      >
        {silent ? <FaVolumeXmark className="size-4" /> : <FaVolumeHigh className="size-4" />}
      </button>
    </section>
    {/* Di luar <section> agar swipe hero tidak ikut terpicu dari navbar mengambang. */}
    <FloatingNav watch={headerRef} items={NAV} />
    </>
  );
}
