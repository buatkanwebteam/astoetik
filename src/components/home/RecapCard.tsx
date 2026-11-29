"use client";

import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { FaArrowRightLong, FaArrowUpRightFromSquare, FaChevronLeft, FaChevronRight, FaXmark } from "react-icons/fa6";

export interface Slide {
  src: string;
  alt: string;
  width: number;
  height: number;
  /** Teks di bawah foto (opsional). */
  caption?: string;
}

export interface Gallery {
  kicker: string;
  title: string;
  desc: string;
  note: string;
  /** Judul kecil dan judul besar di pop up. */
  modalKicker: string;
  modalTitle: string;
  slides: Slide[];
  /** Tautan luar opsional di bagian bawah pop up. */
  link?: { href: string; label: string };
}

/** Event Recap: dokumentasi TIJOS 2026. */
export const RECAP: Gallery = {
  kicker: "Dokumentasi",
  title: "Event Recap",
  desc: "Dokumentasi kegiatan, pameran, dan kolaborasi.",
  note: "Lihat foto kegiatan TIJOS 2026.",
  modalKicker: "Event Recap",
  modalTitle: "TIJOS 2026",
  slides: [4, 2, 1, 3].map((n, idx) => ({
    src: `/home/recap/tijos-${n}.jpeg`,
    alt: `Recap TIJOS, Universitas Negeri Yogyakarta, foto ${idx + 1} dari 4`,
    width: 1009,
    height: 1280,
  })),
};

// Sampul Majalah Astoetik edisi 1 (Juni 2016) sampai 17 (Desember 2024). Sumber: public/home/majalah/Majalah Astoetik.docx
const MAJALAH_SIZES: [number, number, string?][] = [
  [346, 447], [347, 484], [358, 506], [360, 506], [413, 582], [432, 590], [411, 587], [358, 515], [361, 512],
  [363, 511], [366, 518], [366, 516], [366, 522], [363, 522], [363, 518], [373, 524, "jpeg"], [385, 546, "jpeg"],
];

/** Blog & Majalah: sampul seluruh edisi Majalah Astoetik. */
export const MAJALAH: Gallery = {
  kicker: "Majalah digital",
  title: "Blog & Majalah",
  desc: `${MAJALAH_SIZES.length} edisi Majalah Astoetik, dari 2016 hingga 2024.`,
  note: "Lihat sampul setiap edisi majalah.",
  modalKicker: "Blog & Majalah",
  modalTitle: "Majalah Astoetik",
  slides: MAJALAH_SIZES.map(([width, height, ext = "png"], idx) => ({
    src: `/home/majalah/edisi-${idx + 1}.${ext}`,
    alt: `Sampul Majalah Astoetik Edisi ${idx + 1}`,
    caption: `Edisi ${idx + 1}`,
    width,
    height,
  })),
  link: { href: "https://www.astoetik.com/majalah/", label: "Baca di astoetik.com" },
};

/** Kartu galeri (Event Recap, Blog & Majalah): klik untuk membuka pop up slide foto. */
export function GalleryCard({ gallery: g, className, bg }: { gallery: Gallery; className: string; bg: string }) {
  const [open, setOpen] = useState(false);
  const [i, setI] = useState(0);
  const total = g.slides.length;

  const prev = useCallback(() => setI((v) => (v + total - 1) % total), [total]);
  const next = useCallback(() => setI((v) => (v + 1) % total), [total]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
      else if (e.key === "ArrowLeft") prev();
      else if (e.key === "ArrowRight") next();
    };
    const prevBody = document.body.style.overflow;
    const prevHtml = document.documentElement.style.overflow;
    document.body.style.overflow = "hidden";
    document.documentElement.style.overflow = "hidden";
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevBody;
      document.documentElement.style.overflow = prevHtml;
      window.removeEventListener("keydown", onKey);
    };
  }, [open, prev, next]);

  const slide = g.slides[i];

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setI(0);
          setOpen(true);
        }}
        aria-haspopup="dialog"
        aria-label={`Buka foto ${g.title}`}
        className={`${className} ${bg} w-full cursor-pointer text-left transition hover:-translate-y-1`}
      >
        <span aria-hidden className="pointer-events-none absolute -right-14 -top-14 size-56 rounded-full bg-white/15" />
        <span aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-52 w-64 rounded-[50%] bg-white/10" />
        <p className="relative text-[11px] font-semibold uppercase tracking-[0.2em] text-white/85">{g.kicker}</p>
        <h3 className="relative mt-4 font-display text-4xl font-semibold tracking-tight">{g.title}</h3>
        <p className="relative mt-2 max-w-[16rem] text-sm leading-snug text-white/90">{g.desc}</p>
        <div className="relative mt-auto flex items-end justify-between gap-4 pt-8">
          <p className="max-w-[12rem] text-xs leading-snug text-white/70">{g.note}</p>
          <FaArrowRightLong className="size-7 shrink-0 text-white/90" aria-hidden />
        </div>
      </button>

      {open &&
        createPortal(
          <div
            data-lenis-prevent
            role="dialog"
            aria-modal="true"
            aria-label={g.title}
            className="fixed inset-0 z-[9999] grid place-items-center overscroll-contain bg-hm-deep/40 p-3 backdrop-blur-md"
            onClick={() => setOpen(false)}
          >
            <div className="relative flex max-h-[96vh] w-full max-w-lg flex-col rounded-3xl bg-white p-4 text-[#141414] shadow-2xl md:p-5" onClick={(e) => e.stopPropagation()}>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Tutup"
                className="absolute right-3 top-3 z-10 grid size-9 place-items-center rounded-full border border-hm-dark/20 bg-white hover:bg-hm-gold/30"
              >
                <FaXmark className="size-4" />
              </button>
              <p className="text-xs uppercase tracking-[0.25em] text-hm-mid">{g.modalKicker}</p>
              <h2 className="mb-3 mt-0.5 pr-10 font-display text-2xl font-medium tracking-[-0.03em]">{g.modalTitle}</h2>

              <div className="relative min-h-0 flex-1">
                <Image
                  key={slide.src}
                  src={slide.src}
                  alt={slide.alt}
                  width={slide.width}
                  height={slide.height}
                  sizes="(min-width: 512px) 480px, 92vw"
                  priority
                  className={`mx-auto h-auto w-auto max-w-full rounded-2xl object-contain ${
                    g.link ? "max-h-[calc(96vh-15rem)]" : "max-h-[calc(96vh-11rem)]"
                  }`}
                />
                <button
                  type="button"
                  onClick={prev}
                  aria-label="Foto sebelumnya"
                  className="absolute left-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow ring-1 ring-black/10 hover:bg-white"
                >
                  <FaChevronLeft className="size-4" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={next}
                  aria-label="Foto berikutnya"
                  className="absolute right-2 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/85 shadow ring-1 ring-black/10 hover:bg-white"
                >
                  <FaChevronRight className="size-4" aria-hidden />
                </button>
              </div>

              {slide.caption && (
                <p className="mt-2 text-center text-sm font-medium text-hm-dark">
                  {slide.caption}
                  <span className="ml-1.5 font-normal text-hm-muted">
                    / {total}
                  </span>
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center justify-center gap-2" role="tablist" aria-label="Pilih foto">
                {g.slides.map((s, n) => (
                  <button
                    key={s.src}
                    type="button"
                    role="tab"
                    aria-selected={n === i}
                    aria-label={s.caption ?? `Foto ${n + 1}`}
                    onClick={() => setI(n)}
                    className={`h-2 rounded-full transition-all ${n === i ? "w-6 bg-hm-dark" : "w-2 bg-hm-dark/25 hover:bg-hm-dark/50"}`}
                  />
                ))}
              </div>

              {g.link && (
                <a
                  href={g.link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mx-auto mt-3 inline-flex items-center gap-2 rounded-full border border-hm-dark/20 px-4 py-2 text-sm text-hm-dark transition hover:bg-hm-gold/30"
                >
                  {g.link.label}
                  <FaArrowUpRightFromSquare className="size-3" aria-hidden />
                </a>
              )}
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}
