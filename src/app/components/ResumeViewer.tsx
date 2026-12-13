'use client';

import Image from 'next/image';
import { useEffect, useState } from 'react';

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

const isVersion = (value: string | null): value is ResumeVersionId =>
  VERSIONS.some(version => version.id === value);

export default function ResumeViewer() {
  const [selected, setSelected] = useState<ResumeVersionId>('rtl');

  useEffect(() => {
    const fromUrl = new URLSearchParams(window.location.search).get('version');
    if (isVersion(fromUrl)) {
      // Read after mount so the prerendered page stays static for every visitor.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setSelected(fromUrl);
    }
  }, []);

  const choose = (id: ResumeVersionId) => {
    setSelected(id);
    const url = new URL(window.location.href);
    url.searchParams.set('version', id);
    window.history.replaceState(null, '', url);
  };

  const current = VERSIONS.find(version => version.id === selected) ?? VERSIONS[0];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
        <div role="tablist" aria-label="Resume version" className="flex flex-wrap gap-2.5 sm:gap-3">
          {VERSIONS.map(version => {
            const active = version.id === current.id;
            return (
              <button
                key={version.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => choose(version.id)}
                className={`px-4 py-2 rounded-full text-sm sm:text-base transition-colors ${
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

        <div className="flex items-center gap-3">
          <a
            href={current.pdf}
            download={current.downloadName}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-pill text-pill-text hover:bg-pill-hover text-sm sm:text-base transition-colors"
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
            className="text-sm text-muted hover:text-accent hover-underline transition-colors"
          >
            Open PDF ↗
          </a>
        </div>
      </div>

      <p className="text-sm text-muted mb-6">{current.focus}</p>

      <div
        role="tabpanel"
        aria-label={current.label}
        className="overflow-hidden rounded-lg border border-[var(--card-border)] shadow-[var(--card-shadow)] bg-white slide-paper"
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
  );
}
