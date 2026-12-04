import { useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import { ARCHITECTURAL_IMAGE_PRESETS } from '../data/starterProperties';
import {
  formatIDR,
  type CertificateType,
  type PriceUnit,
  type Property,
  type PropertyCategory,
  type PropertyInput,
  type PropertyStatus,
  type TransactionType,
} from '../types/property';
import { PropertyImage } from './PropertyImage';

interface PropertyFormModalProps {
  initialProperty: Property | null;
  onClose: () => void;
  onSubmit: (input: PropertyInput) => Promise<boolean | void>;
}

const DEFAULT_FORM: PropertyInput = {
  title: '',
  transactionType: 'Dijual',
  category: 'Rumah',
  price: 5500000000,
  priceUnit: 'Total',
  city: 'Jakarta Selatan',
  district: '',
  addressLabel: '',
  bedrooms: 4,
  bathrooms: 3,
  landArea: 250,
  buildingArea: 280,
  certificate: 'SHM',
  description: '',
  imageUrl: ARCHITECTURAL_IMAGE_PRESETS[0].url,
  amenities: ['Garasi 2 Mobil', 'Keamanan 24 Jam'],
  status: 'Tersedia',
  published: true,
  featured: false,
};

export function PropertyFormModal({
  initialProperty,
  onClose,
  onSubmit,
}: PropertyFormModalProps) {
  const [form, setForm] = useState<PropertyInput>(() =>
    initialProperty
      ? {
          title: initialProperty.title,
          transactionType: initialProperty.transactionType,
          category: initialProperty.category,
          price: initialProperty.price,
          priceUnit: initialProperty.priceUnit,
          city: initialProperty.city,
          district: initialProperty.district,
          addressLabel: initialProperty.addressLabel,
          bedrooms: initialProperty.bedrooms,
          bathrooms: initialProperty.bathrooms,
          landArea: initialProperty.landArea,
          buildingArea: initialProperty.buildingArea,
          certificate: initialProperty.certificate,
          description: initialProperty.description,
          imageUrl: initialProperty.imageUrl,
          amenities: initialProperty.amenities,
          status: initialProperty.status,
          published: initialProperty.published,
          featured: initialProperty.featured,
        }
      : DEFAULT_FORM
  );
  const [amenitiesText, setAmenitiesText] = useState(() =>
    (initialProperty?.amenities ?? DEFAULT_FORM.amenities).join(', ')
  );
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSaving(true);
    try {
      const amenities = amenitiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .slice(0, 10);

      const saved = await onSubmit({
        ...form,
        amenities,
      });
      if (saved !== false) {
        onClose();
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal menyimpan data properti.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-form-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-neutral-200 rounded-t-3xl sm:rounded-xl w-full max-w-3xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-neutral-300 rounded-full" />
        </div>

        <div className="bg-white/95 backdrop-blur-xs border-b border-neutral-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 shrink-0">
          <h2
            id="property-form-title"
            className="font-display text-lg sm:text-xl font-semibold text-[#14181F]"
          >
            {initialProperty ? 'Ubah Data Properti' : 'Tambah Listing Properti Baru'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup formulir"
            className="min-w-[44px] min-h-[44px] rounded-xl sm:rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5"
        >
          {errorMsg && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {errorMsg}
            </div>
          )}

          {/* Title & Status */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Judul Listing
              </label>
              <input
                type="text"
                required
                minLength={4}
                maxLength={140}
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="Contoh: Rumah Courtyard Modern Pondok Indah"
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Status Unit
              </label>
              <select
                value={form.status}
                onChange={(e) =>
                  setForm({ ...form, status: e.target.value as PropertyStatus })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
              >
                <option value="Tersedia">Tersedia</option>
                <option value="Terjual">Terjual</option>
                <option value="Disewa">Disewa</option>
              </select>
            </div>
          </div>

          {/* Transaction, Category, Certificate */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Tipe Transaksi
              </label>
              <select
                value={form.transactionType}
                onChange={(e) => {
                  const val = e.target.value as TransactionType;
                  setForm({
                    ...form,
                    transactionType: val,
                    priceUnit: val === 'Dijual' ? 'Total' : 'Per Tahun',
                  });
                }}
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
              >
                <option value="Dijual">Dijual</option>
                <option value="Disewa">Disewa</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kategori Properti
              </label>
              <select
                value={form.category}
                onChange={(e) =>
                  setForm({ ...form, category: e.target.value as PropertyCategory })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
              >
                <option value="Rumah">Rumah</option>
                <option value="Apartemen">Apartemen</option>
                <option value="Vila">Vila</option>
                <option value="Komersial">Komersial</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Legalitas / Sertifikat
              </label>
              <select
                value={form.certificate}
                onChange={(e) =>
                  setForm({
                    ...form,
                    certificate: e.target.value as CertificateType,
                  })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
              >
                <option value="SHM">SHM</option>
                <option value="HGB">HGB</option>
                <option value="Strata Title">Strata Title</option>
                <option value="PPJB">PPJB</option>
              </select>
            </div>
          </div>

          {/* Price */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Harga (IDR) —{' '}
                <span className="font-mono text-[#0F5132]">
                  {formatIDR(form.price || 0, form.priceUnit)}
                </span>
              </label>
              <input
                type="number"
                required
                min={100000}
                step={1000000}
                value={form.price}
                onChange={(e) =>
                  setForm({ ...form, price: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Satuan Harga
              </label>
              <select
                value={form.priceUnit}
                onChange={(e) =>
                  setForm({ ...form, priceUnit: e.target.value as PriceUnit })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
              >
                <option value="Total">Total</option>
                <option value="Per Tahun">Per Tahun</option>
                <option value="Per Bulan">Per Bulan</option>
              </select>
            </div>
          </div>

          {/* Location */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kota / Kabupaten
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={60}
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                placeholder="Jakarta Selatan"
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kecamatan / Kawasan
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={80}
                value={form.district}
                onChange={(e) => setForm({ ...form, district: e.target.value })}
                placeholder="Pondok Indah"
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Label Lokasi Publik
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={form.addressLabel}
              onChange={(e) =>
                setForm({ ...form, addressLabel: e.target.value })
              }
              placeholder="Koridor Metro Pondok Indah, Jakarta Selatan"
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          {/* Dimensions */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kamar Tidur
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.bedrooms}
                onChange={(e) =>
                  setForm({ ...form, bedrooms: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Kamar Mandi
              </label>
              <input
                type="number"
                min={0}
                max={100}
                value={form.bathrooms}
                onChange={(e) =>
                  setForm({ ...form, bathrooms: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Luas Tanah (m²)
              </label>
              <input
                type="number"
                min={0}
                max={1000000}
                value={form.landArea}
                onChange={(e) =>
                  setForm({ ...form, landArea: Number(e.target.value) || 0 })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-neutral-700 mb-1">
                Luas Bangunan (m²)
              </label>
              <input
                type="number"
                required
                min={1}
                max={1000000}
                value={form.buildingArea}
                onChange={(e) =>
                  setForm({ ...form, buildingArea: Number(e.target.value) || 1 })
                }
                className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm font-mono tabular-nums border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
            </div>
          </div>

          {/* Image selection */}
          <div className="space-y-2">
            <label className="block text-xs font-medium text-neutral-700">
              Foto Utama Properti
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
              <div className="sm:col-span-4 aspect-[4/3] rounded-xl sm:rounded-lg overflow-hidden border border-neutral-200 bg-neutral-100">
                <PropertyImage
                  src={form.imageUrl}
                  alt="Pratinjau foto properti"
                  fallbackTitle={form.title || 'Pratinjau Foto'}
                />
              </div>
              <div className="sm:col-span-8 space-y-2.5">
                <select
                  value={
                    ARCHITECTURAL_IMAGE_PRESETS.some((p) => p.url === form.imageUrl)
                      ? form.imageUrl
                      : ''
                  }
                  onChange={(e) => {
                    if (e.target.value) {
                      setForm({ ...form, imageUrl: e.target.value });
                    }
                  }}
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
                >
                  <option value="">Pilih dari Galeri Arsitektur Bawaan...</option>
                  {ARCHITECTURAL_IMAGE_PRESETS.map((preset) => (
                    <option key={preset.url} value={preset.url}>
                      {preset.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  required
                  maxLength={500}
                  value={form.imageUrl}
                  onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
                  placeholder="Atau masukkan URL foto..."
                  className="w-full min-h-[44px] px-3 py-2 text-base sm:text-xs font-mono border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                />
              </div>
            </div>
          </div>

          {/* Description & Amenities */}
          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Deskripsi Properti
            </label>
            <textarea
              required
              minLength={10}
              maxLength={2000}
              rows={3}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              placeholder="Jelaskan karakter arsitektur, pencahayaan, akses jalan, dan keunggulan lingkungan..."
              className="w-full px-3 py-2.5 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-700 mb-1">
              Fasilitas Utama (pisahkan dengan koma, maks. 10)
            </label>
            <input
              type="text"
              value={amenitiesText}
              onChange={(e) => setAmenitiesText(e.target.value)}
              placeholder="Kolam Renang, Taman Privat, Garasi 2 Mobil, Keamanan 24 Jam"
              className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
            />
          </div>

          {/* Visibility Flags */}
          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2.5 min-h-[44px] text-sm text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.published}
                onChange={(e) => setForm({ ...form, published: e.target.checked })}
                className="w-5 h-5 accent-[#0F5132]"
              />
              <span>Publikasikan di Katalog</span>
            </label>

            <label className="inline-flex items-center gap-2.5 min-h-[44px] text-sm text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.featured}
                onChange={(e) => setForm({ ...form, featured: e.target.checked })}
                className="w-5 h-5 accent-[#0F5132]"
              />
              <span>Tandai sebagai Pilihan Utama</span>
            </label>
          </div>

          {/* Actions */}
          <div className="pt-4 pb-safe border-t border-neutral-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] px-5 py-2 text-xs font-medium text-white bg-[#0F5132] rounded-xl sm:rounded-lg hover:bg-[#0B3D25] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {saving
                ? 'Menyimpan...'
                : initialProperty
                  ? 'Simpan Perubahan'
                  : 'Terbitkan Properti'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
