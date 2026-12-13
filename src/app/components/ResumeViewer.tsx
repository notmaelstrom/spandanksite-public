'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';

type ResumeVersionId = 'rtl' | 'embedded';

type ResumeVersion = {
  id: ResumeVersionId;
  label: string;
  focus: string;
  svg: string;
  pdf: string;
  downloadName: string;
  alt: string;
};

const VERSIONS: ResumeVersion[] = [
  {
    id: 'rtl',
    label: 'Digital Design & RTL',
    focus: 'Focused on RTL, FPGA/ASIC design, and verification (RISC-V SoC, RetroMP3, To-Go Bot).',
    svg: '/resume/rtl.svg',
    pdf: '/resume/Spandan-Kottakota-Resume-RTL.pdf',
    downloadName: 'Spandan-Kottakota-Resume-RTL.pdf',
    alt: 'Spandan Kottakota resume — Digital Design and RTL focus',
  },
  {
    id: 'embedded',
    label: 'Embedded & Hardware',
    focus: 'Focused on embedded systems, firmware, TinyML, and PCB design (RetroMP3, Room-Aware Music Controller, AirAmp, To-Go Bot).',
    svg: '/resume/embedded.svg',
    pdf: '/resume/Spandan-Kottakota-Resume-Embedded.pdf',
    downloadName: 'Spandan-Kottakota-Resume-Embedded.pdf',
    alt: 'Spandan Kottakota resume — Embedded and Hardware focus',
  },
];

const ZOOM_STEPS = [1, 1.6, 2.2] as const;
const BAR_HEIGHT = '3rem';
const barBtn = 'p-1.5 sm:p-2 rounded-full text-pill-text hover:bg-pill-hover disabled:opacity-35 disabled:hover:bg-transparent transition-colors';

const isVersion = (value: string | null): value is ResumeVersionId =>
  VERSIONS.some(version => version.id === value);

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function ResumeViewer() {
  const [selected, setSelected] = useState<ResumeVersionId>('rtl');
  const [zoomIndex, setZoomIndex] = useState(0);
  const [nativeFullscreen, setNativeFullscreen] = useState(false);
  const [overlayFullscreen, setOverlayFullscreen] = useState(false);
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const zoom = ZOOM_STEPS[zoomIndex];
  const isFullscreen = nativeFullscreen || overlayFullscreen;

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('version');
    if (isVersion(fromUrl)) {
      // Read after mount so the prerendered page stays static for every visitor.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelected(fromUrl);
    }
  }, []);

  useEffect(() => {
    const onFullscreenChange = () => {
      const el = document.fullscreenElement;
      setNativeFullscreen(!!el && !!frameRef.current?.contains(el));
    };
    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!overlayFullscreen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOverlayFullscreen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener('keydown', onKey);
    };
  }, [overlayFullscreen]);

  const choose = (id: ResumeVersionId) => {
    setSelected(id);
    setZoomIndex(0);
    const el = scrollRef.current;
    if (el && (el.scrollTop || el.scrollLeft)) el.scrollTo({ top: 0, left: 0 });
    const url = new URL(window.location.href);
    url.searchParams.set('version', id);
    window.history.replaceState(null, '', url);
  };

  const toggleFullscreen = () => {
    if (nativeFullscreen) document.exitFullscreen();
    else if (overlayFullscreen) setOverlayFullscreen(false);
    else if (document.fullscreenEnabled && frameRef.current) frameRef.current.requestFullscreen();
    else setOverlayFullscreen(true);
  };

  const stepZoom = (delta: number) => {
    setZoomIndex(i => Math.min(Math.max(i + delta, 0), ZOOM_STEPS.length - 1));
  };

  const current = VERSIONS.find(version => version.id === selected) ?? VERSIONS[0];

  return (
    <div>
      {/* Controls: 2-column segmented switcher on phones so nothing wraps unevenly, single flex row from sm up */}
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-4 mb-4">
        <div role="tablist" aria-label="Resume version" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-3">
          {VERSIONS.map(version => {
            const active = version.id === current.id;
            return (
              <button
                key={version.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => choose(version.id)}
                className={`px-2.5 sm:px-4 py-2 rounded-full text-xs min-[390px]:text-sm sm:text-base text-center transition-colors ${
                  active
                    ? 'bg-accent text-[var(--bg)]'
                    : 'bg-pill text-pill-text hover:bg-pill-hover'
                }`}
              >
                {version.label}
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-end sm:gap-3">
          <a
            href={current.pdf}
            download={current.downloadName}
            className="inline-flex items-center justify-center gap-2 px-3 sm:px-4 py-2 rounded-full bg-pill text-pill-text hover:bg-pill-hover text-xs min-[390px]:text-sm sm:text-base transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </svg>
            Download PDF
          </a>
          <a
            href={current.pdf}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2 rounded-full border border-[var(--card-border)] bg-[var(--card-bg)] text-pill-text hover:border-accent hover:text-accent text-xs min-[390px]:text-sm sm:text-base transition-colors"
          >
            Open PDF <span aria-hidden="true" className="text-accent">↗</span>
          </a>
        </div>
      </div>

      <p className="text-sm text-muted mb-5 sm:mb-6">{current.focus}</p>

      {/* Edge-to-edge on phones (-mx-5) to reclaim ~40px of width for readable vector text */}
      <div
        ref={frameRef}
        role="tabpanel"
        aria-label={current.label}
        className={`flex flex-col overflow-hidden border border-[var(--card-border)] shadow-[var(--card-shadow)] bg-pill ${
          isFullscreen
            ? 'bg-black border-0 rounded-none'
            : '-mx-5 sm:mx-0 rounded-md sm:rounded-lg'
        } ${overlayFullscreen ? 'fixed inset-0 z-[100]' : ''}`}
      >
        <div
          ref={scrollRef}
          style={isFullscreen ? undefined : { aspectRatio: '612 / 792' }}
          className={`min-h-0 w-full ${
            isFullscreen
              ? zoom > 1
                ? 'flex-1 overflow-auto overscroll-contain'
                : 'flex-1 flex items-center justify-center overflow-hidden'
              : zoom > 1
                ? 'overflow-auto overscroll-contain'
                : 'overflow-hidden'
          }`}
        >
          <div
            className="bg-white slide-paper mx-auto"
            style={{
              width: zoom > 1 ? `${zoom * 100}%` : '100%',
              maxWidth: isFullscreen && zoom === 1 ? `calc((100dvh - ${BAR_HEIGHT}) * 612 / 792)` : undefined,
            }}
          >
            <Image
              key={current.svg}
              src={current.svg}
              alt={current.alt}
              width={612}
              height={792}
              unoptimized
              preload
              className="w-full h-auto block"
            />
          </div>
        </div>

        {/* Viewer bar matching SlideDeck: vector zoom controls + fullscreen */}
        <div className="flex shrink-0 items-center justify-between gap-2 px-2.5 bg-pill text-pill-text" style={{ height: BAR_HEIGHT }}>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => stepZoom(-1)}
              disabled={zoomIndex === 0}
              className={barBtn}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Icon d="M5 10h10" />
            </button>
            <button
              type="button"
              onClick={() => setZoomIndex(i => (i === 0 ? 1 : 0))}
              className="px-2 py-1 rounded-full font-mono text-xs tabular-nums text-pill-text hover:bg-pill-hover transition-colors"
              aria-label={zoom === 1 ? 'Zoom in to 160%' : 'Reset zoom to 100%'}
              title={zoom === 1 ? 'Zoom in' : 'Reset zoom'}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={() => stepZoom(1)}
              disabled={zoomIndex === ZOOM_STEPS.length - 1}
              className={barBtn}
              aria-label="Zoom in"
              title="Zoom in"
            >
              <Icon d="M10 5v10M5 10h10" />
            </button>
            {zoom > 1 && (
              <span className="ml-1.5 text-xs text-muted hidden min-[420px]:inline">Scroll to pan</span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <a
              href={current.pdf}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm text-pill-text hover:bg-pill-hover transition-colors"
              aria-label="Open PDF in new tab"
            >
              PDF <span aria-hidden="true">↗</span>
            </a>
            <button
              type="button"
              onClick={toggleFullscreen}
              className={barBtn}
              aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
              title={isFullscreen ? 'Exit full screen' : 'Full screen'}
            >
              <Icon d={isFullscreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5'} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
