import type { Property, PropertyInput } from '../types/property';

export interface ImagePreset {
  label: string;
  url: string;
}

export const ARCHITECTURAL_IMAGE_PRESETS: ImagePreset[] = [
  {
    label: 'Vila Tropis Modern (Kemang)',
    url: '/src/assets/images/hero_modern_villa_1796397344107.jpg',
  },
  {
    label: 'Rumah Minimalis (Menteng)',
    url: '/src/assets/images/prop_menteng_house_1796397343997.jpg',
  },
  {
    label: 'Penthouse Kota (Senopati)',
    url: '/src/assets/images/prop_senopati_penthouse_1796397344225.jpg',
  },
  {
    label: 'Vila Tebing Laut (Uluwatu)',
    url: '/src/assets/images/prop_bali_cliff_villa_1796397344807.jpg',
  },
  {
    label: 'Hunian Pegunungan (Dago)',
    url: '/src/assets/images/prop_bandung_hillside_1796397344460.jpg',
  },
  {
    label: 'Gedung Komersial (SCBD)',
    url: '/src/assets/images/prop_scbd_commercial_1796397346120.jpg',
  },
];

export const HERO_IMAGE_URL = '/src/assets/images/hero_modern_villa_1796397344107.jpg';

export const STARTER_PROPERTY_INPUTS: Array<{ id: string; data: PropertyInput }> = [
  {
    id: 'prop-kemang-tropis',
    data: {
      title: 'Paviliun Tropis Kemang Timur',
      transactionType: 'Dijual',
      category: 'Rumah',
      price: 24500000000,
      priceUnit: 'Total',
      city: 'Jakarta Selatan',
      district: 'Kemang Timur',
      addressLabel: 'Kawasan Hunian Kemang Timur, Jakarta Selatan',
      bedrooms: 5,
      bathrooms: 5,
      landArea: 620,
      buildingArea: 540,
      certificate: 'SHM',
      description:
        'Hunian tropis kontemporer dengan kisi kayu jati, fasad batu kapur alami, serta kolam renang courtyard sepanjang 14 meter yang terhubung langsung ke ruang tamu berplafon tinggi.',
      imageUrl: '/src/assets/images/hero_modern_villa_1796397344107.jpg',
      amenities: [
        'Kolam Renang Pribadi',
        'Taman Courtyard',
        'Dapur Kotor & Bersih',
        'Garasi 4 Mobil',
        'Sistem Keamanan 24 Jam',
      ],
      status: 'Tersedia',
      published: true,
      featured: true,
    },
  },
  {
    id: 'prop-menteng-residence',
    data: {
      title: 'Kediaman Taman Menteng Minimalis',
      transactionType: 'Dijual',
      category: 'Rumah',
      price: 38000000000,
      priceUnit: 'Total',
      city: 'Jakarta Pusat',
      district: 'Menteng',
      addressLabel: 'Koridor Hijau Menteng, Jakarta Pusat',
      bedrooms: 4,
      bathrooms: 4,
      landArea: 480,
      buildingArea: 420,
      certificate: 'SHM',
      description:
        'Arsitektur dua lantai berbingkai baja hitam dengan pencahayaan alami maksimal, taman tropis asri, serta akses tenang di jantung kawasan cagar budaya Menteng.',
      imageUrl: '/src/assets/images/prop_menteng_house_1796397343997.jpg',
      amenities: [
        'Kolam Refleksi',
        'Ruang Kerja Privat',
        'Kamar Asisten',
        'Solar Water Heater',
      ],
      status: 'Tersedia',
      published: true,
      featured: true,
    },
  },
  {
    id: 'prop-senopati-penthouse',
    data: {
      title: 'Penthouse Sudut Langit Senopati',
      transactionType: 'Disewa',
      category: 'Apartemen',
      price: 65000000,
      priceUnit: 'Per Bulan',
      city: 'Jakarta Selatan',
      district: 'Senopati',
      addressLabel: 'Distrik Senopati & SCBD, Jakarta Selatan',
      bedrooms: 3,
      bathrooms: 3,
      landArea: 0,
      buildingArea: 265,
      certificate: 'Strata Title',
      description:
        'Unit penthouse sudut lantai atas dengan jendela kaca panoramik menghadap cakrawala Sudirman, interior batu travertine, lift privat, dan perabotan kurasi desainer.',
      imageUrl: '/src/assets/images/prop_senopati_penthouse_1796397344225.jpg',
      amenities: [
        'Private Lift',
        'Fully Furnished',
        'Sky Lounge',
        'Fitness Center',
        '2 Slot Parkir',
      ],
      status: 'Tersedia',
      published: true,
      featured: true,
    },
  },
  {
    id: 'prop-uluwatu-cliff',
    data: {
      title: 'Vila Tebing Samudra Uluwatu',
      transactionType: 'Dijual',
      category: 'Vila',
      price: 31200000000,
      priceUnit: 'Total',
      city: 'Badung',
      district: 'Uluwatu',
      addressLabel: 'Pecatu Cliffside, Bali Selatan',
      bedrooms: 4,
      bathrooms: 4,
      landArea: 850,
      buildingArea: 460,
      certificate: 'HGB',
      description:
        'Vila resor menghadap Samudra Hindia dengan kolam renang infinity bertepi batu alam, pergola kayu ulin, dan tata ruang terbuka yang memaksimalkan angin laut.',
      imageUrl: '/src/assets/images/prop_bali_cliff_villa_1796397344807.jpg',
      amenities: [
        'Infinity Pool',
        'Pemandangan Laut',
        'Dek Kayu Ulin',
        'Fully Furnished',
        'Genset Cadangan',
      ],
      status: 'Tersedia',
      published: true,
      featured: false,
    },
  },
  {
    id: 'prop-dago-pinus',
    data: {
      title: 'Rumah Lereng Pinus Dago Pakar',
      transactionType: 'Dijual',
      category: 'Rumah',
      price: 7800000000,
      priceUnit: 'Total',
      city: 'Bandung',
      district: 'Dago Pakar',
      addressLabel: 'Perbukitan Dago Atas, Bandung Utara',
      bedrooms: 3,
      bathrooms: 3,
      landArea: 410,
      buildingArea: 285,
      certificate: 'SHM',
      description:
        'Hunian pegunungan berstruktur kayu cedar dan kaca dua lantai dengan balkon kantilever menghadap lembah berkabut serta perapian ruang keluarga yang hangat.',
      imageUrl: '/src/assets/images/prop_bandung_hillside_1796397344460.jpg',
      amenities: [
        'Balkon Kantilever',
        'Perapian Ruang Tamu',
        'Pemanas Air Sentral',
        'Pemandangan Lembah',
      ],
      status: 'Tersedia',
      published: true,
      featured: false,
    },
  },
  {
    id: 'prop-scbd-atelier',
    data: {
      title: 'Gedung Butik Komersial Atelier SCBD',
      transactionType: 'Disewa',
      category: 'Komersial',
      price: 1850000000,
      priceUnit: 'Per Tahun',
      city: 'Jakarta Selatan',
      district: 'Kebayoran Baru',
      addressLabel: 'Koridor Bisnis Kebayoran Baru, Jakarta Selatan',
      bedrooms: 0,
      bathrooms: 6,
      landArea: 360,
      buildingArea: 920,
      certificate: 'HGB',
      description:
        'Bangunan komersial 4 lantai berfasad beton ekspos dan tirai kaca penuh, cocok untuk kantor pusat kreatif, galeri arsitektur, atau flagship showroom di pusat bisnis.',
      imageUrl: '/src/assets/images/prop_scbd_commercial_1796397346120.jpg',
      amenities: [
        'Lift Penumpang',
        'Teras Rooftop',
        'Lobby Resepsionis',
        'Parkir 8 Mobil',
        'Daya Listrik 66 kVA',
      ],
      status: 'Tersedia',
      published: true,
      featured: false,
    },
  },
];

const NOW_ISO = new Date().toISOString();

export const PREVIEW_PROPERTIES: Property[] = STARTER_PROPERTY_INPUTS.map((item) => ({
  id: item.id,
  ...item.data,
  createdAt: NOW_ISO,
  updatedAt: NOW_ISO,
  isPreviewOnly: true,
}));
