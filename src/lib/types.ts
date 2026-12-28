export type ListingType = 'rent' | 'sale';
export type Category = 'house' | 'apartment' | 'land' | 'hotel' | 'room';
export type Amenity =
  | 'biyo'
  | 'koronto'
  | 'internet'
  | 'baarkin'
  | 'darbi'
  | 'qalabaysan'
  | 'qalab_jikada'
  | 'hawo';
export type ModerationStatus = 'pending' | 'approved' | 'rejected';
export type AvailabilityStatus = 'available' | 'rented' | 'sold';
export type AppointmentStatus = 'pending' | 'approved' | 'rejected' | 'completed';
export type ReportStatus = 'open' | 'resolved' | 'dismissed';
export type UserRole = 'user' | 'agent' | 'admin';

export interface ListingPhoto {
  id: string;
  url: string;
}

export interface AgentInfo {
  id: string | null;
  name: string;
  whatsapp: string | null;
  avatarUrl: string | null;
  verified: boolean;
  rating: number | null;
}

export interface Listing {
  id: string;
  title: string;
  description: string;
  listingType: ListingType;
  category: Category;
  price: number;
  neighborhood: string;
  cityName: string;
  latitude: number;
  longitude: number;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  parkingInfo: string;
  amenities: Amenity[];
  photos: ListingPhoto[];
  isVerifiedListing: boolean;
  moderationStatus: ModerationStatus;
  availabilityStatus: AvailabilityStatus;
  reviewNote: string | null;
  agent: AgentInfo | null;
  createdAt: string;
  publishedAt: string | null;
}

export interface ListingInput {
  title: string;
  description: string;
  listingType: ListingType;
  category: Category;
  price: number;
  neighborhood: string;
  latitude: number;
  longitude: number;
  bedrooms: number;
  bathrooms: number;
  sizeM2: number;
  parkingInfo: string;
  amenities: Amenity[];
}

export interface Profile {
  id: string;
  email: string;
  fullName: string;
  phone: string | null;
  whatsapp: string | null;
  avatarUrl: string | null;
  role: UserRole;
  agentRequested: boolean;
  isVerified: boolean;
  isSuspended: boolean;
  rating: number | null;
  createdAt?: string;
}

export interface Appointment {
  id: string;
  listingId: string;
  listingTitle: string | null;
  listingNeighborhood: string | null;
  customerId: string | null;
  fullName: string;
  phone: string;
  requestedDate: string; // YYYY-MM-DD
  requestedTime: string; // HH:MM
  message: string | null;
  status: AppointmentStatus;
  adminNote: string | null;
  createdAt: string;
}

export interface AppointmentInput {
  listingId: string;
  fullName: string;
  phone: string;
  requestedDate: string;
  requestedTime: string;
  message?: string;
}

export interface Report {
  id: string;
  listingId: string;
  listingTitle: string | null;
  reason: string;
  details: string | null;
  status: ReportStatus;
  createdAt: string;
}
