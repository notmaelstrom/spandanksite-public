'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import ScrollProgress from './ScrollProgress';
import ThemeToggle from './ThemeToggle';

// Items with a `section` are highlighted while a section with that id is in view, on whichever
// page has it. Experience and Projects go to the full lists on /work (the home page shows only the
// pinned ones); About and Contact are on the home page.
const navItems = [
  { id: 'about', href: '/#about', label: 'About', section: true },
  { id: 'experience', href: '/work#experience', label: 'Experience', section: true },
  { id: 'projects', href: '/work#projects', label: 'Projects', section: true },
  { id: 'gallery', href: '/gallery', label: 'Gallery', section: false },
  { id: 'jukebox', href: '/jukebox', label: 'Jukebox', section: false },
  { id: 'recipes', href: '/recipes', label: 'Recipes', section: false },
  { id: 'contact', href: '/#contact', label: 'Contact', section: true },
];

export default function Header() {
  const [activeSection, setActiveSection] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const pathname = usePathname();
  // Pages under a nav item (/recipes/vegetable-lasagna) highlight it too.
  const activeId = navItems.find(item => !item.section && (pathname === item.href || pathname.startsWith(`${item.href}/`)))?.id ?? activeSection;

  // Highlights the section under a line 100px below the top of the window. Measured against the
  // window (offsetTop is relative to the positioned content wrapper, which put it off by the page's
  // top padding), re-run on arriving at a page, and at most once a frame while scrolling.
  useEffect(() => {
    let raf = 0;
    const update = () => {
      raf = 0;
      let current = '';
      for (const { id } of navItems.filter(item => item.section)) {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        if (rect && rect.top <= 100 && rect.bottom > 100) {
          current = id;
          break;
        }
      }
      setActiveSection(current);
    };
    const handleScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', handleScroll);
    };
  }, [pathname]);

  const linkClass = (id: string) =>
    `${activeId === id ? 'text-accent' : 'text-body'} hover:text-accent transition-colors hover-underline`;

  return (
    // While the phone menu is open the header turns solid: it's see-through (and fully clear in
    // dark mode), so a bright photo or card behind it washed out the menu links.
    <header className={`fixed top-0 left-0 right-0 z-50 border-b border-[var(--header-border)] ${menuOpen ? 'bg-[var(--bg)] shadow-[var(--card-shadow)]' : 'backdrop-blur-md bg-[var(--header-bg)]'}`}>
      <div className="max-w-4xl mx-auto px-8 py-4 flex items-center justify-between">
        <Link href="/" className="text-2xl font-light hover:text-accent transition-colors">SK</Link>

        <nav className="hidden md:flex space-x-6 lg:space-x-8" aria-label="Main">
          {navItems.map(({ id, href, label }) => (
            <Link key={id} href={href} className={linkClass(id)} aria-current={pathname === href ? 'page' : undefined}>{label}</Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <ThemeToggle />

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
