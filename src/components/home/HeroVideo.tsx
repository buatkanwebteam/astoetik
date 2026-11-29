"use client";

import { useEffect, useRef, useState } from "react";

// Latar video YouTube lewat IFrame API: tanpa kontrol, tanpa subtitle, loop dari detik `start`,
// dan meminta kualitas HD. Video tidak diunduh ke codebase.
// Satu player dipakai ulang saat video diganti (loadVideoById), jadi hanya ada satu iframe.
interface YTPlayer {
  destroy(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  playVideo(): void;
  mute(): void;
  unMute(): void;
  pauseVideo(): void;
  setVolume(v: number): void;
  setPlaybackQuality(q: string): void;
  loadVideoById(opts: { videoId: string; startSeconds?: number; suggestedQuality?: string }): void;
  unloadModule?(name: string): void;
}
interface YTNamespace {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      playerVars: Record<string, string | number>;
      events: {
        onReady: (e: { target: YTPlayer }) => void;
        onStateChange: (e: { data: number; target: YTPlayer }) => void;
      };
    },
  ) => YTPlayer;
}
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  apiPromise ??= new Promise((resolve) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      resolve(window.YT!);
    };
    const s = document.createElement("script");
    s.src = "https://www.youtube.com/iframe_api";
    s.async = true;
    document.head.appendChild(s);
  });
  return apiPromise;
}

function setSound(p: YTPlayer, on: boolean) {
  try {
    if (on) {
      p.unMute();
      p.setVolume(100);
    } else {
      p.mute();
    }
  } catch {
    /* player belum siap */
  }
}

// `muted`: dikendalikan Hero (default bersuara). Player mencoba autoplay bersuara saat halaman dibuka.
// Jika browser menolaknya (belum ada interaksi pengguna), video tetap jalan bisu lalu otomatis
// dibunyikan pada klik/tombol keyboard pertama. Status tertahan ini dilaporkan lewat `onBlockedChange`.
// Suara hanya terdengar saat hero dominan di layar; saat pindah section suara dimatikan dan video dijeda.
export function HeroVideo({
  videoId,
  start = 0,
  muted = false,
  onBlockedChange,
}: {
  videoId: string;
  start?: number;
  muted?: boolean;
  onBlockedChange?: (blocked: boolean) => void;
}) {
  const frame = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const inView = useRef(true);
  // Hero terlihat minimal setengah layar: syarat suara boleh terdengar.
  const audible = useRef(true);
  const mutedRef = useRef(muted);
  // Browser menolak autoplay bersuara; menunggu interaksi pengguna.
  const blocked = useRef(false);
  const onBlockedRef = useRef(onBlockedChange);
  const playerRef = useRef<YTPlayer | null>(null);
  const ready = useRef(false);
  // Video yang diminta sekarang dan video yang sudah dimuat player.
  const want = useRef({ videoId, start });
  const loaded = useRef(videoId);
  // Video baru ditampilkan saat benar-benar playing, supaya tombol play/loading YouTube tidak pernah terlihat.
  const [visible, setVisible] = useState(false);

  // Buat player sekali saja.
  useEffect(() => {
    let player: YTPlayer | undefined;
    let cancelled = false;
    let probe: ReturnType<typeof setTimeout> | undefined;
    // Sudah pernah benar-benar playing sejak player dibuat.
    let started = false;
    const wantsSound = () => !mutedRef.current && audible.current;
    // Bunyikan hanya jika tidak dibisukan, hero dominan di layar, dan browser mengizinkan; selain itu bisu.
    const applyAudio = (p: YTPlayer) => setSound(p, wantsSound() && !blocked.current);

    // Interaksi pertama setelah autoplay bersuara ditolak: bunyikan.
    const unlock = (e: Event) => {
      // Enter/Spasi pada tombol speaker memicu klik; biarkan klik itu yang membuka kunci.
      if (e.type === "keydown" && (e.target as Element | null)?.closest?.("[data-sound-toggle]")) return;
      stopListening();
      blocked.current = false;
      onBlockedRef.current?.(false);
      const p = playerRef.current;
      if (p && ready.current) applyAudio(p);
    };
    const stopListening = () => {
      window.removeEventListener("click", unlock);
      window.removeEventListener("keydown", unlock);
    };
    // Autoplay bersuara ditolak: jalankan bisu dulu, tunggu interaksi.
    const fallback = (p: YTPlayer) => {
      if (blocked.current) return;
      blocked.current = true;
      onBlockedRef.current?.(true);
      setSound(p, false);
      p.playVideo();
      window.addEventListener("click", unlock);
      window.addEventListener("keydown", unlock);
    };

    const syncWanted = (p: YTPlayer) => {
      const w = want.current;
      if (loaded.current === w.videoId) return false;
      loaded.current = w.videoId;
      setVisible(false);
      p.loadVideoById({ videoId: w.videoId, startSeconds: w.start, suggestedQuality: "hd720" });
      return true;
    };

    loadApi().then((YT) => {
      if (cancelled || !host.current) return;
      const mount = document.createElement("div");
      host.current.appendChild(mount);
      const first = want.current;
      loaded.current = first.videoId;
      player = playerRef.current = new YT.Player(mount, {
        videoId: first.videoId,
        playerVars: {
          autoplay: 1,
          mute: wantsSound() ? 0 : 1,
          controls: 0,
          disablekb: 1,
          fs: 0,
          iv_load_policy: 3,
          cc_load_policy: 0, // subtitle mati
          modestbranding: 1,
          rel: 0,
          playsinline: 1,
          start: first.start,
          vq: "hd720",
        },
        events: {
          onReady: (e) => {
            ready.current = true;
            applyAudio(e.target);
            e.target.setPlaybackQuality("hd720");
            // Pengguna mungkin sudah mengganti video sebelum player siap.
            if (!syncWanted(e.target)) e.target.playVideo();
            // Belum playing setelah jeda singkat padahal minta bersuara: autoplay bersuara ditolak browser.
            const t = e.target;
            probe = setTimeout(() => {
              if (!started && inView.current && wantsSound()) fallback(t);
            }, 1500);
          },
          onStateChange: (e) => {
            // Terapkan ulang status suara di setiap perubahan status (play, pause, loop, ganti video).
            applyAudio(e.target);
            if (e.data === 1) {
              started = true;
              e.target.setPlaybackQuality("hd720"); // playing
              setVisible(true);
            }
            if (e.data === 2 && !started && inView.current && wantsSound() && !blocked.current) {
              // Dijeda browser sebelum sempat jalan karena bersuara: langsung jalan bisu.
              setVisible(false);
              fallback(e.target);
              return;
            }
            if (e.data === 2 || e.data === 5) {
              // paused / cued: sembunyikan lalu paksa jalan lagi
              setVisible(false);
              if (inView.current) e.target.playVideo();
            }
            if (e.data === 0) {
              // ended: ulang dari detik `start` video yang sedang aktif
              e.target.seekTo(want.current.start, true);
              e.target.playVideo();
            }
          },
        },
      });
    });

    // Hemat CPU/GPU: jeda video saat hero tidak terlihat.
    // Suara dimatikan begitu hero kurang dari setengah layar (pengguna sudah pindah section).
    const el = frame.current;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = entry.isIntersecting;
        audible.current = entry.intersectionRatio >= 0.5;
        const p = playerRef.current;
        if (!p || !ready.current) return;
        applyAudio(p);
        try {
          if (entry.isIntersecting) p.playVideo();
          else p.pauseVideo();
        } catch {
          /* player belum siap */
        }
      },
      { threshold: [0, 0.5] },
    );
    if (el) io.observe(el);

    return () => {
      cancelled = true;
      clearTimeout(probe);
      stopListening();
      io.disconnect();
      playerRef.current = null;
      ready.current = false;
      player?.destroy();
    };
  }, []);

  // Ganti video: muat ke player yang sama.
  useEffect(() => {
    want.current = { videoId, start };
    const p = playerRef.current;
    if (!p || !ready.current || loaded.current === videoId) return;
    loaded.current = videoId;
    setVisible(false);
    p.loadVideoById({ videoId, startSeconds: start, suggestedQuality: "hd720" });
  }, [videoId, start]);

  // Bisu/bunyi diubah dari Hero (interaksi pertama atau tombol speaker).
  useEffect(() => {
    mutedRef.current = muted;
    const p = playerRef.current;
    if (p && ready.current) setSound(p, !muted && audible.current && !blocked.current);
  }, [muted]);

  useEffect(() => {
    onBlockedRef.current = onBlockedChange;
  }, [onBlockedChange]);

  return (
    <div ref={frame} className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden>
      {/* Diperbesar dari tengah; navbar blur menutupi sisa logo di kiri atas video. */}
      <div
        ref={host}
        className={`absolute left-1/2 top-1/2 h-[max(100vh,56.25vw)] w-[max(100vw,177.78vh)] origin-center -translate-x-1/2 -translate-y-1/2 scale-[1.35] [&_iframe]:h-full [&_iframe]:w-full [&_iframe]:border-0 transition-opacity duration-700 ${visible ? "opacity-100" : "opacity-0"}`}
      />
    </div>
  );
}
