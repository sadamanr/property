export type TransactionType = 'Dijual' | 'Disewa';
export type PropertyCategory = 'Rumah' | 'Apartemen' | 'Vila' | 'Komersial';
export type PriceUnit = 'Total' | 'Per Tahun' | 'Per Bulan';
export type CertificateType = 'SHM' | 'HGB' | 'Strata Title' | 'PPJB';
export type PropertyStatus = 'Tersedia' | 'Terjual' | 'Disewa';
export type InquiryStatus = 'Baru' | 'Diproses' | 'Terjadwal' | 'Selesai';

export interface Property {
  id: string;
  title: string;
  transactionType: TransactionType;
  category: PropertyCategory;
  price: number;
  priceUnit: PriceUnit;
  city: string;
  district: string;
  addressLabel: string;
  bedrooms: number;
  bathrooms: number;
  landArea: number;
  buildingArea: number;
  certificate: CertificateType;
  description: string;
  imageUrl: string;
  amenities: string[];
  status: PropertyStatus;
  published: boolean;
  featured: boolean;
  createdAt: string;
  updatedAt: string;
  isPreviewOnly?: boolean;
}

export interface PropertyInput {
  title: string;
  transactionType: TransactionType;
  category: PropertyCategory;
  price: number;
  priceUnit: PriceUnit;
  city: string;
  district: string;
  addressLabel: string;
  bedrooms: number;
  bathrooms: number;
  landArea: number;
  buildingArea: number;
  certificate: CertificateType;
  description: string;
  imageUrl: string;
  amenities: string[];
  status: PropertyStatus;
  published: boolean;
  featured: boolean;
}

export interface Inquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  visitDate: string;
  message: string;
  status: InquiryStatus;
  adminNotes: string;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryInput {
  propertyId: string;
  propertyTitle: string;
  senderName: string;
  senderEmail: string;
  senderPhone: string;
  visitDate: string;
  message: string;
}

export interface SpreadsheetConnectionInfo {
  spreadsheetId: string;
  title: string;
  sheetNames: string[];
  hasPropertiesTab: boolean;
  hasInquiriesTab: boolean;
}

export const PROPERTY_LIMITS = {
  titleMin: 4,
  titleMax: 140,
  cityMin: 2,
  cityMax: 60,
  districtMin: 2,
  districtMax: 80,
  addressMin: 3,
  addressMax: 160,
  descriptionMin: 10,
  descriptionMax: 2000,
  imageUrlMax: 500,
  amenitiesMaxCount: 10,
  amenityItemMax: 60,
} as const;

export const INQUIRY_LIMITS = {
  senderNameMin: 2,
  senderNameMax: 80,
  senderEmailMax: 120,
  emailPattern: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  senderPhoneMin: 6,
  senderPhoneMax: 24,
  visitDateMax: 20,
  messageMin: 5,
  messageMax: 1000,
  adminNotesMax: 500,
} as const;

export function formatIDR(price: number, unit: PriceUnit = 'Total'): string {
  const suffix =
    unit === 'Per Tahun' ? ' / thn' : unit === 'Per Bulan' ? ' / bln' : '';

  if (price >= 1_000_000_000) {
    const billions = price / 1_000_000_000;
    const formatted = Number.isInteger(billions)
      ? billions.toString()
      : billions.toFixed(1).replace('.', ',');
    return `Rp ${formatted} M${suffix}`;
  }
  if (price >= 1_000_000) {
    const millions = price / 1_000_000;
    const formatted = Number.isInteger(millions)
      ? millions.toString()
      : millions.toFixed(0);
    return `Rp ${formatted} Jt${suffix}`;
  }
  return `Rp ${new Intl.NumberFormat('id-ID').format(price)}${suffix}`;
}

export function formatIDRFull(price: number): string {
  return `Rp ${new Intl.NumberFormat('id-ID').format(price)}`;
}
