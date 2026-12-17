'use client';

import { useRef, useState } from 'react';
import { sizedLoader } from './sizedImageLoader';
import { fullscreenIcon, useFullscreen } from './useFullscreen';

type DemoVideoProps = {
  src: string;
  title: string;
  // A still shown before playback (iPhone Safari otherwise shows a black box with preload="metadata").
  // A photo under one of image-sizes.json's folders, served from its 1920px build-time size.
  poster?: string;
};

const BAR_HEIGHT = '3rem';
const buttonClass = 'tap-area-y p-2 rounded-full text-pill-text hover:bg-pill-hover transition-colors';

const Icon = ({ d, fill = 'none' }: { d: string; fill?: string }) => (
  <svg width="20" height="20" viewBox="0 0 20 20" fill={fill} stroke={fill === 'none' ? 'currentColor' : 'none'} strokeWidth="1.5" aria-hidden="true">
    <path d={d} />
  </svg>
);

function formatTime(seconds: number) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

// Custom-controlled video player matching SlideDeck's bar and fullscreen behavior,
// so there are no greyed-out native controls and the custom cursor works in fullscreen.
export default function DemoVideo({ src, title, poster }: DemoVideoProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const { isFullscreen, overlay, toggle: toggleFullscreen, closeOverlay } = useFullscreen(rootRef, { rootOnly: true });

  const togglePlay = () => {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) void video.play();
    else video.pause();
  };

  const toggleMute = () => {
    const video = videoRef.current;
    if (!video) return;
    video.muted = !video.muted;
    setMuted(video.muted);
  };

  const seekBy = (delta: number) => {
    const video = videoRef.current;
    if (!video) return;
    video.currentTime = Math.min(Math.max(video.currentTime + delta, 0), video.duration || 0);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    const actions: Record<string, () => void> = {
      ' ': togglePlay,
      k: togglePlay,
      ArrowLeft: () => seekBy(-5),
      ArrowRight: () => seekBy(5),
      m: toggleMute,
      f: toggleFullscreen,
      Escape: closeOverlay,
    };
    const action = actions[e.key];
    if (action && !(e.key === ' ' && e.target instanceof HTMLButtonElement)) {
      e.preventDefault();
      action();
    }
  };

  return (
    <div
      ref={rootRef}
      role="region"
      aria-label={title}
      tabIndex={0}
      onKeyDown={handleKeyDown}
      className={`flex flex-col overflow-hidden bg-pill focus-visible:outline focus-visible:outline-2 focus-visible:outline-accent ${
        isFullscreen ? 'bg-black' : 'rounded-lg'
      } ${overlay ? 'fixed inset-0 z-[100]' : ''}`}
    >
      <div className={`flex min-h-0 ${isFullscreen ? 'flex-1 items-center justify-center' : ''}`}>
        <div
          className="relative aspect-video w-full bg-black"
          style={isFullscreen ? { maxWidth: `calc((100dvh - ${BAR_HEIGHT}) * 16 / 9)` } : undefined}
          onClick={togglePlay}
        >
          <video
            ref={videoRef}
            src={src}
            poster={poster ? sizedLoader({ src: poster, width: 1920 }) : undefined}
            className="h-full w-full object-contain"
            playsInline
            preload="metadata"
            aria-label={title}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            onTimeUpdate={e => setCurrentTime(e.currentTarget.currentTime)}
            onLoadedMetadata={e => setDuration(e.currentTarget.duration)}
            onVolumeChange={e => setMuted(e.currentTarget.muted)}
          />
          {!playing && (
            <div className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/20">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-black/60 text-white">
                <Icon d="M7 5l10 5-10 5V5z" fill="currentColor" />
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 px-2 bg-pill text-pill-text" style={{ height: BAR_HEIGHT }}>
        <button
          type="button"
          onClick={togglePlay}
          className={buttonClass}
          aria-label={playing ? 'Pause video' : 'Play video'}
          title={playing ? 'Pause (Space)' : 'Play (Space)'}
        >
          {playing ? (
            <Icon d="M6 4h3v12H6V4zm5 0h3v12h-3V4z" fill="currentColor" />
          ) : (
            <Icon d="M6 4l11 6-11 6V4z" fill="currentColor" />
          )}
        </button>

        <span className="shrink-0 text-xs sm:text-sm tabular-nums text-muted">
          {formatTime(currentTime)} / {formatTime(duration)}
        </span>

        <input
          type="range"
          min={0}
          max={duration || 0}
          step={0.1}
          value={currentTime}
          onChange={e => {
            const next = Number(e.target.value);
            if (videoRef.current) videoRef.current.currentTime = next;
            setCurrentTime(next);
          }}
          className="min-w-0 h-1.5 flex-1 accent-[var(--accent)]"
          aria-label="Seek video"
        />

        <button
          type="button"
          onClick={toggleMute}
          className={buttonClass}
          aria-label={muted ? 'Unmute video' : 'Mute video'}
          title={muted ? 'Unmute (m)' : 'Mute (m)'}
        >
          <Icon
            d={
              muted
                ? 'M3 7.5h3l4-3.5v12l-4-3.5H3v-5zM14 8l4 4M18 8l-4 4'
                : 'M3 7.5h3l4-3.5v12l-4-3.5H3v-5zM13.5 7a4 4 0 0 1 0 6M16 4.5a7.5 7.5 0 0 1 0 11'
            }
          />
        </button>

        <button
          type="button"
          onClick={toggleFullscreen}
          className={buttonClass}
          aria-label={isFullscreen ? 'Exit full screen' : 'Full screen'}
          title={isFullscreen ? 'Exit full screen (f)' : 'Full screen (f)'}
        >
          <Icon d={fullscreenIcon(isFullscreen)} />
        </button>
      </div>
    </div>
  );
}
