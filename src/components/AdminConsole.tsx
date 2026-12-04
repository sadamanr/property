import { useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Building2,
  CalendarClock,
  ExternalLink,
  FileSpreadsheet,
  LayoutDashboard,
  Link2,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  createNusaGrahaSpreadsheet,
  createPropertyInSheet,
  deleteInquiryInSheet,
  deletePropertyInSheet,
  extractSpreadsheetId,
  fetchSpreadsheetMetadata,
  initializeTabsOnSpreadsheet,
  seedStarterPropertiesToSheet,
  updateInquiryInSheet,
  updatePropertyInSheet,
} from '../services/sheetsService';
import {
  formatIDR,
  type Inquiry,
  type InquiryStatus,
  type Property,
  type PropertyCategory,
  type PropertyInput,
  type PropertyStatus,
  type SpreadsheetConnectionInfo,
} from '../types/property';
import type { ConfirmationRequest } from './ConfirmationModal';
import { GoogleSignInButton } from './GoogleSignInButton';
import { PropertyFormModal } from './PropertyFormModal';
import { PropertyImage } from './PropertyImage';

interface AdminConsoleProps {
  user: User | null;
  needsAuth: boolean;
  authLoading: boolean;
  isLoggingIn: boolean;
  authError: string;
  onGoogleLogin: () => Promise<void>;
  onLogout: () => Promise<void>;
  spreadsheetId: string;
  sheetInfo: SpreadsheetConnectionInfo | null;
  properties: Property[];
  inquiries: Inquiry[];
  loadingData: boolean;
  sheetError: string;
  onConnectSpreadsheet: (info: SpreadsheetConnectionInfo) => Promise<void>;
  onDisconnectSpreadsheet: () => void;
  onRefreshData: () => Promise<void>;
  onRequestConfirmation: (req: ConfirmationRequest) => void;
  onBackToStorefront: () => void;
}

type AdminTab = 'overview' | 'properties' | 'inquiries';

export function AdminConsole({
  user,
  needsAuth,
  authLoading,
  isLoggingIn,
  authError,
  onGoogleLogin,
  onLogout,
  spreadsheetId,
  sheetInfo,
  properties,
  inquiries,
  loadingData,
  sheetError,
  onConnectSpreadsheet,
  onDisconnectSpreadsheet,
  onRefreshData,
  onRequestConfirmation,
  onBackToStorefront,
}: AdminConsoleProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [actionBanner, setActionBanner] = useState('');
  const [localError, setLocalError] = useState('');

  // Spreadsheet connector form
  const [sheetInput, setSheetInput] = useState(spreadsheetId);
  const [connectingSheet, setConnectingSheet] = useState(false);

  // Property filters & modal
  const [propSearch, setPropSearch] = useState('');
  const [propCategoryFilter, setPropCategoryFilter] = useState<'Semua' | PropertyCategory>('Semua');
  const [editingProperty, setEditingProperty] = useState<Property | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);

  // Inquiry filters & inline edits
  const [inquiryStatusFilter, setInquiryStatusFilter] = useState<'Semua' | InquiryStatus>('Semua');
  const [inquiryDrafts, setInquiryDrafts] = useState<
    Record<string, { status: InquiryStatus; adminNotes: string; visitDate: string }>
  >({});

  const filteredProps = useMemo(() => {
    const q = propSearch.trim().toLowerCase();
    return properties.filter((p) => {
      if (propCategoryFilter !== 'Semua' && p.category !== propCategoryFilter) {
        return false;
      }
      if (q) {
        const hay = `${p.title} ${p.city} ${p.district}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [properties, propSearch, propCategoryFilter]);

  const filteredInquiries = useMemo(() => {
    return inquiries.filter((inq) => {
      if (inquiryStatusFilter !== 'Semua' && inq.status !== inquiryStatusFilter) {
        return false;
      }
      return true;
    });
  }, [inquiries, inquiryStatusFilter]);

  const metrics = useMemo(() => {
    const publishedCount = properties.filter((p) => p.published).length;
    const draftCount = properties.length - publishedCount;
    const availableCount = properties.filter((p) => p.status === 'Tersedia').length;
    const newInquiriesCount = inquiries.filter((i) => i.status === 'Baru').length;
    return {
      totalProps: properties.length,
      publishedCount,
      draftCount,
      availableCount,
      totalInquiries: inquiries.length,
      newInquiriesCount,
    };
  }, [properties, inquiries]);

  // --- Spreadsheet setup handlers ---
  const handleCreateNewSheet = () => {
    setLocalError('');
    onRequestConfirmation({
      title: 'Buat Spreadsheet Baru di Google Drive?',
      description:
        'Aplikasi akan membuat file Google Spreadsheet baru bernama "NusaGraha Database Properti" beserta tab "Properties" dan "Inquiries".',
      confirmLabel: 'Buat Spreadsheet',
      onConfirm: async () => {
        setConnectingSheet(true);
        try {
          const info = await createNusaGrahaSpreadsheet(
            'NusaGraha Database Properti'
          );
          setSheetInput(info.spreadsheetId);
          await onConnectSpreadsheet(info);
          setActionBanner(
            `Spreadsheet "${info.title}" berhasil dibuat dan terhubung.`
          );
        } catch (err) {
          setLocalError(
            err instanceof Error ? err.message : 'Gagal membuat Google Spreadsheet.'
          );
        } finally {
          setConnectingSheet(false);
        }
      },
    });
  };

  const handleConnectExistingSheet = async () => {
    setLocalError('');
    const extracted = extractSpreadsheetId(sheetInput);
    if (!extracted) {
      setLocalError('Masukkan URL atau ID Google Spreadsheet yang valid.');
      return;
    }

    setConnectingSheet(true);
    try {
      const meta = await fetchSpreadsheetMetadata(extracted);
      if (!meta.hasPropertiesTab || !meta.hasInquiriesTab) {
        onRequestConfirmation({
          title: 'Siapkan Tab Properties & Inquiries?',
          description: `Spreadsheet "${meta.title}" belum memiliki tab "Properties" dan "Inquiries" dengan struktur kolom yang dibutuhkan. Tambahkan tab tersebut ke spreadsheet ini?`,
          confirmLabel: 'Tambahkan Tab & Hubungkan',
          details: [
            `Tab saat ini: ${meta.sheetNames.join(', ') || '-'}`,
            'Tab baru: Properties, Inquiries',
          ],
          onConfirm: async () => {
            const updatedMeta = await initializeTabsOnSpreadsheet(meta.spreadsheetId);
            await onConnectSpreadsheet(updatedMeta);
            setActionBanner(`Spreadsheet "${updatedMeta.title}" siap digunakan.`);
          },
        });
      } else {
        await onConnectSpreadsheet(meta);
        setActionBanner(`Terhubung ke spreadsheet "${meta.title}".`);
      }
    } catch (err) {
      setLocalError(
        err instanceof Error
          ? err.message
          : 'Gagal membaca metadata Google Spreadsheet.'
      );
    } finally {
      setConnectingSheet(false);
    }
  };

  // --- Mutating Spreadsheet Actions (all gated by ConfirmationModal) ---
  const handleSeedProperties = () => {
    onRequestConfirmation({
      title: 'Muat 6 Properti Awal ke Google Sheets?',
      description:
        'Tindakan ini akan menambahkan 6 baris contoh properti arsitektural ke tab "Properties" di Google Spreadsheet Anda.',
      confirmLabel: 'Muat ke Spreadsheet',
      details: ['Target tab: Properties', 'Jumlah baris: 6 unit properti'],
      onConfirm: async () => {
        const count = await seedStarterPropertiesToSheet(spreadsheetId);
        await onRefreshData();
        setActionBanner(
          count > 0
            ? `${count} unit properti awal berhasil ditambahkan ke Google Sheets.`
            : 'Seluruh properti awal sudah ada di Google Sheets.'
        );
      },
    });
  };

  const handleSaveProperty = async (input: PropertyInput): Promise<boolean> => {
    const targetTitle = input.title.trim();
    const isEdit = Boolean(editingProperty);

    return new Promise<boolean>((resolve, reject) => {
      onRequestConfirmation({
        title: isEdit
          ? 'Perbarui Baris Properti di Google Sheets?'
          : 'Tambahkan Properti Baru ke Google Sheets?',
        description: isEdit
          ? `Perubahan pada "${targetTitle}" akan menimpa baris data pada tab "Properties" di Google Spreadsheet.`
          : `Listing baru "${targetTitle}" akan ditambahkan sebagai baris baru pada tab "Properties" di Google Spreadsheet.`,
        confirmLabel: isEdit ? 'Simpan Perubahan' : 'Tambahkan ke Sheet',
        details: [
          `Tab target: Properties`,
          `Unit: ${targetTitle}`,
          `Harga: ${formatIDR(input.price, input.priceUnit)}`,
        ],
        onCancel: () => resolve(false),
        onConfirm: async () => {
          try {
            if (editingProperty) {
              await updatePropertyInSheet(
                spreadsheetId,
                editingProperty.id,
                input,
                editingProperty.createdAt
              );
              setActionBanner(`Baris "${targetTitle}" diperbarui di Google Sheets.`);
            } else {
              await createPropertyInSheet(spreadsheetId, input);
              setActionBanner(`Listing "${targetTitle}" ditambahkan ke Google Sheets.`);
            }
            await onRefreshData();
            resolve(true);
          } catch (err) {
            reject(err);
          }
        },
      });
    });
  };

  const handleQuickPropertyStatus = (
    prop: Property,
    newStatus: PropertyStatus
  ) => {
    if (prop.status === newStatus) return;
    onRequestConfirmation({
      title: 'Ubah Status Unit di Google Sheets?',
      description: `Status unit "${prop.title}" pada tab "Properties" akan diubah dari "${prop.status}" menjadi "${newStatus}".`,
      confirmLabel: 'Perbarui Status',
      onConfirm: async () => {
        await updatePropertyInSheet(
          spreadsheetId,
          prop.id,
          {
            title: prop.title,
            transactionType: prop.transactionType,
            category: prop.category,
            price: prop.price,
            priceUnit: prop.priceUnit,
            city: prop.city,
            district: prop.district,
            addressLabel: prop.addressLabel,
            bedrooms: prop.bedrooms,
            bathrooms: prop.bathrooms,
            landArea: prop.landArea,
            buildingArea: prop.buildingArea,
            certificate: prop.certificate,
            description: prop.description,
            imageUrl: prop.imageUrl,
            amenities: prop.amenities,
            status: newStatus,
            published: prop.published,
            featured: prop.featured,
          },
          prop.createdAt
        );
        await onRefreshData();
        setActionBanner(`Status "${prop.title}" diubah menjadi ${newStatus}.`);
      },
    });
  };

  const handleTogglePublished = (prop: Property) => {
    const nextPub = !prop.published;
    onRequestConfirmation({
      title: nextPub
        ? 'Publikasikan Properti di Katalog?'
        : 'Ubah Properti Menjadi Draf?',
      description: `Kolom publikasi untuk "${prop.title}" pada Google Sheets akan diubah menjadi ${nextPub ? 'TRUE (Publik)' : 'FALSE (Draf)'}.`,
      confirmLabel: 'Konfirmasi Perubahan',
      onConfirm: async () => {
        await updatePropertyInSheet(
          spreadsheetId,
          prop.id,
          {
            title: prop.title,
            transactionType: prop.transactionType,
            category: prop.category,
            price: prop.price,
            priceUnit: prop.priceUnit,
            city: prop.city,
            district: prop.district,
            addressLabel: prop.addressLabel,
            bedrooms: prop.bedrooms,
            bathrooms: prop.bathrooms,
            landArea: prop.landArea,
            buildingArea: prop.buildingArea,
            certificate: prop.certificate,
            description: prop.description,
            imageUrl: prop.imageUrl,
            amenities: prop.amenities,
            status: prop.status,
            published: nextPub,
            featured: prop.featured,
          },
          prop.createdAt
        );
        await onRefreshData();
        setActionBanner(
          `"${prop.title}" sekarang berstatus ${nextPub ? 'Publik' : 'Draf'}.`
        );
      },
    });
  };

  const handleDeleteProperty = (prop: Property) => {
    onRequestConfirmation({
      title: 'Hapus Properti dari Google Sheets?',
      description: `Baris untuk "${prop.title}" akan dihapus secara permanen dari tab "Properties" di Google Spreadsheet Anda.`,
      confirmLabel: 'Hapus Baris',
      tone: 'danger',
      details: [`ID: ${prop.id}`, `Properti: ${prop.title}`],
      onConfirm: async () => {
        await deletePropertyInSheet(spreadsheetId, prop.id);
        await onRefreshData();
        setActionBanner(`Baris "${prop.title}" telah dihapus dari Google Sheets.`);
      },
    });
  };

  const handleSaveInquiry = (inq: Inquiry) => {
    const draft = inquiryDrafts[inq.id] ?? {
      status: inq.status,
      adminNotes: inq.adminNotes,
      visitDate: inq.visitDate,
    };

    onRequestConfirmation({
      title: 'Perbarui Data Survei di Google Sheets?',
      description: `Status, jadwal kunjungan, dan catatan untuk permintaan dari "${inq.senderName}" akan diperbarui pada tab "Inquiries".`,
      confirmLabel: 'Simpan ke Sheet',
      details: [
        `Status baru: ${draft.status}`,
        draft.visitDate ? `Jadwal: ${draft.visitDate}` : 'Jadwal: Belum ditentukan',
      ],
      onConfirm: async () => {
        await updateInquiryInSheet(spreadsheetId, inq, draft);
        await onRefreshData();
        setActionBanner(`Data survei untuk ${inq.senderName} diperbarui.`);
      },
    });
  };

  const handleDeleteInquiry = (inq: Inquiry) => {
    onRequestConfirmation({
      title: 'Hapus Permintaan Survei dari Google Sheets?',
      description: `Baris permintaan survei dari "${inq.senderName}" untuk unit "${inq.propertyTitle}" akan dihapus dari tab "Inquiries".`,
      confirmLabel: 'Hapus Baris',
      tone: 'danger',
      onConfirm: async () => {
        await deleteInquiryInSheet(spreadsheetId, inq.id);
        await onRefreshData();
        setActionBanner(`Permintaan survei dari ${inq.senderName} dihapus.`);
      },
    });
  };

  // Loading auth state
  if (authLoading) {
    return (
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-20 pb-28 text-center">
        <p className="text-sm text-neutral-500">Memeriksa sesi autentikasi...</p>
      </div>
    );
  }

  // Auth Gate: Not signed in or missing access token
  if (!user || needsAuth) {
    return (
      <div className="max-w-md mx-auto px-4 sm:px-6 py-12 sm:py-20 pb-28">
        <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-6 sm:p-8 space-y-6">
          <div>
            <p className="text-xs font-medium text-[#0F5132] mb-1">
              Menu Admin · Database Google Sheets
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14181F]">
              Hubungkan Google Sheets
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed mt-2">
              {user
                ? 'Sesi token akses Google Sheets belum aktif di memori browser. Silakan masuk ulang untuk membaca dan mengelola spreadsheet Anda.'
                : 'Masuk dengan akun Google Anda untuk membuat atau menghubungkan Google Spreadsheet sebagai database listing properti dan survei.'}
            </p>
          </div>

          {authError && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {authError}
            </div>
          )}

          <div className="space-y-3">
            <GoogleSignInButton
              onClick={onGoogleLogin}
              disabled={isLoggingIn}
              label={isLoggingIn ? 'Menghubungkan...' : 'Sign in with Google'}
              className="w-full"
            />
            <button
              type="button"
              onClick={onBackToStorefront}
              className="w-full min-h-[44px] py-2.5 px-4 text-sm font-medium text-neutral-700 bg-white border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 transition-colors cursor-pointer"
            >
              Kembali ke Katalog Publik
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Spreadsheet Connection Screen (if no spreadsheetId connected yet)
  if (!spreadsheetId || !sheetInfo) {
    return (
      <div className="max-w-2xl mx-auto px-4 sm:px-6 py-10 sm:py-16 pb-28">
        <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-6 sm:p-8 space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-[#0F5132] mb-1">
                Konfigurasi Database Spreadsheet
              </p>
              <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#14181F]">
                Pilih atau Buat Google Spreadsheet
              </h1>
              <p className="text-sm text-neutral-600 leading-relaxed mt-2">
                Masuk sebagai{' '}
                <span className="font-mono text-[#14181F]">{user.email}</span>.
                Pilih untuk membuat spreadsheet baru secara otomatis atau tempel URL Google Sheets yang sudah Anda miliki.
              </p>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="min-h-[44px] px-3 py-2 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-xl hover:bg-neutral-50 shrink-0 cursor-pointer"
            >
              Keluar
            </button>
          </div>

          {(localError || sheetError) && (
            <div
              role="alert"
              className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3.5 py-2.5"
            >
              {localError || sheetError}
            </div>
          )}

          {/* Option 1: Create New Spreadsheet */}
          <div className="border border-neutral-200 rounded-xl p-5 space-y-3 bg-[#FAFAFA]">
            <div className="flex items-center gap-2 text-[#14181F]">
              <FileSpreadsheet className="w-4 h-4 text-[#0F5132]" />
              <h2 className="text-sm font-semibold">
                Opsi 1: Buat Spreadsheet Baru (Disarankan)
              </h2>
            </div>
            <p className="text-xs text-neutral-600 leading-relaxed">
              Membuat file Google Sheets baru di Google Drive Anda lengkap dengan tab{' '}
              <span className="font-mono">Properties</span> dan{' '}
              <span className="font-mono">Inquiries</span> beserta seluruh kolom header siap pakai.
            </p>
            <button
              type="button"
              disabled={connectingSheet}
              onClick={handleCreateNewSheet}
              className="min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-[#0F5132] rounded-xl sm:rounded-lg hover:bg-[#0B3D25] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {connectingSheet
                ? 'Membuat Spreadsheet...'
                : 'Buat Google Spreadsheet Baru'}
            </button>
          </div>

          {/* Option 2: Connect Existing Spreadsheet */}
          <div className="border border-neutral-200 rounded-xl p-5 space-y-3">
            <div className="flex items-center gap-2 text-[#14181F]">
              <Link2 className="w-4 h-4 text-neutral-600" />
              <h2 className="text-sm font-semibold">
                Opsi 2: Hubungkan Spreadsheet yang Sudah Ada
              </h2>
            </div>
            <p className="text-xs text-neutral-600">
              Tempel URL lengkap atau Spreadsheet ID dari Google Sheets Anda.
            </p>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                value={sheetInput}
                onChange={(e) => setSheetInput(e.target.value)}
                placeholder="https://docs.google.com/spreadsheets/d/..."
                className="flex-1 min-h-[44px] px-3 py-2 text-base sm:text-xs font-mono border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
              />
              <button
                type="button"
                disabled={connectingSheet || !sheetInput.trim()}
                onClick={handleConnectExistingSheet}
                className="min-h-[44px] px-4 py-2 text-xs font-medium text-white bg-[#14181F] rounded-xl sm:rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Hubungkan
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1360px] mx-auto px-4 sm:px-6 py-5 sm:py-8 pb-24 md:pb-12">
      <div className="flex flex-col lg:flex-row gap-5 sm:gap-8 items-start">
        {/* Mobile Admin Header & Segmented Switch */}
        <div className="w-full lg:hidden space-y-3">
          <div className="bg-white border border-neutral-200 rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] text-[#0F5132] font-medium truncate">
                Sheets: {sheetInfo.title}
              </p>
              <p className="text-sm font-semibold text-[#14181F] truncate">
                {user.displayName || user.email}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <a
                href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-[44px] min-h-[44px] flex items-center justify-center text-neutral-700 border border-neutral-200 rounded-xl hover:bg-neutral-50"
                aria-label="Buka di Google Sheets"
              >
                <ExternalLink className="w-4 h-4" />
              </a>
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[44px] px-3 py-2 text-xs font-medium text-neutral-600 border border-neutral-200 rounded-xl hover:text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Keluar</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-1 p-1 bg-neutral-200/70 rounded-xl">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`min-h-[44px] px-2 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-white text-[#14181F] shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              Ringkasan
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className={`min-h-[44px] px-2 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'properties'
                  ? 'bg-white text-[#14181F] shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              Properti ({metrics.totalProps})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`min-h-[44px] px-2 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-white text-[#14181F] shadow-xs'
                  : 'text-neutral-600'
              }`}
            >
              Survei ({metrics.totalInquiries})
            </button>
          </div>
        </div>

        {/* Desktop Sidebar Navigation (256px) */}
        <aside className="hidden lg:block w-64 shrink-0 bg-white border border-neutral-200 rounded-xl p-4 space-y-6">
          <div className="px-2 pt-1 pb-3 border-b border-neutral-100 space-y-1">
            <p className="text-xs text-neutral-500">Administrator Aktif</p>
            <p className="text-sm font-semibold text-[#14181F] truncate">
              {user.displayName || 'Admin NusaGraha'}
            </p>
            <p className="text-xs font-mono text-neutral-500 truncate">
              {user.email}
            </p>
          </div>

          <div className="px-2 pb-3 border-b border-neutral-100 space-y-2">
            <p className="text-[11px] font-medium text-[#0F5132]">
              Database Google Sheets
            </p>
            <p className="text-xs font-medium text-[#14181F] truncate">
              {sheetInfo.title}
            </p>
            <div className="flex flex-col gap-1.5 pt-1">
              <a
                href={`https://docs.google.com/spreadsheets/d/${spreadsheetId}/edit`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-neutral-600 hover:text-[#14181F]"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Buka di Google Sheets</span>
              </a>
              <button
                type="button"
                onClick={onDisconnectSpreadsheet}
                className="text-left text-xs text-neutral-500 hover:text-[#14181F] cursor-pointer"
              >
                Ganti Spreadsheet
              </button>
            </div>
          </div>

          <nav aria-label="Menu Admin" className="flex flex-col gap-1">
            <button
              type="button"
              onClick={() => setActiveTab('overview')}
              className={`flex items-center gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'overview'
                  ? 'bg-[#14181F] text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#14181F]'
              }`}
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>Ringkasan</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('properties')}
              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'properties'
                  ? 'bg-[#14181F] text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#14181F]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <Building2 className="w-4 h-4" />
                <span>Kelola Properti</span>
              </span>
              <span className="font-mono tabular-nums opacity-80">
                {metrics.totalProps}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('inquiries')}
              className={`flex items-center justify-between gap-2.5 px-3 py-2.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                activeTab === 'inquiries'
                  ? 'bg-[#14181F] text-white'
                  : 'text-neutral-600 hover:bg-neutral-100 hover:text-[#14181F]'
              }`}
            >
              <span className="inline-flex items-center gap-2.5">
                <CalendarClock className="w-4 h-4" />
                <span>Jadwal Survei</span>
              </span>
              <span className="font-mono tabular-nums opacity-80">
                {metrics.newInquiriesCount > 0
                  ? `${metrics.newInquiriesCount} baru`
                  : metrics.totalInquiries}
              </span>
            </button>
          </nav>

          <div className="pt-3 border-t border-neutral-100">
            <button
              type="button"
              onClick={onLogout}
              className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium text-neutral-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Keluar Sesi Google</span>
            </button>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <div className="flex-1 min-w-0 w-full space-y-5 sm:space-y-6">
          {/* Top Context Bar */}
          <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-neutral-500">
                Google Sheets / {sheetInfo.title} /{' '}
                {activeTab === 'overview'
                  ? 'Ringkasan'
                  : activeTab === 'properties'
                    ? 'Properties'
                    : 'Inquiries'}
              </p>
              <h1 className="font-display text-xl sm:text-2xl font-semibold text-[#14181F] mt-0.5">
                {activeTab === 'overview'
                  ? 'Ringkasan Portofolio & Survei'
                  : activeTab === 'properties'
                    ? 'Manajemen Listing Properti'
                    : 'Daftar Permintaan Survei'}
              </h1>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 sm:gap-3 shrink-0">
              <button
                type="button"
                disabled={loadingData}
                onClick={onRefreshData}
                className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-neutral-700 bg-white border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingData ? 'animate-spin' : ''}`} />
                <span>Sinkronkan</span>
              </button>

              {properties.length === 0 && (
                <button
                  type="button"
                  onClick={handleSeedProperties}
                  className="min-h-[44px] sm:min-h-[38px] inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#14181F] bg-neutral-100 border border-neutral-300 rounded-xl sm:rounded-lg hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Muat 6 Properti Awal</span>
                </button>
              )}

              <button
                type="button"
                onClick={() => {
                  setEditingProperty(null);
                  setIsFormOpen(true);
                }}
                className="min-h-[44px] sm:min-h-[38px] flex-1 sm:flex-initial inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#0F5132] rounded-xl sm:rounded-lg hover:bg-[#0B3D25] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Properti</span>
              </button>
            </div>
          </div>

          {(actionBanner || sheetError || localError) && (
            <div
              className={`border rounded-xl px-4 py-3 flex items-center justify-between gap-4 text-xs ${
                sheetError || localError
                  ? 'bg-red-50 border-red-200 text-red-700'
                  : 'bg-white border-neutral-300 text-[#14181F]'
              }`}
            >
              <span>{sheetError || localError || actionBanner}</span>
              <button
                type="button"
                onClick={() => {
                  setActionBanner('');
                  setLocalError('');
                }}
                className="min-h-[36px] px-2 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
              >
                Tutup
              </button>
            </div>
          )}

          {/* TAB: OVERVIEW */}
          {activeTab === 'overview' && (
            <div className="space-y-5 sm:space-y-6">
              <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl grid grid-cols-2 lg:grid-cols-4 overflow-hidden">
                <div className="p-4 sm:p-6 border-r border-b lg:border-b-0 border-neutral-200">
                  <div className="text-xs text-neutral-500">Total Listing</div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#14181F] mt-1">
                    {metrics.totalProps}
                  </div>
                  <div className="text-[11px] sm:text-xs text-neutral-500 mt-1">
                    {metrics.publishedCount} Publik · {metrics.draftCount} Draf
                  </div>
                </div>
                <div className="p-4 sm:p-6 border-b lg:border-b-0 lg:border-r border-neutral-200">
                  <div className="text-xs text-neutral-500">Unit Tersedia</div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#0F5132] mt-1">
                    {metrics.availableCount}
                  </div>
                  <div className="text-[11px] sm:text-xs text-neutral-500 mt-1">
                    Siap dipasarkan
                  </div>
                </div>
                <div className="p-4 sm:p-6 border-r border-neutral-200">
                  <div className="text-xs text-neutral-500">Permintaan Survei</div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-[#14181F] mt-1">
                    {metrics.totalInquiries}
                  </div>
                  <div className="text-[11px] sm:text-xs text-neutral-500 mt-1">
                    Tab Inquiries
                  </div>
                </div>
                <div className="p-4 sm:p-6">
                  <div className="text-xs text-neutral-500">Survei Baru Masuk</div>
                  <div className="font-mono tabular-nums text-xl sm:text-2xl font-semibold text-amber-700 mt-1">
                    {metrics.newInquiriesCount}
                  </div>
                  <div className="text-[11px] sm:text-xs text-neutral-500 mt-1">
                    Perlu tindak lanjut
                  </div>
                </div>
              </div>

              {properties.length === 0 && !loadingData && (
                <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl p-5 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <h2 className="text-base font-semibold text-[#14181F]">
                      Tab Properties Masih Kosong
                    </h2>
                    <p className="text-sm text-neutral-600 mt-1">
                      Muat 6 properti arsitektural awal langsung ke Google Sheets Anda dalam satu klik, atau tambahkan unit pertama secara manual.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={handleSeedProperties}
                    className="min-h-[44px] px-4 py-2.5 text-xs font-medium text-white bg-[#14181F] rounded-xl sm:rounded-lg hover:bg-neutral-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Muat 6 Properti Awal
                  </button>
                </div>
              )}

              {/* Recent Inquiries preview */}
              <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl overflow-hidden">
                <div className="px-4 sm:px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-[#14181F]">
                    Permintaan Survei Terbaru
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab('inquiries')}
                    className="min-h-[36px] text-xs font-medium text-[#0F5132] hover:underline cursor-pointer"
                  >
                    Kelola Semua
                  </button>
                </div>
                {inquiries.length === 0 ? (
                  <div className="p-8 text-center text-sm text-neutral-500">
                    Belum ada permintaan survei pada tab Inquiries.
                  </div>
                ) : (
                  <div className="divide-y divide-neutral-100">
                    {inquiries.slice(0, 5).map((inq) => (
                      <div
                        key={inq.id}
                        className="px-4 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#14181F] truncate">
                            {inq.senderName} ·{' '}
                            <span className="font-normal text-neutral-600">
                              {inq.propertyTitle}
                            </span>
                          </p>
                          <p className="text-xs text-neutral-500 mt-0.5 truncate">
                            {inq.senderPhone} · {inq.senderEmail}
                            {inq.visitDate ? ` · Rencana: ${inq.visitDate}` : ''}
                          </p>
                        </div>
                        <span
                          className={`text-xs font-medium shrink-0 ${
                            inq.status === 'Baru'
                              ? 'text-amber-700'
                              : inq.status === 'Selesai'
                                ? 'text-[#0F5132]'
                                : 'text-neutral-700'
                          }`}
                        >
                          Status: {inq.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB: PROPERTIES CRUD (MOBILE CARDS + DESKTOP TABLE) */}
          {activeTab === 'properties' && (
            <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl overflow-hidden">
              <div className="p-4 sm:px-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 sm:max-w-sm">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="search"
                    value={propSearch}
                    onChange={(e) => setPropSearch(e.target.value)}
                    placeholder="Cari judul atau lokasi properti..."
                    className="w-full min-h-[44px] sm:min-h-[36px] pl-9 pr-3 py-2 text-base sm:text-xs border border-neutral-300 rounded-xl sm:rounded-lg focus:outline-none focus:border-[#0F5132]"
                  />
                </div>

                <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl sm:rounded-lg overflow-x-auto no-scrollbar">
                  {(['Semua', 'Rumah', 'Apartemen', 'Vila', 'Komersial'] as const).map(
                    (cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setPropCategoryFilter(cat)}
                        className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          propCategoryFilter === cat
                            ? 'bg-white text-[#14181F] shadow-xs'
                            : 'text-neutral-600 hover:text-[#14181F]'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  )}
                </div>
              </div>

              {loadingData ? (
                <div className="p-8 text-center text-sm text-neutral-500">
                  Membaca baris dari Google Sheets...
                </div>
              ) : filteredProps.length === 0 ? (
                <div className="p-10 text-center space-y-3">
                  <p className="text-sm font-medium text-[#14181F]">
                    Tidak ada baris properti ditemukan
                  </p>
                  <p className="text-xs text-neutral-500">
                    Tambahkan unit properti baru atau muat 6 katalog awal ke Google Sheets.
                  </p>
                </div>
              ) : (
                <>
                  {/* Mobile Native Card List (< md) */}
                  <div className="md:hidden divide-y divide-neutral-200">
                    {filteredProps.map((prop) => (
                      <div key={prop.id} className="p-4 space-y-3.5">
                        <div className="flex items-start gap-3">
                          <div className="w-20 h-16 rounded-xl overflow-hidden bg-neutral-100 shrink-0">
                            <PropertyImage
                              src={prop.imageUrl}
                              alt={prop.title}
                            />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-[11px] text-neutral-500 truncate">
                              {prop.transactionType} · {prop.category} · {prop.city}
                            </p>
                            <h3 className="text-sm font-semibold text-[#14181F] line-clamp-1 mt-0.5">
                              {prop.title}
                            </h3>
                            <p className="font-mono tabular-nums text-sm font-medium text-[#0F5132] mt-1">
                              {formatIDR(prop.price, prop.priceUnit)}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 gap-2.5">
                          <select
                            value={prop.status}
                            aria-label={`Ubah status ${prop.title}`}
                            onChange={(e) =>
                              handleQuickPropertyStatus(
                                prop,
                                e.target.value as PropertyStatus
                              )
                            }
                            className="min-h-[44px] px-3 py-2 text-xs font-medium border border-neutral-300 rounded-xl bg-white focus:outline-none focus:border-[#0F5132]"
                          >
                            <option value="Tersedia">Status: Tersedia</option>
                            <option value="Terjual">Status: Terjual</option>
                            <option value="Disewa">Status: Disewa</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleTogglePublished(prop)}
                            className={`min-h-[44px] px-3 py-2 text-xs font-medium border rounded-xl transition-colors cursor-pointer ${
                              prop.published
                                ? 'border-[#0F5132]/30 bg-[#0F5132]/5 text-[#0F5132]'
                                : 'border-neutral-300 bg-neutral-50 text-neutral-600'
                            }`}
                          >
                            {prop.published ? 'Tayang: Publik' : 'Tayang: Draf'}
                          </button>
                        </div>

                        <div className="flex items-center justify-end gap-2 pt-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProperty(prop);
                              setIsFormOpen(true);
                            }}
                            className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-[#14181F] bg-neutral-100 rounded-xl hover:bg-neutral-200 cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            <span>Ubah Detail</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProperty(prop)}
                            aria-label={`Hapus ${prop.title}`}
                            className="min-w-[44px] min-h-[44px] inline-flex items-center justify-center text-red-700 bg-red-50 rounded-xl hover:bg-red-100 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table View (>= md) */}
                  <div className="hidden md:block overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b border-neutral-200 bg-neutral-50 text-xs font-medium text-neutral-500">
                          <th className="py-3 px-6">Properti</th>
                          <th className="py-3 px-4">Kategori</th>
                          <th className="py-3 px-4 text-right">Harga</th>
                          <th className="py-3 px-4">Status Unit</th>
                          <th className="py-3 px-4">Publikasi</th>
                          <th className="py-3 px-6 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-neutral-100 text-xs">
                        {filteredProps.map((prop) => (
                          <tr key={prop.id} className="hover:bg-neutral-50/70">
                            <td className="py-3 px-6">
                              <div className="flex items-center gap-3 min-w-[220px]">
                                <div className="w-12 h-9 rounded overflow-hidden bg-neutral-100 shrink-0">
                                  <PropertyImage
                                    src={prop.imageUrl}
                                    alt={prop.title}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="font-medium text-[#14181F] truncate max-w-[240px]">
                                    {prop.title}
                                  </div>
                                  <div className="text-neutral-500 truncate">
                                    {prop.district}, {prop.city}
                                  </div>
                                </div>
                              </div>
                            </td>
                            <td className="py-3 px-4 text-neutral-600 whitespace-nowrap">
                              {prop.transactionType} · {prop.category}
                            </td>
                            <td className="py-3 px-4 text-right font-mono tabular-nums font-medium text-[#14181F] whitespace-nowrap">
                              {formatIDR(prop.price, prop.priceUnit)}
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <select
                                value={prop.status}
                                aria-label={`Ubah status ${prop.title}`}
                                onChange={(e) =>
                                  handleQuickPropertyStatus(
                                    prop,
                                    e.target.value as PropertyStatus
                                  )
                                }
                                className="px-2.5 py-1 text-xs border border-neutral-300 rounded-md bg-white focus:outline-none focus:border-[#0F5132] cursor-pointer"
                              >
                                <option value="Tersedia">Tersedia</option>
                                <option value="Terjual">Terjual</option>
                                <option value="Disewa">Disewa</option>
                              </select>
                            </td>
                            <td className="py-3 px-4 whitespace-nowrap">
                              <button
                                type="button"
                                onClick={() => handleTogglePublished(prop)}
                                className={`text-xs font-medium underline underline-offset-4 cursor-pointer ${
                                  prop.published
                                    ? 'text-[#0F5132]'
                                    : 'text-neutral-500'
                                }`}
                              >
                                {prop.published ? 'Publik' : 'Draf'}
                              </button>
                            </td>
                            <td className="py-3 px-6 text-right whitespace-nowrap">
                              <span className="inline-flex items-center gap-1.5">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setEditingProperty(prop);
                                    setIsFormOpen(true);
                                  }}
                                  aria-label={`Edit ${prop.title}`}
                                  className="p-2 text-neutral-600 hover:text-[#14181F] hover:bg-neutral-100 rounded-md transition-colors cursor-pointer"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteProperty(prop)}
                                  aria-label={`Hapus ${prop.title}`}
                                  className="p-2 text-neutral-600 hover:text-red-700 hover:bg-red-50 rounded-md transition-colors cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              )}
            </div>
          )}

          {/* TAB: INQUIRIES MANAGER */}
          {activeTab === 'inquiries' && (
            <div className="bg-white border border-neutral-200 rounded-2xl sm:rounded-xl overflow-hidden">
              <div className="p-4 sm:px-6 border-b border-neutral-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-1 p-1 bg-neutral-100 rounded-xl sm:rounded-lg overflow-x-auto no-scrollbar">
                  {(['Semua', 'Baru', 'Diproses', 'Terjadwal', 'Selesai'] as const).map(
                    (st) => (
                      <button
                        key={st}
                        type="button"
                        onClick={() => setInquiryStatusFilter(st)}
                        className={`min-h-[38px] sm:min-h-0 px-3 py-1.5 sm:py-1 text-xs font-medium rounded-lg sm:rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                          inquiryStatusFilter === st
                            ? 'bg-white text-[#14181F] shadow-xs'
                            : 'text-neutral-600 hover:text-[#14181F]'
                        }`}
                      >
                        {st}
                      </button>
                    )
                  )}
                </div>
                <span className="text-xs text-neutral-500 tabular-nums">
                  {filteredInquiries.length} permintaan
                </span>
              </div>

              {filteredInquiries.length === 0 ? (
                <div className="p-10 text-center text-sm text-neutral-500">
                  Belum ada permintaan survei pada status ini.
                </div>
              ) : (
                <div className="divide-y divide-neutral-200">
                  {filteredInquiries.map((inq) => {
                    const draft = inquiryDrafts[inq.id] ?? {
                      status: inq.status,
                      adminNotes: inq.adminNotes,
                      visitDate: inq.visitDate,
                    };
                    return (
                      <div key={inq.id} className="p-4 sm:p-6 space-y-4">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-xs text-neutral-500 truncate">
                              Unit:{' '}
                              <span className="text-[#14181F] font-medium">
                                {inq.propertyTitle}
                              </span>
                            </div>
                            <h3 className="text-base font-semibold text-[#14181F] mt-0.5">
                              {inq.senderName}
                            </h3>
                            <p className="text-xs font-mono text-neutral-600 mt-0.5 break-all">
                              {inq.senderPhone} · {inq.senderEmail}
                            </p>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleDeleteInquiry(inq)}
                            className="min-w-[44px] min-h-[44px] flex items-center justify-center text-neutral-500 hover:text-red-700 hover:bg-red-50 rounded-xl sm:rounded-md transition-colors shrink-0 cursor-pointer"
                            aria-label="Hapus permintaan"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>

                        <p className="text-sm text-neutral-700 bg-neutral-50 border border-neutral-200 rounded-xl sm:rounded-lg p-3.5">
                          {inq.message}
                        </p>

                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                          <div className="sm:col-span-3">
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              Status Tindak Lanjut
                            </label>
                            <select
                              value={draft.status}
                              onChange={(e) =>
                                setInquiryDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: {
                                    ...draft,
                                    status: e.target.value as InquiryStatus,
                                  },
                                }))
                              }
                              className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
                            >
                              <option value="Baru">Baru</option>
                              <option value="Diproses">Diproses</option>
                              <option value="Terjadwal">Terjadwal</option>
                              <option value="Selesai">Selesai</option>
                            </select>
                          </div>

                          <div className="sm:col-span-3">
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              Jadwal Survei
                            </label>
                            <input
                              type="date"
                              value={draft.visitDate}
                              onChange={(e) =>
                                setInquiryDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: {
                                    ...draft,
                                    visitDate: e.target.value,
                                  },
                                }))
                              }
                              className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
                            />
                          </div>

                          <div className="sm:col-span-4">
                            <label className="block text-xs font-medium text-neutral-600 mb-1">
                              Catatan Internal Admin
                            </label>
                            <input
                              type="text"
                              maxLength={500}
                              value={draft.adminNotes}
                              onChange={(e) =>
                                setInquiryDrafts((prev) => ({
                                  ...prev,
                                  [inq.id]: {
                                    ...draft,
                                    adminNotes: e.target.value,
                                  },
                                }))
                              }
                              placeholder="Contoh: Jadwal dikonfirmasi pukul 10.00 WIB"
                              className="w-full min-h-[44px] sm:min-h-[38px] px-3 py-2 text-base sm:text-xs border border-neutral-300 rounded-xl sm:rounded-lg bg-white focus:outline-none focus:border-[#0F5132]"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <button
                              type="button"
                              onClick={() => handleSaveInquiry(inq)}
                              className="w-full min-h-[44px] sm:min-h-[38px] py-2 px-3 text-xs font-medium text-white bg-[#14181F] rounded-xl sm:rounded-lg hover:bg-neutral-800 transition-colors cursor-pointer"
                            >
                              Simpan
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {isFormOpen && (
        <PropertyFormModal
          initialProperty={editingProperty}
          onClose={() => {
            setIsFormOpen(false);
            setEditingProperty(null);
          }}
          onSubmit={handleSaveProperty}
        />
      )}
    </div>
  );
}
