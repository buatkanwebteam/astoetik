"use client";

import Lenis from "lenis";
import { useEffect } from "react";

/** Scroll halus (inersia) untuk halaman publik. Dimatikan bila pengguna meminta gerak berkurang. */
export function SmoothScroll() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const lenis = new Lenis({ lerp: 0.1, wheelMultiplier: 1, anchors: true });
    let raf = 0;
    const tick = (t: number) => {
      lenis.raf(t);
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      lenis.destroy();
    };
  }, []);

  useGlassScrollPerf();
  return null;
}

/**
 * Kaca glisse memakai backdrop-filter dengan filter SVG (refraksi) yang dihitung ulang setiap frame
 * saat latar di belakangnya bergerak (video hero, scroll, track timeline). Beberapa kaca sekaligus
 * membuat scroll hero -> Tentang turun ke ~30fps. Dua langkah tanpa mengubah tampilan diam:
 * 1. Kaca di luar viewport tidak menggambar backdrop-filter sama sekali (memang tidak terlihat).
 * 2. Selama scroll berjalan, lensa SVG dilepas sementara (blur + saturate tetap), lalu kembali
 *    begitu scroll berhenti. Lihat aturan di globals.css.
 */
function useGlassScrollPerf() {
  useEffect(() => {
    const root = document.documentElement;
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) e.target.toggleAttribute("data-glass-off", !e.isIntersecting);
    });
    const watch = (scope: ParentNode) => scope.querySelectorAll(".lg-glass").forEach((el) => io.observe(el));
    watch(document);
    // Kaca yang muncul belakangan (mis. setelah ganti tab/mode) ikut dipantau.
    const mo = new MutationObserver((records) => {
      for (const r of records)
        r.addedNodes.forEach((n) => {
          if (!(n instanceof Element)) return;
          if (n.classList.contains("lg-glass")) io.observe(n);
          watch(n);
        });
    });
    mo.observe(document.body, { childList: true, subtree: true });

    let idle = 0;
    const onScroll = () => {
      if (!idle) root.setAttribute("data-scrolling", "");
      clearTimeout(idle);
      idle = window.setTimeout(() => {
        idle = 0;
        root.removeAttribute("data-scrolling");
      }, 250);
    };
    window.addEventListener("scroll", onScroll, { passive: true });

    return () => {
      io.disconnect();
      mo.disconnect();
      window.removeEventListener("scroll", onScroll);
      clearTimeout(idle);
      root.removeAttribute("data-scrolling");
      document.querySelectorAll("[data-glass-off]").forEach((el) => el.removeAttribute("data-glass-off"));
    };
  }, []);
}
