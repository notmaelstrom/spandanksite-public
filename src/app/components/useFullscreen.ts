import { useCallback, useEffect, useState, type RefObject } from 'react';
import { lockScroll } from './scrollLock';

// Fullscreen for the slide, video and resume viewers: the Fullscreen API on `root`, or a fixed
// overlay (`overlay`) where that's missing (iPhone Safari). It also counts as fullscreen while
// something inside `root` is (a deck's video), so the viewer doesn't re-lay out behind it;
// `rootOnly` turns that off.
export function useFullscreen(root: RefObject<HTMLElement | null>, { rootOnly = false } = {}) {
  const [native, setNative] = useState(false);
  const [overlay, setOverlay] = useState(false);

  useEffect(() => {
    const onChange = () => {
      const el = document.fullscreenElement;
      setNative(!!el && (rootOnly ? el === root.current : !!root.current?.contains(el)));
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [root, rootOnly]);

  useEffect(() => {
    if (overlay) return lockScroll();
  }, [overlay]);

  const toggle = () => {
    if (native) document.exitFullscreen();
    else if (overlay) setOverlay(false);
    else if (document.fullscreenEnabled && root.current) root.current.requestFullscreen();
    else setOverlay(true);
  };
  const closeOverlay = useCallback(() => setOverlay(false), []);

  return { isFullscreen: native || overlay, overlay, toggle, closeOverlay };
}

// The button's icon, on a 20px grid.
export const fullscreenIcon = (isFullscreen: boolean) =>
  isFullscreen ? 'M8 3v5H3M12 3v5h5M8 17v-5H3M12 17v-5h5' : 'M3 8V3h5M17 8V3h-5M3 12v5h5M17 12v5h-5';
