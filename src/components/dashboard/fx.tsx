"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { animate, useInView, useReducedMotion } from "framer-motion";

/**
 * Count-up number, modelled on the reactbits.dev "CountUp" component:
 * a fixed-duration tween written straight to the DOM node (no re-render per frame).
 */
export function CountUp({
  to,
  decimals = 0,
  suffix = "",
  duration = 1.4,
  className,
}: {
  to: number;
  decimals?: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const reduce = useReducedMotion();
  const inView = useInView(ref, { once: true, margin: "0px" });
  const from = useRef(0);

  const fmt = (n: number) =>
    `${n.toLocaleString("id-ID", { minimumFractionDigits: decimals, maximumFractionDigits: decimals })}${suffix}`;

  // Tulis ke DOM hanya bila teks yang tampil benar-benar berubah (tiap penggantian teks = layout + raster ulang).
  const write = (n: number) => {
    const el = ref.current;
    const text = fmt(n);
    if (el && el.textContent !== text) el.textContent = text;
  };

  useEffect(() => {
    write(reduce ? to : 0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Durasi tetap dengan perlambatan di akhir, selesai tepat `duration` detik.
  // (Sebelumnya pegas sangat teredam: untuk angka jutaan ekornya merayap ±10 detik, mengganti teks setiap frame
  // dan membuat scroll dashboard tersendat.)
  useEffect(() => {
    if (reduce) {
      write(to);
      from.current = to;
      return;
    }
    if (!inView) return;
    const controls = animate(from.current, to, {
      duration,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (v) => {
        from.current = v;
        write(v);
      },
    });
    return () => controls.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, to, reduce, duration, decimals, suffix]);

  return <span ref={ref} className={className} aria-label={fmt(to)} />;
}

/**
 * Cursor-following radial glow, modelled on the reactbits.dev "SpotlightCard".
 * The glow layer is purely decorative and never takes pointer events.
 */
export function SpotlightCard({
  children,
  className = "",
  spotlight = "rgba(200,146,59,0.22)",
}: {
  children: ReactNode;
  className?: string;
  spotlight?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

  return (
    <div
      ref={ref}
      onPointerMove={(e) => {
        const el = ref.current;
        if (!el) return;
        const r = el.getBoundingClientRect();
        el.style.setProperty("--sx", `${e.clientX - r.left}px`);
        el.style.setProperty("--sy", `${e.clientY - r.top}px`);
      }}
      onPointerLeave={() => ref.current?.style.setProperty("--so", "0")}
      onPointerEnter={() => ref.current?.style.setProperty("--so", "1")}
      className={`group/spot relative overflow-hidden ${className}`}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-[var(--so,0)] transition-opacity duration-300"
        style={{ background: `radial-gradient(260px circle at var(--sx,50%) var(--sy,50%), ${spotlight}, transparent 70%)` }}
      />
      <div className="relative">{children}</div>
    </div>
  );
}
