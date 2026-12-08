import { useEffect, useState } from 'react';
import { ArrowRight } from '@phosphor-icons/react';

interface HeaderProps {
  activeSection: string;
  onLaunchStudio: () => void;
  onNavigateLegal: (view: 'home' | 'privacy' | 'terms' | '404') => void;
}

const NAV_ITEMS = [
  { id: 'benefits', label: 'Benefits' },
  { id: 'studio', label: 'Studio' },
  { id: 'vault', label: 'Vault' },
  { id: 'faq', label: 'FAQ' },
];

export function Header({
  activeSection,
  onLaunchStudio,
  onNavigateLegal,
}: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  const handleLinkClick = (id: string) => {
    onNavigateLegal('home');
    setMobileOpen(false);
    window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
    }, 60);
  };

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-3 focus:py-2 focus:rounded-lg focus:bg-[#5CC4D6] focus:text-[#000000] button-sm"
      >
        Skip to content
      </a>

      {/* Floating translucent centered navigation bar */}
      <div className="fixed top-4 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none">
        <header className="pointer-events-auto w-full sm:w-fit max-w-4xl flex items-center justify-between gap-6 p-2 rounded-2xl bg-[#181818]/85 backdrop-blur-md border border-[#146C7E]/45">
          <a
            href="#top"
            onClick={(e) => {
              e.preventDefault();
              onNavigateLegal('home');
              window.scrollTo({ top: 0, behavior: 'smooth' });
            }}
            className="title-3 text-[#FFFFFF] inline-flex items-center gap-2 px-2 py-1 rounded-lg whitespace-nowrap shrink-0 transition-opacity duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6]"
          >
            <span className="w-2 h-2 rounded-full bg-[#5CC4D6]" aria-hidden="true" />
            <span>One_Space</span>
          </a>

          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-2"
          >
            {NAV_ITEMS.map((item) => {
              const isCurrent = activeSection === item.id;
              return (
                <a
                  key={item.id}
                  href={`#${item.id}`}
                  aria-current={isCurrent ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handleLinkClick(item.id);
                  }}
                  className={`title-4 px-3 py-2 rounded-lg whitespace-nowrap shrink-0 transition-colors duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] ${
                    isCurrent
                      ? 'bg-[#0E4D5E]/60 text-[#DCEBF2]'
                      : 'text-[#A1A1AA] hover:text-[#FFFFFF] hover:bg-[#1F1F1F]'
                  }`}
                >
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                onNavigateLegal('home');
                onLaunchStudio();
              }}
              className="button-sm inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-[#5CC4D6] text-[#000000] hover:bg-[#7AD4E4] active:scale-[0.98] transition-[transform,background-color] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
            >
              <span>Open studio</span>
              <ArrowRight weight="bold" className="w-4 h-4" aria-hidden="true" />
            </button>

            {/* Animated open and close toggle on mobile */}
            <button
              type="button"
              aria-expanded={mobileOpen}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              onClick={() => setMobileOpen((prev) => !prev)}
              className="md:hidden w-10 h-10 rounded-lg bg-[#1F1F1F] border border-[#146C7E]/50 flex flex-col items-center justify-center gap-1.5 text-[#FFFFFF] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] cursor-pointer"
            >
              <span
                className={`block w-4 h-0.5 bg-[#5CC4D6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? 'translate-y-1 rotate-45' : ''
                }`}
              />
              <span
                className={`block w-4 h-0.5 bg-[#5CC4D6] transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                  mobileOpen ? '-translate-y-1 -rotate-45' : ''
                }`}
              />
            </button>
          </div>
        </header>
      </div>

      {/* Full height mobile drawer panel */}
      <div
        aria-hidden={!mobileOpen}
        className={`fixed inset-0 z-30 md:hidden bg-[#000000]/95 backdrop-blur-xl transition-opacity duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          mobileOpen ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none'
        }`}
      >
        <nav
          aria-label="Mobile navigation"
          className="h-full flex flex-col justify-center px-8 gap-6"
        >
          {NAV_ITEMS.map((item, idx) => (
            <a
              key={item.id}
              href={`#${item.id}`}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.id);
              }}
              style={{
                transitionDelay: mobileOpen ? `${Math.min(idx * 60, 360)}ms` : '0ms',
              }}
              className={`heading-4 text-[#FFFFFF] transition-[transform,opacity] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5CC4D6] rounded-lg px-2 py-1 ${
                mobileOpen ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-6'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>
      </div>
    </>
  );
}
