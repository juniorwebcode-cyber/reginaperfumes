import { useState } from 'react';
import { Menu, ShoppingBag, X } from 'lucide-react';
import { useStore } from '../../context/StoreContext.tsx';

export function Navbar() {
  const { view, navigate, settings, cartCount, setIsCartOpen } = useStore();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: Array<{
    label: string;
    target: 'home' | 'catalog' | 'about' | 'contact' | 'admin';
  }> = [
    { label: 'Maison', target: 'home' },
    { label: 'Coleção', target: 'catalog' },
    { label: 'Sobre', target: 'about' },
    { label: 'Contato', target: 'contact' },
    { label: 'Admin', target: 'admin' },
  ];

  const handleNav = (target: 'home' | 'catalog' | 'about' | 'contact' | 'admin') => {
    navigate(target);
    setMobileOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 w-full bg-[#FAF8F4]/90 backdrop-blur-md border-b border-[#E6DFD3]">
      <div className="max-w-7xl mx-auto px-5 md:px-10 h-16 md:h-20 flex items-center justify-between gap-8">
        {/* Zone 1: Transparent Official Logo Lockup */}
        <button
          type="button"
          onClick={() => handleNav('home')}
          className="flex items-center shrink-0 bg-transparent cursor-pointer focus-visible:outline-none"
          aria-label={settings.brandTitle || 'Regina Perfumes'}
        >
          <img
            src={settings.logoUrl}
            alt={settings.brandTitle || 'Regina Perfumes'}
            referrerPolicy="no-referrer"
            className="h-10 md:h-12 w-auto object-contain bg-transparent"
          />
        </button>

        {/* Zone 2: Clean Single-Line Nav Links */}
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-[#4D463E]">
          {navItems.map((item) => {
            const isActive = view === item.target;
            return (
              <button
                key={item.target}
                type="button"
                onClick={() => handleNav(item.target)}
                className={`relative py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive ? 'text-[#9E7830] font-semibold' : 'hover:text-[#181512]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span className="absolute left-0 right-0 -bottom-0.5 h-[1.5px] rounded-full bg-[#9E7830]" />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Rounded Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="inline-flex items-center gap-2.5 px-5 py-2.5 rounded-full bg-[#181512] hover:bg-[#9E7830] text-[#FAF8F4] text-xs font-semibold tracking-wider uppercase transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            aria-label="Abrir sacola de compras"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>Sacola</span>
            <span className="font-mono tabular-nums">({cartCount})</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden p-2 rounded-full text-[#181512] hover:bg-[#EAE4D8] transition-colors"
            aria-label={mobileOpen ? 'Fechar menu' : 'Abrir menu'}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6DFD3] bg-[#FAF8F4] px-5 py-4 space-y-1.5">
          {navItems.map((item) => (
            <button
              key={item.target}
              type="button"
              onClick={() => handleNav(item.target)}
              className={`block w-full text-left py-2.5 px-3 rounded-xl text-sm font-medium transition-colors ${
                view === item.target
                  ? 'bg-[#EFE9DD] text-[#9E7830] font-semibold'
                  : 'text-[#4D463E] hover:bg-[#F3EFE7]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      )}
    </header>
  );
}
