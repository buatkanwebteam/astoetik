"use client";

import { useEffect, useState, type CSSProperties, type RefObject } from "react";
import { Glass } from "glisse";
import { FaBars, FaXmark } from "react-icons/fa6";

/**
 * Navbar mengambang: setelah header hero lewat saat scroll, hanya oval menu tengah yang ikut turun,
 * sebagai kaca transparan glossy. Disembunyikan dengan digeser ke luar layar (bukan sekadar opacity 0),
 * supaya backdrop-filter-nya ikut dimatikan oleh useGlassScrollPerf saat tidak terlihat.
 */
export function FloatingNav({ watch, items }: { watch: RefObject<HTMLElement | null>; items: { href: string; label: string }[] }) {
  const [show, setShow] = useState(false);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    const el = watch.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      const past = !e.isIntersecting && e.boundingClientRect.top < 0;
      setShow(past);
      if (!past) setOpen(false);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [watch]);

  // Kaca coklat tembus pandang (bukan abu-abu bawaan) supaya teks putih terbaca di section terang maupun gelap.
  const tint = {
    "--lg-glass": "rgb(42 25 14 / 0.6)",
    "--lg-blur": "12px",
    "--lg-edge": "rgb(255 255 255 / 0.22)",
  } as CSSProperties;

  const link =
    "relative py-1 text-white/85 transition-colors duration-300 hover:text-white after:absolute after:inset-x-0 after:-bottom-0.5 after:h-px after:origin-left after:scale-x-0 after:bg-hm-gold after:transition-transform after:duration-300 hover:after:scale-x-100";

  return (
    <div
      aria-hidden={!show}
      inert={!show}
      // Layar kecil: tombol "Menu" di pojok kiri atas. Desktop (lg): oval menu di tengah.
      className={`pointer-events-none fixed inset-x-0 top-4 z-50 flex justify-start px-4 transition duration-500 ease-out motion-reduce:transition-none lg:justify-center ${
        show ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-[200%] opacity-0"
      }`}
    >
      <div className={`relative ${show ? "pointer-events-auto" : ""}`}>
        <Glass
          data-theme="dark"
          style={tint}
          className="overflow-hidden rounded-full shadow-[0_14px_34px_-14px_rgba(20,12,6,.6),inset_0_1px_0_rgba(255,255,255,.35),inset_0_-1px_0_rgba(255,255,255,.08)] ring-1 ring-white/20"
        >
          {/* Kilau glossy: sorot lembut di separuh atas oval. */}
          <span aria-hidden className="pointer-events-none absolute inset-0 rounded-full bg-gradient-to-b from-white/20 via-white/[.04] via-50% to-transparent" />

          <nav className="relative hidden items-center gap-6 whitespace-nowrap px-5 py-2.5 text-sm text-white lg:flex" aria-label="Menu utama (mengambang)">
            {items.map((n) => (
              <a key={n.label} href={n.href} className={link}>
                {n.label}
              </a>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-label={open ? "Tutup menu" : "Buka menu"}
            aria-expanded={open}
            className="relative flex items-center gap-2 px-5 py-2.5 text-sm text-white lg:hidden"
          >
            {open ? <FaXmark className="size-4" /> : <FaBars className="size-4" />}
            Menu
          </button>
        </Glass>

        {open && (
          <div className="absolute left-0 top-full mt-2 w-56 rounded-2xl bg-white p-2 text-sm text-[#141414] shadow-2xl lg:hidden">
            {items.map((n) => (
              <a key={n.label} href={n.href} onClick={() => setOpen(false)} className="block rounded-xl px-4 py-2.5 hover:bg-hm-sand">
                {n.label}
              </a>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
