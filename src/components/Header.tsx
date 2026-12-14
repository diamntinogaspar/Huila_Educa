import { Menu, X } from 'lucide-react';
import { useState } from 'react';

export type AppRoute =
  | 'home'
  | 'institutions'
  | 'institution-detail'
  | 'courses'
  | 'course-detail'
  | 'vacancies'
  | 'compare'
  | 'map'
  | 'about'
  | 'faq'
  | 'sources'
  | 'privacy'
  | 'terms'
  | 'contact'
  | 'admin';

interface HeaderProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export function Header({ currentRoute, onNavigate }: HeaderProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; route: AppRoute; matches: AppRoute[] }[] = [
    { label: 'Início', route: 'home', matches: ['home'] },
    {
      label: 'Instituições',
      route: 'institutions',
      matches: ['institutions', 'institution-detail', 'map'],
    },
    {
      label: 'Cursos',
      route: 'courses',
      matches: ['courses', 'course-detail', 'compare'],
    },
    { label: 'Vagas', route: 'vacancies', matches: ['vacancies'] },
    {
      label: 'Sobre nós',
      route: 'about',
      matches: ['about', 'faq', 'sources', 'privacy', 'terms'],
    },
    { label: 'Contactos', route: 'contact', matches: ['contact'] },
  ];

  const handleNav = (route: AppRoute) => {
    setMobileOpen(false);
    onNavigate(route);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-[#0B1F3A] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded"
        >
          HUILA EDUCA
        </button>

        {/* Zone 2: Concise single-line nav links */}
        <nav
          aria-label="Navegação principal"
          className="hidden lg:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {navItems.map((item) => {
            const active = item.matches.includes(currentRoute);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-[#0B1F3A] font-semibold border-[#B48327]'
                    : 'border-transparent hover:text-[#0B1F3A] hover:border-slate-300'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Primary CTA */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleNav('courses')}
            className="hidden sm:inline-flex items-center px-4 py-2 bg-[#0B1F3A] hover:bg-[#132F54] text-white text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explorar cursos
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
            className="lg:hidden p-2 rounded-lg text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-2">
          {navItems.map((item) => {
            const active = item.matches.includes(currentRoute);
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleNav(item.route)}
                className={`block w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium cursor-pointer ${
                  active
                    ? 'bg-slate-100 text-[#0B1F3A] font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => handleNav('courses')}
            className="w-full mt-2 px-4 py-2.5 bg-[#0B1F3A] text-white text-sm font-semibold rounded-lg text-center cursor-pointer"
          >
            Explorar cursos
          </button>
        </div>
      )}
    </header>
  );
}
