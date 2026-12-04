import { Bookmark } from 'lucide-react';
import { formatIDR, type Property } from '../types/property';
import { PropertyImage } from './PropertyImage';

interface PropertyCardProps {
  property: Property;
  isSaved: boolean;
  onToggleSave: (id: string) => void;
  onSelect: (property: Property) => void;
}

export function PropertyCard({
  property,
  isSaved,
  onToggleSave,
  onSelect,
}: PropertyCardProps) {
  const isAvailable = property.status === 'Tersedia';

  return (
    <article className="group bg-white border border-neutral-200 rounded-2xl sm:rounded-xl overflow-hidden transition-transform duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.99] hover:border-neutral-300 flex flex-col">
      {/* Imagery leading 65% of card */}
      <div className="relative aspect-[4/3] bg-neutral-100 overflow-hidden">
        <button
          type="button"
          onClick={() => onSelect(property)}
          className="w-full h-full block text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-[#0F5132]"
          aria-label={`Lihat detail ${property.title}`}
        >
          <PropertyImage
            src={property.imageUrl}
            alt={property.title}
            fallbackTitle={property.title}
            className="w-full h-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.02]"
          />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onToggleSave(property.id);
          }}
          aria-label={isSaved ? 'Hapus dari tersimpan' : 'Simpan properti'}
          aria-pressed={isSaved}
          className={`absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center transition-colors cursor-pointer ${
            isSaved
              ? 'bg-[#14181F] text-white'
              : 'bg-white/90 text-neutral-700 hover:bg-white hover:text-[#14181F]'
          }`}
        >
          <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-current' : ''}`} />
        </button>
      </div>

      {/* Content */}
      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
        <div>
          {/* Unboxed metadata with typographic separators */}
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 mb-1">
            <span className="truncate">
              {property.transactionType} · {property.category} · {property.city}
            </span>
            {!isAvailable ? (
              <span className="font-medium text-amber-700 shrink-0">
                {property.status}
              </span>
            ) : property.featured ? (
              <span className="font-medium text-[#0F5132] shrink-0">
                Unggulan
              </span>
            ) : null}
          </div>

          <button
            type="button"
            onClick={() => onSelect(property)}
            className="text-left block w-full min-h-[44px] sm:min-h-0 flex flex-col justify-center cursor-pointer group-hover:text-[#0F5132] transition-colors"
          >
            <h3 className="text-[17px] font-semibold text-[#14181F] leading-snug line-clamp-1">
              {property.title}
            </h3>
            <p className="text-xs text-neutral-500 mt-0.5 truncate">
              {property.district}, {property.city}
            </p>
          </button>
        </div>

        <div className="pt-3 border-t border-neutral-100 flex items-baseline justify-between gap-3">
          <span className="font-mono tabular-nums text-[15px] font-semibold text-[#14181F] whitespace-nowrap">
            {formatIDR(property.price, property.priceUnit)}
          </span>
          <span className="text-xs text-neutral-500 tabular-nums whitespace-nowrap truncate">
            {property.bedrooms > 0 ? `${property.bedrooms} KT · ` : ''}
            {property.bathrooms} KM · LB {property.buildingArea} m²
          </span>
        </div>
      </div>
    </article>
  );
}
