/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useCallback, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { AdminConsole } from './components/AdminConsole';
import {
  ConfirmationModal,
  type ConfirmationRequest,
} from './components/ConfirmationModal';
import { ErrorBoundary } from './components/ErrorBoundary';
import { MobileBottomNav, Navbar } from './components/Navbar';
import { PropertyDetailModal } from './components/PropertyDetailModal';
import { StorefrontView } from './components/StorefrontView';
import { PREVIEW_PROPERTIES } from './data/starterProperties';
import { googleSignIn, initAuth, logout } from './firebase';
import {
  fetchInquiriesFromSheet,
  fetchPropertiesFromSheet,
  fetchSpreadsheetMetadata,
  getStoredSpreadsheetId,
  setStoredSpreadsheetId,
  SheetsAuthError,
} from './services/sheetsService';
import type {
  Inquiry,
  Property,
  SpreadsheetConnectionInfo,
  TransactionType,
} from './types/property';

const SAVED_STORAGE_KEY = 'nusagraha_saved_ids';

export default function App() {
  const [activeView, setActiveView] = useState<'storefront' | 'admin'>('storefront');
  const [transactionFilter, setTransactionFilter] = useState<'Semua' | TransactionType>('Semua');
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);

  // Google Auth & in-memory OAuth access token state
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [authLoading, setAuthLoading] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);
  const [authError, setAuthError] = useState('');

  // Connected Google Sheets state
  const [spreadsheetId, setSpreadsheetId] = useState<string>(() =>
    getStoredSpreadsheetId()
  );
  const [sheetInfo, setSheetInfo] = useState<SpreadsheetConnectionInfo | null>(
    null
  );
  const [sheetProperties, setSheetProperties] = useState<Property[]>([]);
  const [sheetInquiries, setSheetInquiries] = useState<Inquiry[]>([]);
  const [loadingSheetData, setLoadingSheetData] = useState(false);
  const [sheetError, setSheetError] = useState('');

  // Mandatory explicit confirmation dialog for Workspace API mutations
  const [confirmRequest, setConfirmRequest] = useState<ConfirmationRequest | null>(
    null
  );
  const [confirmBusy, setConfirmBusy] = useState(false);

  // Saved bookmarks in localStorage
  const [savedIds, setSavedIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(SAVED_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as string[]) : [];
    } catch {
      return [];
    }
  });

  const loadFromSpreadsheet = useCallback(async (targetId: string) => {
    if (!targetId) return;
    setLoadingSheetData(true);
    setSheetError('');
    try {
      const [meta, propsList, inqList] = await Promise.all([
        fetchSpreadsheetMetadata(targetId),
        fetchPropertiesFromSheet(targetId),
        fetchInquiriesFromSheet(targetId),
      ]);
      setSheetInfo(meta);
      setSheetProperties(propsList);
      setSheetInquiries(inqList);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        setNeedsAuth(true);
        setAuthError(err.message);
      } else {
        setSheetError(
          err instanceof Error
            ? err.message
            : 'Gagal memuat data dari Google Sheets.'
        );
      }
    } finally {
      setLoadingSheetData(false);
    }
  }, []);

  useEffect(() => {
    const unsub = initAuth(
      (authedUser) => {
        setUser(authedUser);
        setNeedsAuth(false);
        setAuthLoading(false);
      },
      (maybeUser) => {
        setUser(maybeUser);
        setNeedsAuth(true);
        setAuthLoading(false);
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!needsAuth && spreadsheetId) {
      loadFromSpreadsheet(spreadsheetId);
    }
  }, [needsAuth, spreadsheetId, loadFromSpreadsheet]);

  const handleGoogleLogin = async () => {
    setIsLoggingIn(true);
    setAuthError('');
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      if (spreadsheetId) {
        await loadFromSpreadsheet(spreadsheetId);
      }
    } catch (err) {
      setAuthError(
        err instanceof Error
          ? err.message
          : 'Gagal masuk dengan Google. Silakan coba lagi.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    setUser(null);
    setNeedsAuth(true);
    setSheetInfo(null);
    setSheetProperties([]);
    setSheetInquiries([]);
  };

  const handleConnectSpreadsheet = async (info: SpreadsheetConnectionInfo) => {
    setStoredSpreadsheetId(info.spreadsheetId);
    setSpreadsheetId(info.spreadsheetId);
    setSheetInfo(info);
    await loadFromSpreadsheet(info.spreadsheetId);
  };

  const handleDisconnectSpreadsheet = () => {
    setStoredSpreadsheetId('');
    setSpreadsheetId('');
    setSheetInfo(null);
    setSheetProperties([]);
    setSheetInquiries([]);
    setSheetError('');
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) => {
      const next = prev.includes(id)
        ? prev.filter((item) => item !== id)
        : [...prev, id];
      try {
        localStorage.setItem(SAVED_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  };

  const handleProceedConfirmation = async () => {
    if (!confirmRequest) return;
    setConfirmBusy(true);
    try {
      await confirmRequest.onConfirm();
      setConfirmRequest(null);
    } catch (err) {
      if (err instanceof SheetsAuthError) {
        setNeedsAuth(true);
        setAuthError(err.message);
      } else {
        setSheetError(
          err instanceof Error
            ? err.message
            : 'Operasi Google Sheets gagal dijalankan.'
        );
      }
      setConfirmRequest(null);
    } finally {
      setConfirmBusy(false);
    }
  };

  const hasSheetsAccess = Boolean(user) && !needsAuth;
  const usingPreviewFallback =
    !hasSheetsAccess || !sheetInfo || sheetProperties.length === 0;
  const publishedSheetProperties = sheetProperties.filter((p) => p.published);
  const displayProperties = usingPreviewFallback
    ? PREVIEW_PROPERTIES
    : publishedSheetProperties;

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-[#F8F8F7] text-[#14181F]">
        <Navbar
          activeView={activeView}
          onSwitchView={setActiveView}
          onSelectTransaction={(val) => {
            setShowSavedOnly(false);
            setTransactionFilter(val);
          }}
        />

        {activeView === 'storefront' ? (
          <StorefrontView
            properties={displayProperties}
            isLoading={loadingSheetData}
            isPreviewFallback={usingPreviewFallback}
            sheetTitle={sheetInfo?.title || null}
            hasSheetsAccess={hasSheetsAccess && Boolean(sheetInfo)}
            onRefreshSheets={() => loadFromSpreadsheet(spreadsheetId)}
            transactionFilter={transactionFilter}
            onTransactionFilterChange={setTransactionFilter}
            showSavedOnly={showSavedOnly}
            onShowSavedOnlyChange={setShowSavedOnly}
            savedIds={savedIds}
            onToggleSave={handleToggleSave}
            onSelectProperty={setSelectedProperty}
            onOpenAdmin={() => setActiveView('admin')}
          />
        ) : (
          <AdminConsole
            user={user}
            needsAuth={needsAuth}
            authLoading={authLoading}
            isLoggingIn={isLoggingIn}
            authError={authError}
            onGoogleLogin={handleGoogleLogin}
            onLogout={handleLogout}
            spreadsheetId={spreadsheetId}
            sheetInfo={sheetInfo}
            properties={sheetProperties}
            inquiries={sheetInquiries}
            loadingData={loadingSheetData}
            sheetError={sheetError}
            onConnectSpreadsheet={handleConnectSpreadsheet}
            onDisconnectSpreadsheet={handleDisconnectSpreadsheet}
            onRefreshData={() => loadFromSpreadsheet(spreadsheetId)}
            onRequestConfirmation={setConfirmRequest}
            onBackToStorefront={() => setActiveView('storefront')}
          />
        )}

        <MobileBottomNav
          activeView={activeView}
          transactionFilter={transactionFilter}
          showSavedOnly={showSavedOnly}
          savedCount={savedIds.length}
          onSelectHome={() => {
            setActiveView('storefront');
            setShowSavedOnly(false);
            setTransactionFilter('Semua');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          onSelectCatalogFilter={(type) => {
            setActiveView('storefront');
            setShowSavedOnly(false);
            setTransactionFilter(type);
            setTimeout(() => {
              document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
          onSelectSaved={() => {
            setActiveView('storefront');
            setTransactionFilter('Semua');
            setShowSavedOnly(true);
            setTimeout(() => {
              document.getElementById('katalog')?.scrollIntoView({ behavior: 'smooth' });
            }, 60);
          }}
          onSelectAdmin={() => {
            setActiveView('admin');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
        />

        <PropertyDetailModal
          property={selectedProperty}
          spreadsheetId={spreadsheetId}
          hasSheetsAccess={hasSheetsAccess && Boolean(sheetInfo)}
          onClose={() => setSelectedProperty(null)}
          onOpenAdmin={() => setActiveView('admin')}
          onRequestConfirmation={setConfirmRequest}
          onInquiryCreated={() => loadFromSpreadsheet(spreadsheetId)}
        />

        <ConfirmationModal
          request={confirmRequest}
          busy={confirmBusy}
          onCancel={() => {
            if (!confirmBusy) {
              confirmRequest?.onCancel?.();
              setConfirmRequest(null);
            }
          }}
          onProceed={handleProceedConfirmation}
        />
      </div>
    </ErrorBoundary>
  );
}
