export type StorageProvider = 'r2' | 'b2' | 'youtube';
export type PropertyStatus = string;
export type PropertyPurpose = 'sale' | 'rent';
export type InquiryStatus = 'new' | 'contacted' | 'visit_scheduled' | 'closed';
export type UserRole = 'owner' | 'dev';

export interface HeroSlide {
  id: string;
  eyebrow: string;
  headline: string;
  subline: string;
  imageUrl: string;
  videoUrl?: string;
  ctaLabel: string;
}

export interface StatItem {
  id: string;
  value: string;
  label: string;
}

export interface CategoryTag {
  id: string;
  slug: string;
  label: string;
  tone: 'green' | 'amber' | 'red' | 'neutral';
}

export interface SiteContent {
  brandName: string;
  brandTagline: string;
  brandMonogram: string;
  primaryWhatsapp: string;
  primaryPhone: string;
  primaryEmail: string;
  officeCity: string;
  announcementText: string;
  navLabels: {
    featured: string;
    listings: string;
    branches: string;
    contact: string;
  };
  heroMode: 'slideshow' | 'video';
  heroSingleVideoUrl: string;
  heroHeadline: string;
  heroSlides: HeroSlide[];
  heroSecondaryCta: string;
  stats: StatItem[];
  categories: CategoryTag[];
  showcaseEyebrow: string;
  showcaseTitle: string;
  showcaseDescription: string;
  catalogEyebrow: string;
  catalogTitle: string;
  catalogDescription: string;
  branchesEyebrow: string;
  branchesTitle: string;
  branchesDescription: string;
  ctaBandEyebrow: string;
  ctaBandTitle: string;
  ctaBandDescription: string;
  ctaBandButton: string;
  footerBlurb: string;
  footerCopyright: string;
  storageConfig: {
    r2PublicBaseUrl: string;
    b2PublicBaseUrl: string;
    cloudinaryCloudName: string;
    r2LimitGb: number;
    b2LimitGb: number;
  };
}

export interface Branch {
  id: string;
  name: string;
  area: string;
  address: string;
  phone: string;
  whatsapp: string;
  hours: string;
  managerName: string;
  isActive: boolean;
  sortOrder: number;
}

export interface RoomVideo {
  id: string;
  propertyId: string;
  floorLabel?: string;
  roomName: string;
  subtitle: string;
  description: string;
  provider: StorageProvider;
  videoUrl: string;
  posterUrl: string;
  sizeMb: number;
  durationSec: number;
  sortOrder: number;
}

export interface Property {
  id: string;
  slug: string;
  title: string;
  branchId: string;
  purpose: PropertyPurpose;
  propertyType: string;
  status: PropertyStatus;
  featured: boolean;
  pricePkr: string;
  sizeLabel: string;
  bedrooms: number;
  bathrooms: number;
  garages: number;
  stories?: string;
  coveredAreaSqFt?: string;
  dimensions?: string;
  facing?: string;
  roadWidth?: string;
  isCorner?: boolean;
  furnishing?: string;
  possession?: string;
  locationLabel: string;
  lat?: number;
  lng?: number;
  summary: string;
  coverImage: string;
  gallery: string[];
  highlights: string[];
  youtubeTourUrl: string;
  sortOrder: number;
  rooms: RoomVideo[];
}

export interface Inquiry {
  id: string;
  propertyId: string;
  propertyTitle: string;
  branchId: string;
  fullName: string;
  phone: string;
  inquiryType: string;
  preferredDate: string;
  message: string;
  status: InquiryStatus;
  createdAt: number;
}

export interface StorageSummary {
  r2UsedMb: number;
  b2UsedMb: number;
  youtubeCount: number;
  r2LimitMb: number;
  b2LimitMb: number;
  totalUsedMb: number;
  totalLimitMb: number;
  nextUploadProvider: StorageProvider;
  statusMessage: string;
}

export interface AppBootstrapData {
  mode: 'live' | 'local';
  siteContent: SiteContent;
  branches: Branch[];
  properties: Property[];
  storage: StorageSummary;
}
