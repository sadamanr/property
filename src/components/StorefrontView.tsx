import { useMemo, useState } from 'react';
import {
  Search,
  SlidersHorizontal,
  ArrowUpRight,
  RefreshCw,
} from 'lucide-react';
import { HERO_IMAGE_URL } from '../data/starterProperties';
import {
  formatIDR,
  type Property,
  type PropertyCategory,
  type TransactionType,
} from '../types/property';
import { PropertyCard } from './PropertyCard';
import { PropertyImage } from './PropertyImage';

interface StorefrontViewProps {
  properties: Property[];
  isLoading: boolean;
  isPreviewFallback: boolean;
  sheetTitle: string | null;
  hasSheetsAccess: boolean;
  onRefreshSheets: () => void;
  transactionFilter: 'Semua' | TransactionType;
  onTransactionFilterChange: (val: 'Semua' | TransactionType) => void;
  showSavedOnly: boolean;
  onShowSavedOnlyChange: (val: boolean | ((prev: boolean) => boolean)) => void;
  savedIds: string[];
  onToggleSave: (id: string) => void;
  onSelectProperty: (property: Property) => void;
  onOpenAdmin: () => void;
}

const CATEGORIES: Array<'Semua' | PropertyCategory> = [
  'Semua',
  'Rumah',
  'Apartemen',
  'Vila',
  'Komersial',
];

type SortOption = 'terbaru' | 'harga-naik' | 'harga-turun';

export function StorefrontView({
  properties,
  isLoading,
  isPreviewFallback,
  sheetTitle,
  hasSheetsAccess,
  onRefreshSheets,
  transactionFilter,
  onTransactionFilterChange,
  showSavedOnly,
  onShowSavedOnlyChange,
  savedIds,
  onToggleSave,
  onSelectProperty,
  onOpenAdmin,
}: StorefrontViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<'Semua' | PropertyCategory>('Semua');
  const [sortBy, setSortBy] = useState<SortOption>('terbaru');

  const heroFeatured = useMemo(() => {
    return properties.find((p) => p.featured) || properties[0] || null;
  }, [properties]);

  const stats = useMemo(() => {
    const total = properties.length;
    const forSale = properties.filter((p) => p.transactionType === 'Dijual').length;
    const forRent = properties.filter((p) => p.transactionType === 'Disewa').length;
    const available = properties.filter((p) => p.status === 'Tersedia').length;
    return { total, forSale, forRent, available };
  }, [properties]);

  const filteredProperties = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = properties.filter((item) => {
      if (transactionFilter !== 'Semua' && item.transactionType !== transactionFilter) {
        return false;
      }
      if (categoryFilter !== 'Semua' && item.category !== categoryFilter) {
        return false;
      }
      if (showSavedOnly && !savedIds.includes(item.id)) {
        return false;
      }
      if (q) {
        const hay = `${item.title} ${item.city} ${item.district} ${item.category} ${item.addressLabel}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    if (sortBy === 'harga-naik') {
      sorted.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'harga-turun') {
      sorted.sort((a, b) => b.price - a.price);
    }
    return sorted;
  }, [
    properties,
    transactionFilter,
    categoryFilter,
    showSavedOnly,
    savedIds,
    searchQuery,
    sortBy,
  ]);

  const resetFilters = () => {
    setSearchQuery('');
    setCategoryFilter('Semua');
    onTransactionFilterChange('Semua');
    onShowSavedOnlyChange(false);
    setSortBy('terbaru');
  };

  return (
    <main className="pb-20 md:pb-0">
      {/* Hero Split Section */}
      <section className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-5 sm:pt-10 pb-8 sm:pb-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-8 items-stretch">
          {/* Left Editorial Search Column */}
          <div className="lg:col-span-6 flex flex-col justify-between bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-5 sm:p-8 lg:p-10">
            <div>
              <p className="text-xs font-medium text-[#0F5132] tracking-wide mb-2 sm:mb-3">
                Kurasi Hunian &amp; Komersial Indonesia
              </p>
              <h1 className="font-display text-[32px] sm:text-5xl font-semibold text-[#14181F] leading-[1.12] tracking-tight text-balance">
                Temukan arsitektur hunian yang tepat untuk masa depan.
              </h1>
              <p className="text-sm sm:text-[15px] text-neutral-600 leading-relaxed mt-3 sm:mt-4 max-w-lg">
                Jelajahi portofolio rumah, apartemen penthouse, vila pesisir, dan ruang komersial yang tersinkronisasi langsung dengan Google Sheets.
              </p>
            </div>

            {/* Search & Transaction Switch */}
            <div className="mt-6 sm:mt-8 pt-5 sm:pt-6 border-t border-neutral-200 space-y-3.5 sm:space-y-4">
              <div className="grid grid-cols-3 sm:inline-flex items-center gap-1 p-1 bg-neutral-100 rounded-xl sm:rounded-lg">
                {(['Semua', 'Dijual', 'Disewa'] as const).map((type) => (
                  <button
                    key={type}
                    type="button"
                    onClick={() => onTransactionFilterChange(type)}
                    className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      transactionFilter === type
                        ? 'bg-white text-[#14181F] shadow-xs'
                        : 'text-neutral-600 hover:text-[#14181F]'
                    }`}
                  >
                    {type}
                  </button>
                ))}
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5 sm:gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari kota, kawasan, atau properti..."
                    aria-label="Cari properti"
                    className="w-full min-h-[44px] pl-10 pr-4 py-2.5 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                  />
                </div>
                <button
                  type="button"
                  onClick={() =>
                    document
                      .getElementById('katalog')
                      ?.scrollIntoView({ behavior: 'smooth' })
                  }
                  className="min-h-[44px] px-5 py-2.5 text-sm font-medium text-white bg-[#0F5132] rounded-xl sm:rounded-lg hover:bg-[#0B3D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Jelajahi Unit
                </button>
              </div>
            </div>
          </div>

          {/* Right Hero Photography */}
          <div className="lg:col-span-6 relative rounded-2xl sm:rounded-xl overflow-hidden bg-neutral-200 aspect-[16/11] sm:aspect-[16/10] lg:aspect-auto lg:min-h-[440px]">
            <PropertyImage
              src={heroFeatured?.imageUrl || HERO_IMAGE_URL}
              alt={heroFeatured?.title || 'Hunian tropis modern NusaGraha'}
              fallbackTitle="NusaGraha Architectural Collection"
              className="w-full h-full lg:h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
            {heroFeatured && (
              <div className="absolute bottom-0 inset-x-0 p-4 sm:p-8 flex items-end justify-between gap-3 text-white">
                <div className="min-w-0">
                  <p className="text-xs text-neutral-300 truncate">
                    Pilihan Utama · {heroFeatured.district}, {heroFeatured.city}
                  </p>
                  <h2 className="font-display text-xl sm:text-2xl font-semibold mt-0.5 truncate">
                    {heroFeatured.title}
                  </h2>
                  <p className="font-mono tabular-nums text-xs sm:text-sm text-neutral-200 mt-0.5">
                    {formatIDR(heroFeatured.price, heroFeatured.priceUnit)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onSelectProperty(heroFeatured)}
                  className="min-h-[44px] px-4 py-2 text-xs font-medium bg-white text-[#14181F] rounded-xl sm:rounded-lg hover:bg-neutral-100 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>Detail</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Full-width 4-Column Summary Strip below Hero Split */}
        <div className="mt-5 sm:mt-6 bg-white border border-neutral-200 rounded-2xl sm:rounded-xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-r border-b lg:border-b-0 border-neutral-200">
            <div className="text-xs text-neutral-500">Total Portofolio</div>
            <div className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14181F] mt-0.5">
              {stats.total} Unit
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-b lg:border-b-0 lg:border-r border-neutral-200">
            <div className="text-xs text-neutral-500">Properti Dijual</div>
            <div className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14181F] mt-0.5">
              {stats.forSale} Unit
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-r border-neutral-200">
            <div className="text-xs text-neutral-500">Properti Disewa</div>
            <div className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#14181F] mt-0.5">
              {stats.forRent} Unit
            </div>
          </div>
          <div className="px-4 sm:px-6 py-3.5 sm:py-4">
            <div className="text-xs text-neutral-500">Siap Survei</div>
            <div className="font-mono tabular-nums text-lg sm:text-xl font-semibold text-[#0F5132] mt-0.5">
              {stats.available} Tersedia
            </div>
          </div>
        </div>
      </section>

      {/* Catalog Section */}
      <section
        id="katalog"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 sm:py-10 border-t border-neutral-200"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-5 sm:mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14181F] tracking-tight">
              Katalog Properti
            </h2>
            <p className="text-xs sm:text-sm text-neutral-600 mt-1">
              {isPreviewFallback
                ? 'Menampilkan katalog kurasi awal. Hubungkan Google Sheets di Menu Admin untuk membaca dan mengelola data dari spreadsheet Anda.'
                : `Terhubung ke Google Sheets · ${sheetTitle || 'Spreadsheet Aktif'}`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
            {hasSheetsAccess && !isPreviewFallback && (
              <button
                type="button"
                onClick={onRefreshSheets}
                disabled={isLoading}
                className="min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-xs font-medium bg-white text-neutral-700 border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Sinkronkan</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => onShowSavedOnlyChange((prev) => !prev)}
              aria-pressed={showSavedOnly}
              className={`min-h-[44px] sm:min-h-[38px] px-3.5 py-2 text-xs font-medium rounded-xl sm:rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                showSavedOnly
                  ? 'bg-[#14181F] text-white border-[#14181F]'
                  : 'bg-white text-neutral-700 border-neutral-300 hover:bg-neutral-50'
              }`}
            >
              Tersimpan ({savedIds.length})
            </button>

            <div className="flex-1 sm:flex-initial inline-flex items-center gap-2 bg-white border border-neutral-300 rounded-xl sm:rounded-lg px-3 min-h-[44px] sm:min-h-[38px]">
              <SlidersHorizontal className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as SortOption)}
                aria-label="Urutkan properti"
                className="w-full text-xs font-medium text-[#14181F] bg-transparent focus:outline-none cursor-pointer"
              >
                <option value="terbaru">Urutkan: Terbaru</option>
                <option value="harga-naik">Harga: Terendah</option>
                <option value="harga-turun">Harga: Tertinggi</option>
              </select>
            </div>
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 sm:mb-8">
          <div
            role="tablist"
            aria-label="Filter kategori properti"
            className="flex items-center gap-1 p-1 bg-neutral-200/70 rounded-xl sm:rounded-lg overflow-x-auto no-scrollbar"
          >
            {CATEGORIES.map((category) => (
              <button
                key={category}
                role="tab"
                type="button"
                aria-selected={categoryFilter === category}
                onClick={() => setCategoryFilter(category)}
                className={`min-h-[40px] sm:min-h-0 px-3.5 py-2 sm:py-1.5 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  categoryFilter === category
                    ? 'bg-white text-[#14181F] shadow-xs'
                    : 'text-neutral-600 hover:text-[#14181F]'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          <span className="text-xs text-neutral-500 tabular-nums">
            Menampilkan {filteredProperties.length} dari {properties.length} properti
          </span>
        </div>

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl overflow-hidden animate-pulse"
              >
                <div className="aspect-[4/3] bg-neutral-200" />
                <div className="p-5 space-y-3">
                  <div className="h-3 w-1/2 bg-neutral-200 rounded" />
                  <div className="h-5 w-3/4 bg-neutral-200 rounded" />
                  <div className="h-4 w-1/3 bg-neutral-200 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredProperties.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-8 sm:p-12 text-center">
            <h3 className="text-base font-semibold text-[#14181F]">
              Tidak ada properti yang sesuai kriteria
            </h3>
            <p className="text-sm text-neutral-500 mt-1 max-w-md mx-auto">
              Ubah kata kunci pencarian, kategori, atau filter transaksi untuk melihat daftar unit lainnya.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 min-h-[44px] px-5 py-2.5 text-xs font-medium text-white bg-[#14181F] rounded-xl sm:rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              Atur Ulang Filter
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-7">
            {filteredProperties.map((property) => (
              <PropertyCard
                key={property.id}
                property={property}
                isSaved={savedIds.includes(property.id)}
                onToggleSave={onToggleSave}
                onSelect={onSelectProperty}
              />
            ))}
          </div>
        )}
      </section>

      {/* Advisory / About Section */}
      <section
        id="tentang"
        className="max-w-[1200px] mx-auto px-4 sm:px-6 py-10 sm:py-14 border-t border-neutral-200"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 items-start">
          <div className="lg:col-span-5">
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#14181F] tracking-tight text-balance">
              Standar kurasi yang terukur dengan fleksibilitas Google Sheets.
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed mt-3">
              Seluruh inventaris unit dan permintaan survei tersimpan langsung di Google Spreadsheet Anda sendiri, sehingga mudah diaudit, diekspor, dan dikelola oleh tim kapan saja.
            </p>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="mt-5 min-h-[44px] px-4 py-2.5 text-xs font-medium text-[#14181F] bg-white border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Kelola Spreadsheet di Menu Admin
            </button>
          </div>

          <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
            <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-[#14181F]">
                01. Verifikasi Legalitas
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed mt-2">
                Kelengkapan sertifikat SHM, HGB, maupun Strata Title dicatat rapi di kolom spreadsheet untuk setiap unit.
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-[#14181F]">
                02. Sinkronisasi Dua Arah
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed mt-2">
                Perubahan data dari Menu Admin langsung memperbarui baris Google Sheets, dan dapat disegarkan ulang kapan saja.
              </p>
            </div>
            <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-5 sm:p-6">
              <h3 className="text-sm font-semibold text-[#14181F]">
                03. Rekap Survei Otomatis
              </h3>
              <p className="text-xs text-neutral-600 leading-relaxed mt-2">
                Permintaan kunjungan dari calon pembeli tersimpan ke tab Inquiries untuk tindak lanjut tim pemasaran.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Quiet Footer */}
      <footer className="border-t border-neutral-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-7 sm:py-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-500">
          <span>© 2026 NusaGraha Properti. Seluruh hak cipta dilindungi.</span>
          <div className="flex items-center gap-6">
            <a href="#katalog" className="hover:text-[#14181F] transition-colors">
              Katalog
            </a>
            <a href="#tentang" className="hover:text-[#14181F] transition-colors">
              Tentang
            </a>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="hover:text-[#14181F] transition-colors cursor-pointer"
            >
              Menu Admin
            </button>
          </div>
        </div>
      </footer>
    </main>
  );
}
