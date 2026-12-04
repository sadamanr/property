import { useState, type FormEvent } from 'react';
import { X, CheckCircle2, ArrowRight, MapPin } from 'lucide-react';
import { createInquiryInSheet } from '../services/sheetsService';
import { formatIDR, formatIDRFull, type Property } from '../types/property';
import type { ConfirmationRequest } from './ConfirmationModal';
import { PropertyImage } from './PropertyImage';

interface PropertyDetailModalProps {
  property: Property | null;
  spreadsheetId: string;
  hasSheetsAccess: boolean;
  onClose: () => void;
  onOpenAdmin: () => void;
  onRequestConfirmation: (req: ConfirmationRequest) => void;
  onInquiryCreated: () => Promise<void>;
}

export function PropertyDetailModal({
  property,
  spreadsheetId,
  hasSheetsAccess,
  onClose,
  onOpenAdmin,
  onRequestConfirmation,
  onInquiryCreated,
}: PropertyDetailModalProps) {
  const [senderName, setSenderName] = useState('');
  const [senderEmail, setSenderEmail] = useState('');
  const [senderPhone, setSenderPhone] = useState('');
  const [visitDate, setVisitDate] = useState('');
  const [message, setMessage] = useState(
    'Saya tertarik untuk menjadwalkan kunjungan survei dan mengetahui detail legalitas properti ini.'
  );
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [submittedId, setSubmittedId] = useState<string | null>(null);

  if (!property) return null;

  const canWriteToSheet =
    !property.isPreviewOnly && Boolean(spreadsheetId) && hasSheetsAccess;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!canWriteToSheet) return;
    setErrorMsg('');

    onRequestConfirmation({
      title: 'Simpan Permintaan Survei ke Google Sheets?',
      description:
        'Data jadwal survei dan kontak Anda akan ditambahkan sebagai baris baru pada tab "Inquiries" di Google Spreadsheet.',
      confirmLabel: 'Kirim & Simpan ke Sheet',
      details: [
        `Properti: ${property.title}`,
        `Pengirim: ${senderName} (${senderPhone})`,
        visitDate ? `Tanggal: ${visitDate}` : 'Tanggal: Fleksibel',
      ],
      onConfirm: async () => {
        setSubmitting(true);
        try {
          const id = await createInquiryInSheet(spreadsheetId, {
            propertyId: property.id,
            propertyTitle: property.title,
            senderName,
            senderEmail,
            senderPhone,
            visitDate,
            message,
          });
          setSubmittedId(id);
          setSenderName('');
          setSenderEmail('');
          setSenderPhone('');
          setVisitDate('');
          await onInquiryCreated();
        } catch (err) {
          setErrorMsg(
            err instanceof Error
              ? err.message
              : 'Gagal menyimpan permintaan survei ke Google Sheets.'
          );
        } finally {
          setSubmitting(false);
        }
      },
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-6 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="property-detail-title"
      onClick={onClose}
    >
      <div
        className="bg-white border border-neutral-200 rounded-t-3xl sm:rounded-xl w-full max-w-5xl max-h-[92dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden pt-2.5 pb-1 flex justify-center shrink-0">
          <div className="w-10 h-1 bg-neutral-300 rounded-full" />
        </div>

        {/* Sticky Top Bar */}
        <div className="bg-white/95 backdrop-blur-xs border-b border-neutral-200 px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-xs text-neutral-500 truncate">
              {property.transactionType} · {property.category} · Sertifikat{' '}
              {property.certificate}
            </p>
            <h2
              id="property-detail-title"
              className="font-display text-lg sm:text-2xl font-semibold text-[#14181F] truncate"
            >
              {property.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup detail properti"
            className="min-w-[44px] min-h-[44px] rounded-xl sm:rounded-lg border border-neutral-200 flex items-center justify-center text-neutral-600 hover:bg-neutral-100 hover:text-[#14181F] transition-colors shrink-0 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12">
          {/* Left: Imagery + Architectural specs */}
          <div className="lg:col-span-7 p-4 sm:p-6 space-y-5 sm:space-y-6 lg:border-r border-neutral-200">
            <div className="aspect-[16/10] rounded-xl sm:rounded-lg overflow-hidden bg-neutral-100">
              <PropertyImage
                src={property.imageUrl}
                alt={property.title}
                fallbackTitle={property.title}
                className="w-full h-full object-cover"
              />
            </div>

            <div className="flex items-start gap-2 text-sm text-neutral-600">
              <MapPin className="w-4 h-4 text-neutral-500 mt-0.5 shrink-0" />
              <span>{property.addressLabel}</span>
            </div>

            {/* Key specs grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 border-y border-neutral-200 overflow-hidden">
              <div className="px-3 py-3 border-r border-b sm:border-b-0 border-neutral-200">
                <div className="text-xs text-neutral-500">Kamar Tidur</div>
                <div className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#14181F] mt-0.5">
                  {property.bedrooms > 0 ? `${property.bedrooms} Unit` : 'Non-Hunian'}
                </div>
              </div>
              <div className="px-3 py-3 border-b sm:border-b-0 sm:border-r border-neutral-200">
                <div className="text-xs text-neutral-500">Kamar Mandi</div>
                <div className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#14181F] mt-0.5">
                  {property.bathrooms} Unit
                </div>
              </div>
              <div className="px-3 py-3 border-r border-neutral-200">
                <div className="text-xs text-neutral-500">Luas Tanah</div>
                <div className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#14181F] mt-0.5">
                  {property.landArea > 0 ? `${property.landArea} m²` : 'Strata'}
                </div>
              </div>
              <div className="px-3 py-3">
                <div className="text-xs text-neutral-500">Luas Bangunan</div>
                <div className="font-mono tabular-nums text-sm sm:text-base font-medium text-[#14181F] mt-0.5">
                  {property.buildingArea} m²
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-sm font-semibold text-[#14181F] mb-2">
                Deskripsi Arsitektur
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                {property.description}
              </p>
            </div>

            {property.amenities.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#14181F] mb-2">
                  Fasilitas Utama
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  {property.amenities.join(' · ')}
                </p>
              </div>
            )}
          </div>

          {/* Right: Contiguous Purchase & Survey Scheduling Module */}
          <div
            id="form-survei"
            className="lg:col-span-5 p-4 sm:p-6 bg-[#FAFAFA] flex flex-col justify-between border-t lg:border-t-0 border-neutral-200"
          >
            <div className="space-y-5 sm:space-y-6">
              <div className="pb-4 sm:pb-5 border-b border-neutral-200">
                <div className="text-xs text-neutral-500 mb-1">
                  Harga Penawaran ({property.priceUnit})
                </div>
                <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#14181F]">
                  {formatIDR(property.price, property.priceUnit)}
                </div>
                <div className="font-mono tabular-nums text-xs text-neutral-500 mt-1">
                  {formatIDRFull(property.price)} · Status: {property.status}
                </div>
              </div>

              {!canWriteToSheet ? (
                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
                  <h4 className="text-sm font-semibold text-[#14181F]">
                    Hubungkan Google Sheets Terlebih Dahulu
                  </h4>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Untuk mencatat permintaan survei langsung ke spreadsheet, silakan masuk dengan Google dan hubungkan database Google Sheets pada Menu Admin.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenAdmin();
                    }}
                    className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 text-xs font-medium bg-[#14181F] text-white rounded-xl sm:rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                  >
                    <span>Buka Menu Admin</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              ) : submittedId ? (
                <div className="bg-white border border-neutral-200 rounded-xl p-5 space-y-3">
                  <div className="flex items-center gap-2 text-[#0F5132]">
                    <CheckCircle2 className="w-5 h-5" />
                    <h4 className="text-sm font-semibold">
                      Tersimpan di Google Sheets
                    </h4>
                  </div>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    Permintaan survei untuk{' '}
                    <span className="font-medium text-[#14181F]">
                      {property.title}
                    </span>{' '}
                    telah ditambahkan ke tab Inquiries dengan ID{' '}
                    <span className="font-mono text-[#14181F]">{submittedId}</span>.
                  </p>
                  <button
                    type="button"
                    onClick={() => setSubmittedId(null)}
                    className="min-h-[44px] px-4 py-2 text-xs font-medium text-[#14181F] border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
                  >
                    Kirim Permintaan Lain
                  </button>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <h3 className="text-sm font-semibold text-[#14181F]">
                      Jadwalkan Survei Lokasi
                    </h3>
                    <p className="text-xs text-neutral-500 mt-0.5">
                      Data akan dicatat langsung ke tab Inquiries pada Google Sheets.
                    </p>
                  </div>

                  {errorMsg && (
                    <div
                      role="alert"
                      className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2"
                    >
                      {errorMsg}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="inq-name"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Nama Lengkap
                    </label>
                    <input
                      id="inq-name"
                      type="text"
                      required
                      minLength={2}
                      maxLength={80}
                      value={senderName}
                      onChange={(e) => setSenderName(e.target.value)}
                      placeholder="Contoh: Hendra Wijaya"
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="inq-email"
                        className="block text-xs font-medium text-neutral-700 mb-1"
                      >
                        Email
                      </label>
                      <input
                        id="inq-email"
                        type="email"
                        required
                        maxLength={120}
                        value={senderEmail}
                        onChange={(e) => setSenderEmail(e.target.value)}
                        placeholder="hendra@contoh.id"
                        className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="inq-phone"
                        className="block text-xs font-medium text-neutral-700 mb-1"
                      >
                        No. WhatsApp / Telepon
                      </label>
                      <input
                        id="inq-phone"
                        type="tel"
                        required
                        minLength={6}
                        maxLength={24}
                        value={senderPhone}
                        onChange={(e) => setSenderPhone(e.target.value)}
                        placeholder="0812-3456-7890"
                        className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="inq-date"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Preferensi Tanggal Kunjungan (Opsional)
                    </label>
                    <input
                      id="inq-date"
                      type="date"
                      value={visitDate}
                      onChange={(e) => setVisitDate(e.target.value)}
                      className="w-full min-h-[44px] px-3 py-2 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inq-msg"
                      className="block text-xs font-medium text-neutral-700 mb-1"
                    >
                      Catatan atau Pertanyaan
                    </label>
                    <textarea
                      id="inq-msg"
                      required
                      minLength={5}
                      maxLength={1000}
                      rows={3}
                      value={message}
                      onChange={(e) => setMessage(e.target.value)}
                      className="w-full px-3 py-2.5 text-base sm:text-sm bg-white border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full min-h-[48px] py-2.5 px-4 text-sm font-medium text-white bg-[#0F5132] rounded-xl sm:rounded-lg hover:bg-[#0B3D25] disabled:opacity-60 transition-colors cursor-pointer"
                  >
                    {submitting ? 'Menyimpan ke Sheets...' : 'Kirim Permintaan Survei'}
                  </button>
                </form>
              )}
            </div>
          </div>
        </div>

        {/* Mobile Sticky Price + Jump-to-Survey Bar */}
        <div className="lg:hidden bg-white border-t border-neutral-200 px-4 py-3 pb-safe flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="text-[11px] text-neutral-500">Penawaran</div>
            <div className="font-mono tabular-nums text-sm font-semibold text-[#14181F] truncate">
              {formatIDR(property.price, property.priceUnit)}
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              document
                .getElementById('form-survei')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-[#0F5132] rounded-xl hover:bg-[#0B3D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Jadwalkan Survei
          </button>
        </div>
      </div>
    </div>
  );
}
