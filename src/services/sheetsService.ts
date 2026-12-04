import { getAccessToken } from '../firebase';
import { STARTER_PROPERTY_INPUTS } from '../data/starterProperties';
import {
  INQUIRY_LIMITS,
  PROPERTY_LIMITS,
  type CertificateType,
  type Inquiry,
  type InquiryInput,
  type InquiryStatus,
  type PriceUnit,
  type Property,
  type PropertyCategory,
  type PropertyInput,
  type PropertyStatus,
  type SpreadsheetConnectionInfo,
  type TransactionType,
} from '../types/property';

const SHEETS_API_BASE = 'https://sheets.googleapis.com/v4/spreadsheets';
const SPREADSHEET_ID_STORAGE_KEY = 'nusagraha_spreadsheet_id';

export const PROPERTIES_TAB = 'Properties';
export const INQUIRIES_TAB = 'Inquiries';

const PROPERTIES_HEADERS = [
  'id',
  'title',
  'transactionType',
  'category',
  'price',
  'priceUnit',
  'city',
  'district',
  'addressLabel',
  'bedrooms',
  'bathrooms',
  'landArea',
  'buildingArea',
  'certificate',
  'description',
  'imageUrl',
  'amenities',
  'status',
  'published',
  'featured',
  'createdAt',
  'updatedAt',
];

const INQUIRIES_HEADERS = [
  'id',
  'propertyId',
  'propertyTitle',
  'senderName',
  'senderEmail',
  'senderPhone',
  'visitDate',
  'message',
  'status',
  'adminNotes',
  'createdAt',
  'updatedAt',
];

export class SheetsAuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'SheetsAuthError';
  }
}

export function getStoredSpreadsheetId(): string {
  try {
    return localStorage.getItem(SPREADSHEET_ID_STORAGE_KEY) || '';
  } catch {
    return '';
  }
}

export function setStoredSpreadsheetId(id: string): void {
  try {
    if (id.trim()) {
      localStorage.setItem(SPREADSHEET_ID_STORAGE_KEY, id.trim());
    } else {
      localStorage.removeItem(SPREADSHEET_ID_STORAGE_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}

export function extractSpreadsheetId(input: string): string {
  const trimmed = input.trim();
  const urlMatch = trimmed.match(/\/spreadsheets\/d\/([a-zA-Z0-9_-]+)/);
  if (urlMatch && urlMatch[1]) {
    return urlMatch[1];
  }
  return trimmed;
}

async function sheetsFetch<T>(url: string, init?: RequestInit): Promise<T> {
  const token = await getAccessToken();
  if (!token) {
    throw new SheetsAuthError(
      'Sesi izin Google Sheets belum aktif. Silakan masuk dengan Google terlebih dahulu.'
    );
  }

  const res = await fetch(url, {
    ...init,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  });

  if (res.status === 401) {
    throw new SheetsAuthError(
      'Sesi akses Google Sheets berakhir. Silakan masuk kembali dengan Google.'
    );
  }

  if (!res.ok) {
    let errMsg = `Google Sheets API error (${res.status})`;
    try {
      const errBody = await res.json();
      if (errBody?.error?.message) {
        errMsg = errBody.error.message;
      }
    } catch {
      // fallback message
    }
    throw new Error(errMsg);
  }

  return (await res.json()) as T;
}

interface SheetMetadataResponse {
  spreadsheetId: string;
  properties: {
    title: string;
  };
  sheets: Array<{
    properties: {
      sheetId: number;
      title: string;
    };
  }>;
}

export async function fetchSpreadsheetMetadata(
  spreadsheetId: string
): Promise<SpreadsheetConnectionInfo & { sheetIds: Record<string, number> }> {
  const cleanId = extractSpreadsheetId(spreadsheetId);
  if (!cleanId) {
    throw new Error('ID atau URL Google Spreadsheet tidak valid.');
  }

  const url = `${SHEETS_API_BASE}/${encodeURIComponent(cleanId)}?fields=spreadsheetId,properties.title,sheets.properties(sheetId,title)`;
  const meta = await sheetsFetch<SheetMetadataResponse>(url);

  const sheetNames = (meta.sheets || []).map((s) => s.properties.title);
  const sheetIds: Record<string, number> = {};
  for (const s of meta.sheets || []) {
    sheetIds[s.properties.title] = s.properties.sheetId;
  }

  return {
    spreadsheetId: meta.spreadsheetId,
    title: meta.properties?.title || 'Spreadsheet Tanpa Judul',
    sheetNames,
    hasPropertiesTab: sheetNames.includes(PROPERTIES_TAB),
    hasInquiriesTab: sheetNames.includes(INQUIRIES_TAB),
    sheetIds,
  };
}

export async function createNusaGrahaSpreadsheet(
  title = 'NusaGraha Database Properti'
): Promise<SpreadsheetConnectionInfo> {
  const created = await sheetsFetch<SheetMetadataResponse>(SHEETS_API_BASE, {
    method: 'POST',
    body: JSON.stringify({
      properties: { title },
      sheets: [
        { properties: { title: PROPERTIES_TAB } },
        { properties: { title: INQUIRIES_TAB } },
      ],
    }),
  });

  const sid = created.spreadsheetId;

  // Write headers to both tabs
  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(sid)}/values:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        valueInputOption: 'USER_ENTERED',
        data: [
          {
            range: `${PROPERTIES_TAB}!A1:V1`,
            values: [PROPERTIES_HEADERS],
          },
          {
            range: `${INQUIRIES_TAB}!A1:L1`,
            values: [INQUIRIES_HEADERS],
          },
        ],
      }),
    }
  );

  setStoredSpreadsheetId(sid);

  return {
    spreadsheetId: sid,
    title: created.properties.title,
    sheetNames: [PROPERTIES_TAB, INQUIRIES_TAB],
    hasPropertiesTab: true,
    hasInquiriesTab: true,
  };
}

export async function initializeTabsOnSpreadsheet(
  spreadsheetId: string
): Promise<SpreadsheetConnectionInfo> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  const requests: Array<Record<string, unknown>> = [];

  if (!meta.hasPropertiesTab) {
    requests.push({ addSheet: { properties: { title: PROPERTIES_TAB } } });
  }
  if (!meta.hasInquiriesTab) {
    requests.push({ addSheet: { properties: { title: INQUIRIES_TAB } } });
  }

  if (requests.length > 0) {
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({ requests }),
      }
    );
  }

  const headerWrites: Array<{ range: string; values: string[][] }> = [];
  if (!meta.hasPropertiesTab) {
    headerWrites.push({
      range: `${PROPERTIES_TAB}!A1:V1`,
      values: [PROPERTIES_HEADERS],
    });
  }
  if (!meta.hasInquiriesTab) {
    headerWrites.push({
      range: `${INQUIRIES_TAB}!A1:L1`,
      values: [INQUIRIES_HEADERS],
    });
  }

  if (headerWrites.length > 0) {
    await sheetsFetch(
      `${SHEETS_API_BASE}/${encodeURIComponent(meta.spreadsheetId)}/values:batchUpdate`,
      {
        method: 'POST',
        body: JSON.stringify({
          valueInputOption: 'USER_ENTERED',
          data: headerWrites,
        }),
      }
    );
  }

  return fetchSpreadsheetMetadata(meta.spreadsheetId);
}

function generateDocId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${random}`;
}

export function sanitizePropertyPayload(input: PropertyInput) {
  const title = input.title.trim().slice(0, PROPERTY_LIMITS.titleMax);
  const city = input.city.trim().slice(0, PROPERTY_LIMITS.cityMax);
  const district = input.district.trim().slice(0, PROPERTY_LIMITS.districtMax);
  const addressLabel = input.addressLabel
    .trim()
    .slice(0, PROPERTY_LIMITS.addressMax);
  const description = input.description
    .trim()
    .slice(0, PROPERTY_LIMITS.descriptionMax);
  const imageUrl = input.imageUrl.trim().slice(0, PROPERTY_LIMITS.imageUrlMax);
  const amenities = input.amenities
    .map((item) => item.trim().slice(0, PROPERTY_LIMITS.amenityItemMax))
    .filter((item) => item.length > 0)
    .slice(0, PROPERTY_LIMITS.amenitiesMaxCount);

  if (title.length < PROPERTY_LIMITS.titleMin) {
    throw new Error(`Judul properti minimal ${PROPERTY_LIMITS.titleMin} karakter.`);
  }
  if (city.length < PROPERTY_LIMITS.cityMin) {
    throw new Error(`Nama kota minimal ${PROPERTY_LIMITS.cityMin} karakter.`);
  }
  if (district.length < PROPERTY_LIMITS.districtMin) {
    throw new Error(
      `Nama area/kecamatan minimal ${PROPERTY_LIMITS.districtMin} karakter.`
    );
  }
  if (addressLabel.length < PROPERTY_LIMITS.addressMin) {
    throw new Error(
      `Alamat ringkas minimal ${PROPERTY_LIMITS.addressMin} karakter.`
    );
  }
  if (description.length < PROPERTY_LIMITS.descriptionMin) {
    throw new Error(
      `Deskripsi properti minimal ${PROPERTY_LIMITS.descriptionMin} karakter.`
    );
  }
  if (!imageUrl) {
    throw new Error('URL atau pilihan foto properti wajib diisi.');
  }
  if (!Number.isFinite(input.price) || input.price <= 0) {
    throw new Error('Harga properti harus lebih dari 0.');
  }
  if (!Number.isFinite(input.buildingArea) || input.buildingArea < 1) {
    throw new Error('Luas bangunan minimal 1 m².');
  }

  return {
    title,
    transactionType: input.transactionType,
    category: input.category,
    price: Math.round(input.price),
    priceUnit: input.priceUnit,
    city,
    district,
    addressLabel,
    bedrooms: Math.max(0, Math.min(100, Math.round(input.bedrooms))),
    bathrooms: Math.max(0, Math.min(100, Math.round(input.bathrooms))),
    landArea: Math.max(0, Math.min(1000000, Math.round(input.landArea))),
    buildingArea: Math.max(1, Math.min(1000000, Math.round(input.buildingArea))),
    certificate: input.certificate,
    description,
    imageUrl,
    amenities,
    status: input.status,
    published: Boolean(input.published),
    featured: Boolean(input.featured),
  };
}

function propertyToRow(
  id: string,
  data: ReturnType<typeof sanitizePropertyPayload>,
  createdAt: string,
  updatedAt: string
): Array<string | number | boolean> {
  return [
    id,
    data.title,
    data.transactionType,
    data.category,
    data.price,
    data.priceUnit,
    data.city,
    data.district,
    data.addressLabel,
    data.bedrooms,
    data.bathrooms,
    data.landArea,
    data.buildingArea,
    data.certificate,
    data.description,
    data.imageUrl,
    data.amenities.join(' | '),
    data.status,
    data.published ? 'TRUE' : 'FALSE',
    data.featured ? 'TRUE' : 'FALSE',
    createdAt,
    updatedAt,
  ];
}

function parseBool(val: string | undefined): boolean {
  if (!val) return false;
  const norm = val.trim().toUpperCase();
  return norm === 'TRUE' || norm === '1' || norm === 'YA' || norm === 'YES';
}

function rowToProperty(row: string[]): Property | null {
  const id = (row[0] || '').trim();
  const title = (row[1] || '').trim();
  if (!id || !title) return null;

  const transactionType: TransactionType =
    row[2] === 'Disewa' ? 'Disewa' : 'Dijual';
  const validCategories: PropertyCategory[] = [
    'Rumah',
    'Apartemen',
    'Vila',
    'Komersial',
  ];
  const category: PropertyCategory = validCategories.includes(
    row[3] as PropertyCategory
  )
    ? (row[3] as PropertyCategory)
    : 'Rumah';

  const price = Number(row[4]) || 0;
  const validUnits: PriceUnit[] = ['Total', 'Per Tahun', 'Per Bulan'];
  const priceUnit: PriceUnit = validUnits.includes(row[5] as PriceUnit)
    ? (row[5] as PriceUnit)
    : 'Total';

  const validCerts: CertificateType[] = ['SHM', 'HGB', 'Strata Title', 'PPJB'];
  const certificate: CertificateType = validCerts.includes(
    row[13] as CertificateType
  )
    ? (row[13] as CertificateType)
    : 'SHM';

  const validStatuses: PropertyStatus[] = ['Tersedia', 'Terjual', 'Disewa'];
  const status: PropertyStatus = validStatuses.includes(row[17] as PropertyStatus)
    ? (row[17] as PropertyStatus)
    : 'Tersedia';

  const amenities = (row[16] || '')
    .split('|')
    .map((s) => s.trim())
    .filter(Boolean);

  return {
    id,
    title,
    transactionType,
    category,
    price,
    priceUnit,
    city: (row[6] || '').trim(),
    district: (row[7] || '').trim(),
    addressLabel: (row[8] || '').trim(),
    bedrooms: Number(row[9]) || 0,
    bathrooms: Number(row[10]) || 0,
    landArea: Number(row[11]) || 0,
    buildingArea: Number(row[12]) || 1,
    certificate,
    description: (row[14] || '').trim(),
    imageUrl: (row[15] || '').trim(),
    amenities,
    status,
    published: parseBool(row[18]),
    featured: parseBool(row[19]),
    createdAt: row[20] || '',
    updatedAt: row[21] || '',
  };
}

function rowToInquiry(row: string[]): Inquiry | null {
  const id = (row[0] || '').trim();
  const senderName = (row[3] || '').trim();
  if (!id || !senderName) return null;

  const validStatuses: InquiryStatus[] = [
    'Baru',
    'Diproses',
    'Terjadwal',
    'Selesai',
  ];
  const status: InquiryStatus = validStatuses.includes(row[8] as InquiryStatus)
    ? (row[8] as InquiryStatus)
    : 'Baru';

  return {
    id,
    propertyId: (row[1] || '').trim(),
    propertyTitle: (row[2] || '').trim(),
    senderName,
    senderEmail: (row[4] || '').trim(),
    senderPhone: (row[5] || '').trim(),
    visitDate: (row[6] || '').trim(),
    message: (row[7] || '').trim(),
    status,
    adminNotes: (row[9] || '').trim(),
    createdAt: row[10] || '',
    updatedAt: row[11] || '',
  };
}

interface ValuesResponse {
  values?: string[][];
}

async function resolvePropertyTabName(spreadsheetId: string): Promise<string> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  if (meta.hasPropertiesTab) return PROPERTIES_TAB;
  if (meta.sheetNames.length > 0) return meta.sheetNames[0];
  throw new Error('Spreadsheet tidak memiliki tab lembaran.');
}

async function resolveInquiriesTabName(spreadsheetId: string): Promise<string> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  if (meta.hasInquiriesTab) return INQUIRIES_TAB;
  throw new Error(
    `Tab "${INQUIRIES_TAB}" belum ada di spreadsheet ini. Inisialisasi tab terlebih dahulu di Menu Admin.`
  );
}

async function findRowNumberById(
  spreadsheetId: string,
  tabName: string,
  targetId: string
): Promise<number> {
  const range = `${encodeURIComponent(tabName)}!A1:A2000`;
  const data = await sheetsFetch<ValuesResponse>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`
  );
  const rows = data.values || [];
  for (let i = 1; i < rows.length; i++) {
    if ((rows[i]?.[0] || '').trim() === targetId) {
      return i + 1; // 1-indexed sheet row
    }
  }
  throw new Error(`Baris dengan ID "${targetId}" tidak ditemukan di Google Sheets.`);
}

export async function fetchPropertiesFromSheet(
  spreadsheetId: string
): Promise<Property[]> {
  const tabName = await resolvePropertyTabName(spreadsheetId);
  const range = `${encodeURIComponent(tabName)}!A2:V2000`;
  const data = await sheetsFetch<ValuesResponse>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`
  );

  const items = (data.values || [])
    .map(rowToProperty)
    .filter((item): item is Property => item !== null);

  items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return items;
}

export async function createPropertyInSheet(
  spreadsheetId: string,
  input: PropertyInput
): Promise<string> {
  const tabName = await resolvePropertyTabName(spreadsheetId);
  const sanitized = sanitizePropertyPayload(input);
  const newId = generateDocId('prop');
  const now = new Date().toISOString();
  const row = propertyToRow(newId, sanitized, now, now);

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(tabName)}!A:V:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    }
  );
  return newId;
}

export async function updatePropertyInSheet(
  spreadsheetId: string,
  propertyId: string,
  input: PropertyInput,
  existingCreatedAt: string
): Promise<void> {
  const tabName = await resolvePropertyTabName(spreadsheetId);
  const sanitized = sanitizePropertyPayload(input);
  const rowNumber = await findRowNumberById(spreadsheetId, tabName, propertyId);
  const now = new Date().toISOString();
  const row = propertyToRow(
    propertyId,
    sanitized,
    existingCreatedAt || now,
    now
  );

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(tabName)}!A${rowNumber}:V${rowNumber}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function deletePropertyInSheet(
  spreadsheetId: string,
  propertyId: string
): Promise<void> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  const tabName = meta.hasPropertiesTab ? PROPERTIES_TAB : meta.sheetNames[0];
  const sheetId = meta.sheetIds[tabName];
  if (sheetId === undefined) {
    throw new Error(`Sheet "${tabName}" tidak ditemukan.`);
  }
  const rowNumber = await findRowNumberById(spreadsheetId, tabName, propertyId);

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      }),
    }
  );
}

export async function seedStarterPropertiesToSheet(
  spreadsheetId: string
): Promise<number> {
  const tabName = await resolvePropertyTabName(spreadsheetId);
  const existing = await fetchPropertiesFromSheet(spreadsheetId);
  const existingIds = new Set(existing.map((p) => p.id));

  const now = new Date().toISOString();
  const rowsToAdd = STARTER_PROPERTY_INPUTS.filter(
    (item) => !existingIds.has(item.id)
  ).map((item) =>
    propertyToRow(item.id, sanitizePropertyPayload(item.data), now, now)
  );

  if (rowsToAdd.length === 0) return 0;

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(tabName)}!A:V:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: rowsToAdd }),
    }
  );

  return rowsToAdd.length;
}

export async function fetchInquiriesFromSheet(
  spreadsheetId: string
): Promise<Inquiry[]> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  if (!meta.hasInquiriesTab) return [];

  const range = `${encodeURIComponent(INQUIRIES_TAB)}!A2:L2000`;
  const data = await sheetsFetch<ValuesResponse>(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${range}`
  );

  const items = (data.values || [])
    .map(rowToInquiry)
    .filter((item): item is Inquiry => item !== null);

  items.sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return items;
}

export async function createInquiryInSheet(
  spreadsheetId: string,
  input: InquiryInput
): Promise<string> {
  const tabName = await resolveInquiriesTabName(spreadsheetId);

  const senderName = input.senderName
    .trim()
    .slice(0, INQUIRY_LIMITS.senderNameMax);
  const senderEmail = input.senderEmail
    .trim()
    .slice(0, INQUIRY_LIMITS.senderEmailMax);
  const senderPhone = input.senderPhone
    .trim()
    .slice(0, INQUIRY_LIMITS.senderPhoneMax);
  const visitDate = input.visitDate.trim().slice(0, INQUIRY_LIMITS.visitDateMax);
  const message = input.message.trim().slice(0, INQUIRY_LIMITS.messageMax);
  const propertyTitle = input.propertyTitle
    .trim()
    .slice(0, PROPERTY_LIMITS.titleMax);

  if (senderName.length < INQUIRY_LIMITS.senderNameMin) {
    throw new Error(
      `Nama lengkap minimal ${INQUIRY_LIMITS.senderNameMin} karakter.`
    );
  }
  if (!INQUIRY_LIMITS.emailPattern.test(senderEmail)) {
    throw new Error('Format email tidak valid.');
  }
  if (senderPhone.length < INQUIRY_LIMITS.senderPhoneMin) {
    throw new Error(
      `Nomor telepon / WhatsApp minimal ${INQUIRY_LIMITS.senderPhoneMin} digit.`
    );
  }
  if (message.length < INQUIRY_LIMITS.messageMin) {
    throw new Error(`Pesan minimal ${INQUIRY_LIMITS.messageMin} karakter.`);
  }

  const inquiryId = generateDocId('inq');
  const now = new Date().toISOString();
  const row = [
    inquiryId,
    input.propertyId,
    propertyTitle,
    senderName,
    senderEmail,
    senderPhone,
    visitDate,
    message,
    'Baru',
    '',
    now,
    now,
  ];

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(tabName)}!A:L:append?valueInputOption=USER_ENTERED&insertDataOption=INSERT_ROWS`,
    {
      method: 'POST',
      body: JSON.stringify({ values: [row] }),
    }
  );
  return inquiryId;
}

export async function updateInquiryInSheet(
  spreadsheetId: string,
  inquiry: Inquiry,
  updates: { status: InquiryStatus; adminNotes: string; visitDate: string }
): Promise<void> {
  const tabName = await resolveInquiriesTabName(spreadsheetId);
  const rowNumber = await findRowNumberById(spreadsheetId, tabName, inquiry.id);
  const now = new Date().toISOString();

  const row = [
    inquiry.id,
    inquiry.propertyId,
    inquiry.propertyTitle,
    inquiry.senderName,
    inquiry.senderEmail,
    inquiry.senderPhone,
    updates.visitDate.trim().slice(0, INQUIRY_LIMITS.visitDateMax),
    inquiry.message,
    updates.status,
    updates.adminNotes.trim().slice(0, INQUIRY_LIMITS.adminNotesMax),
    inquiry.createdAt || now,
    now,
  ];

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(tabName)}!A${rowNumber}:L${rowNumber}?valueInputOption=USER_ENTERED`,
    {
      method: 'PUT',
      body: JSON.stringify({ values: [row] }),
    }
  );
}

export async function deleteInquiryInSheet(
  spreadsheetId: string,
  inquiryId: string
): Promise<void> {
  const meta = await fetchSpreadsheetMetadata(spreadsheetId);
  const sheetId = meta.sheetIds[INQUIRIES_TAB];
  if (sheetId === undefined) {
    throw new Error(`Tab "${INQUIRIES_TAB}" tidak ditemukan.`);
  }
  const rowNumber = await findRowNumberById(
    spreadsheetId,
    INQUIRIES_TAB,
    inquiryId
  );

  await sheetsFetch(
    `${SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
    {
      method: 'POST',
      body: JSON.stringify({
        requests: [
          {
            deleteDimension: {
              range: {
                sheetId,
                dimension: 'ROWS',
                startIndex: rowNumber - 1,
                endIndex: rowNumber,
              },
            },
          },
        ],
      }),
    }
  );
}
