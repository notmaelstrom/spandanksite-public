'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import ScrollProgress from './ScrollProgress';

// Items with a `section` link to that id on the home page and are highlighted while it's in view.
const navItems = [
  { id: 'about', href: '/#about', label: 'About', section: true },
  { id: 'experience', href: '/#experience', label: 'Experience', section: true },
  { id: 'projects', href: '/#projects', label: 'Projects', section: true },
  { id: 'gallery', href: '/gallery', label: 'Gallery', section: false },
  { id: 'jukebox', href: '/jukebox', label: 'Jukebox', section: false },
  { id: 'recipes', href: '/recipes', label: 'Recipes', section: false },
  { id: 'contact', href: '/#contact', label: 'Contact', section: true },
];

export default function Header() {
  const [theme, setTheme] = useState('light');
  const [activeSection, setActiveSection] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  // Pages under a nav item (/recipes/vegetable-lasagna) highlight it too.
  const activeId = navItems.find(item => !item.section && (pathname === item.href || pathname.startsWith(`${item.href}/`)))?.id ?? activeSection;

  // The inline script in layout.tsx may already have applied a saved theme.
  useEffect(() => {
    setTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
  }, []);

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark';
    const root = document.documentElement;
    // Swapping the theme with every element running its own color transition repaints the whole
    // page (blurred cards included) for 300ms and the gradient headings snap anyway. Instead turn
    // those transitions off and crossfade one snapshot of the page via the View Transitions API.
    root.classList.add('theme-switching');
    const apply = () => {
      flushSync(() => setTheme(newTheme));
      root.setAttribute('data-theme', newTheme);
    };
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (typeof document.startViewTransition === 'function' && !reduceMotion) {
      document.startViewTransition(apply).finished.finally(() => root.classList.remove('theme-switching'));
    } else {
      // No crossfade support: switch instantly rather than animate every element.
      apply();
      requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
    }
    try {
      localStorage.setItem('theme', newTheme);
    } catch {
      // Storage can be unavailable (private mode); the toggle still works for this visit.
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      const scrollPosition = window.scrollY + 100; // Reduced offset for better section alignment
      let current = '';

      for (const { id } of navItems.filter(item => item.section)) {
        const element = document.getElementById(id);
        if (element) {
          const { offsetTop, offsetHeight } = element;
          if (scrollPosition >= offsetTop && scrollPosition < offsetTop + offsetHeight) {
            current = id;
            break;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const linkClass = (id: string) =>
    `${activeId === id ? 'text-accent' : 'text-body'} hover:text-accent transition-colors hover-underline`;

  return (
    <header className="fixed top-0 left-0 right-0 z-50 backdrop-blur-md bg-[var(--header-bg)] border-b border-[var(--header-border)]">
      <div className="max-w-4xl mx-auto px-8 py-4 flex items-center justify-between">
        <Link href="/" className="text-2xl font-light hover:text-accent transition-colors">SK</Link>

        <nav className="hidden md:flex space-x-6 lg:space-x-8" aria-label="Main">
          {navItems.map(({ id, href, label }) => (
            <Link key={id} href={href} className={linkClass(id)} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleTheme}
            className="p-3 rounded-full backdrop-blur-md bg-pill hover:bg-pill-hover transition-colors"
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
          >
            <span aria-hidden="true">{theme === 'dark' ? '🌙' : '🌞'}</span>
          </button>

          <button
            onClick={() => setMenuOpen(open => !open)}
            className="md:hidden p-3 rounded-full backdrop-blur-md bg-pill hover:bg-pill-hover transition-colors"
            aria-label="Menu"
            aria-expanded={menuOpen}
            aria-controls="mobile-nav"
          >
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden="true">
              {menuOpen
                ? <path d="M5 5l10 10M15 5L5 15" />
                : <path d="M3 6h14M3 10h14M3 14h14" />}
            </svg>
          </button>
        </div>
      </div>

      {menuOpen && (
        <nav id="mobile-nav" className="md:hidden px-8 pb-4 flex flex-col gap-4" aria-label="Main">
          {navItems.map(({ id, href, label }) => (
            <Link key={id} href={href} onClick={() => setMenuOpen(false)} className={linkClass(id)} aria-current={pathname === href ? 'page' : undefined}>
              {label}
            </Link>
          ))}
        </nav>
      )}
      <ScrollProgress />
    </header>
  );
}
