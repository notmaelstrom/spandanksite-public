'use client';

import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { fullscreenIcon, useFullscreen } from './useFullscreen';
import { usePageZoom } from './usePageZoom';

type ResumeVersionId = 'rtl' | 'embedded';

type ResumeVersion = {
  id: ResumeVersionId;
  label: string;
  focus: string;
  svg: string;
  pdf: string;
  alt: string;
};

const VERSIONS: ResumeVersion[] = [
  {
    id: 'rtl',
    label: 'Digital Design & RTL',
    focus: 'Focused on RTL, FPGA/ASIC design, and verification (RISC-V SoC, RetroMP3, To-Go Bot).',
    svg: '/resume/rtl.svg',
    pdf: '/resume/Spandan-Kottakota-Resume-RTL.pdf',
    alt: 'Spandan Kottakota resume — Digital Design and RTL focus',
  },
  {
    id: 'embedded',
    label: 'Embedded & Hardware',
    focus: 'Focused on embedded systems, firmware, TinyML, and PCB design (RetroMP3, Room-Aware Music Controller, AirAmp, To-Go Bot).',
    svg: '/resume/embedded.svg',
    pdf: '/resume/Spandan-Kottakota-Resume-Embedded.pdf',
    alt: 'Spandan Kottakota resume — Embedded and Hardware focus',
  },
];

const BAR_HEIGHT = '3rem';
const barBtn = 'tap-area-y p-1.5 sm:p-2 rounded-full text-pill-text hover:bg-pill-hover disabled:opacity-35 disabled:hover:bg-transparent transition-colors';

const isVersion = (value: string | null): value is ResumeVersionId =>
  VERSIONS.some(version => version.id === value);

const Icon = ({ d }: { d: string }) => (
  <svg width="18" height="18" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

export default function ResumeViewer() {
  const [selected, setSelected] = useState<ResumeVersionId>('rtl');
  const frameRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);

  const { isFullscreen, overlay, toggle: toggleFullscreen, closeOverlay } = useFullscreen(frameRef);
  const { zoom, pageWidth, zoomIn, zoomOut, toggleZoom, resetZoom } = usePageZoom(scrollRef, pageRef, { isFullscreen });

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('version');
    if (isVersion(fromUrl)) {
      // Read after mount so the prerendered page stays static for every visitor.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelected(fromUrl);
    }
  }, []);

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeOverlay();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay, closeOverlay]);

  const choose = (id: ResumeVersionId) => {
    setSelected(id);
    resetZoom();
    const el = scrollRef.current;
    if (el && (el.scrollTop || el.scrollLeft)) el.scrollTo({ top: 0, left: 0 });
    const url = new URL(window.location.href);
    url.searchParams.set('version', id);
    window.history.replaceState(null, '', url);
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
            download={current.pdf.replace('/resume/', '')}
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
        } ${overlay ? 'fixed inset-0 z-[100]' : ''}`}
      >
        <div
          ref={scrollRef}
          style={isFullscreen ? undefined : { aspectRatio: '612 / 792' }}
          className={`zoom-region min-h-0 w-full touch-pan-x touch-pan-y ${
            isFullscreen
              ? zoom > 1
                ? 'flex flex-1 overflow-auto overscroll-contain'
                : 'flex-1 flex items-center justify-center overflow-hidden'
              : zoom > 1
                ? 'overflow-auto overscroll-contain'
                : 'overflow-hidden'
          }`}
        >
          <div
            ref={pageRef}
            className={`bg-white slide-paper ${isFullscreen && zoom > 1 ? 'm-auto shrink-0' : 'mx-auto'}`}
            style={{
              width: pageWidth,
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
              onClick={zoomOut ?? undefined}
              disabled={!zoomOut}
              className={barBtn}
              aria-label="Zoom out"
              title="Zoom out"
            >
              <Icon d="M5 10h10" />
            </button>
            <button
              type="button"
              onClick={toggleZoom}
              className="tap-area-y px-2 py-1 rounded-full font-mono text-xs tabular-nums text-pill-text hover:bg-pill-hover transition-colors"
              aria-label={zoom === 1 ? 'Zoom in to 160%' : 'Reset zoom to 100%'}
              title={zoom === 1 ? 'Zoom in' : 'Reset zoom'}
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={zoomIn ?? undefined}
              disabled={!zoomIn}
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
              className="tap-area-y inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs sm:text-sm text-pill-text hover:bg-pill-hover transition-colors"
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
              <Icon d={fullscreenIcon(isFullscreen)} />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
