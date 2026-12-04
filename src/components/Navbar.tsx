import { Bookmark, Building2, Home, ShieldCheck } from 'lucide-react';
import type { TransactionType } from '../types/property';

interface NavbarProps {
  activeView: 'storefront' | 'admin';
  onSwitchView: (view: 'storefront' | 'admin') => void;
  onSelectTransaction: (type: 'Semua' | TransactionType) => void;
}

export function Navbar({
  activeView,
  onSwitchView,
  onSelectTransaction,
}: NavbarProps) {
  const handleNavFilter = (type: 'Semua' | TransactionType) => {
    onSwitchView('storefront');
    onSelectTransaction(type);
    setTimeout(() => {
      document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  const handleScrollAbout = () => {
    onSwitchView('storefront');
    setTimeout(() => {
      document.getElementById('tentang')?.scrollIntoView({ behavior: 'smooth' });
    }, 50);
  };

  return (
    <header className="md:sticky md:top-0 z-40 bg-[#F8F8F7]/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => {
            onSwitchView('storefront');
            onSelectTransaction('Semua');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-display text-2xl font-semibold tracking-tight text-[#14181F] whitespace-nowrap shrink-0 cursor-pointer min-h-[44px] flex items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#0F5132]"
        >
          NusaGraha
        </button>

        {/* Zone 2: 4 single-line text nav links (Desktop) */}
        <nav
          aria-label="Navigasi Utama"
          className="hidden md:flex items-center gap-7 text-sm font-medium text-neutral-600"
        >
          <button
            type="button"
            onClick={() => handleNavFilter('Semua')}
            className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Katalog
          </button>
          <button
            type="button"
            onClick={() => handleNavFilter('Dijual')}
            className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Dijual
          </button>
          <button
            type="button"
            onClick={() => handleNavFilter('Disewa')}
            className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Disewa
          </button>
          <button
            type="button"
            onClick={handleScrollAbout}
            className="hover:text-[#14181F] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Tentang
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          {activeView === 'storefront' ? (
            <button
              type="button"
              onClick={() => onSwitchView('admin')}
              className="px-4 py-2 min-h-[40px] text-xs font-medium text-white bg-[#14181F] rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              Menu Admin
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onSwitchView('storefront')}
              className="px-4 py-2 min-h-[40px] text-xs font-medium text-[#14181F] bg-white border border-neutral-300 rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F5132]"
            >
              Lihat Katalog
            </button>
          )}
        </div>
      </div>
    </header>
  );
}

interface MobileBottomNavProps {
  activeView: 'storefront' | 'admin';
  transactionFilter: 'Semua' | TransactionType;
  showSavedOnly: boolean;
  savedCount: number;
  onSelectHome: () => void;
  onSelectCatalogFilter: (type: 'Dijual' | 'Disewa') => void;
  onSelectSaved: () => void;
  onSelectAdmin: () => void;
}

export function MobileBottomNav({
  activeView,
  transactionFilter,
  showSavedOnly,
  savedCount,
  onSelectHome,
  onSelectCatalogFilter,
  onSelectSaved,
  onSelectAdmin,
}: MobileBottomNavProps) {
  const isHomeActive =
    activeView === 'storefront' && !showSavedOnly && transactionFilter === 'Semua';
  const isSaleActive =
    activeView === 'storefront' && !showSavedOnly && transactionFilter === 'Dijual';
  const isSavedActive = activeView === 'storefront' && showSavedOnly;
  const isAdminActive = activeView === 'admin';

  return (
    <nav
      aria-label="Navigasi Mobile"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-neutral-200 pb-safe"
    >
      <div className="grid grid-cols-4 h-14">
        <button
          type="button"
          onClick={onSelectHome}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isHomeActive ? 'text-[#0F5132]' : 'text-neutral-500'
          }`}
        >
          <Home className={`w-5 h-5 ${isHomeActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
          <span className="text-[11px] font-medium tracking-tight leading-none">
            Katalog
          </span>
        </button>

        <button
          type="button"
          onClick={() => onSelectCatalogFilter('Dijual')}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isSaleActive ? 'text-[#0F5132]' : 'text-neutral-500'
          }`}
        >
          <Building2 className={`w-5 h-5 ${isSaleActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`} />
          <span className="text-[11px] font-medium tracking-tight leading-none">
            Dijual
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectSaved}
          className={`relative flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isSavedActive ? 'text-[#0F5132]' : 'text-neutral-500'
          }`}
        >
          <div className="relative">
            <Bookmark
              className={`w-5 h-5 ${
                isSavedActive ? 'fill-current stroke-[2.2]' : 'stroke-[1.75]'
              }`}
            />
            {savedCount > 0 && (
              <span className="absolute -top-1 -right-2.5 min-w-[16px] h-4 px-1 rounded-full bg-[#14181F] text-white text-[10px] font-mono tabular-nums flex items-center justify-center leading-none">
                {savedCount}
              </span>
            )}
          </div>
          <span className="text-[11px] font-medium tracking-tight leading-none">
            Tersimpan
          </span>
        </button>

        <button
          type="button"
          onClick={onSelectAdmin}
          className={`flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
            isAdminActive ? 'text-[#0F5132]' : 'text-neutral-500'
          }`}
        >
          <ShieldCheck
            className={`w-5 h-5 ${isAdminActive ? 'stroke-[2.2]' : 'stroke-[1.75]'}`}
          />
          <span className="text-[11px] font-medium tracking-tight leading-none">
            Admin
          </span>
        </button>
      </div>
    </nav>
  );
}
