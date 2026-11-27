import { authFetch } from '@/lib/api';

export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

// ─── Types ────────────────────────────────────────────────────────────────────

export type Profile = {
  id: string;
  email: string;
  fullName: string | null;
  avatarUrl: string | null;
  role: string;
  createdAt: string;
  phone: string | null;
  country: string | null;
  province: string | null;
  bio: string | null;
  travelStyle: string | null;
  preferredBudget: string | null;
  preferredTransport: string | null;
  interests: string[];
  preferredRegions: string[];
  preferredTripDuration: number | null;
};

export type Option = { value: string; label: string; icon: string; description?: string };

// ─── Option catalogues (values match backend enums) ───────────────────────────

export const TRAVEL_STYLES: Option[] = [
  { value: 'ADVENTURE', label: 'Khám phá, mạo hiểm', icon: '🧗', description: 'Trekking, trải nghiệm mới' },
  { value: 'RELAXATION', label: 'Nghỉ dưỡng, thư giãn', icon: '🏖️', description: 'Nhịp chậm, nhiều thời gian nghỉ' },
  { value: 'CULTURAL', label: 'Văn hóa, lịch sử', icon: '🏛️', description: 'Di tích, bảo tàng, làng nghề' },
  { value: 'FOOD', label: 'Ẩm thực', icon: '🍜', description: 'Đặc sản và quán ăn địa phương' },
  { value: 'NATURE', label: 'Thiên nhiên', icon: '🌿', description: 'Rừng, núi, biển, hồ' },
  { value: 'FAMILY', label: 'Du lịch gia đình', icon: '👨‍👩‍👧', description: 'Phù hợp trẻ em và người lớn tuổi' },
];

export const BUDGET_RANGES: Option[] = [
  { value: 'LOW', label: 'Tiết kiệm', icon: '💰' },
  { value: 'MEDIUM', label: 'Trung bình', icon: '💵' },
  { value: 'HIGH', label: 'Cao cấp', icon: '💎' },
  { value: 'FLEXIBLE', label: 'Linh hoạt', icon: '🔄' },
];

export const TRANSPORTS: Option[] = [
  { value: 'MOTORBIKE', label: 'Xe máy', icon: '🛵' },
  { value: 'CAR', label: 'Ô tô', icon: '🚗' },
  { value: 'BUS', label: 'Xe khách', icon: '🚌' },
  { value: 'TRAIN', label: 'Tàu hỏa', icon: '🚆' },
  { value: 'AIRPLANE', label: 'Máy bay', icon: '✈️' },
];

export const INTERESTS: Option[] = [
  { value: 'BEACH', label: 'Biển và đảo', icon: '🏝️', description: 'Tắm biển, đảo, hải sản' },
  { value: 'MOUNTAIN', label: 'Núi và thiên nhiên', icon: '⛰️', description: 'Đồi núi, thác, rừng' },
  { value: 'FOOD', label: 'Ẩm thực', icon: '🍲', description: 'Món ngon địa phương' },
  { value: 'CULTURE', label: 'Văn hóa và lịch sử', icon: '🏯', description: 'Di tích, lễ hội' },
  { value: 'RESORT', label: 'Nghỉ dưỡng', icon: '🛎️', description: 'Resort, spa' },
  { value: 'ENTERTAINMENT', label: 'Vui chơi giải trí', icon: '🎡', description: 'Công viên, show diễn' },
  { value: 'PHOTOGRAPHY', label: 'Check-in và chụp ảnh', icon: '📸', description: 'Điểm sống ảo đẹp' },
  { value: 'ADVENTURE', label: 'Hoạt động khám phá', icon: '🧭', description: 'Thể thao, trải nghiệm' },
];

export const REGIONS: Option[] = [
  { value: 'NORTH', label: 'Miền Bắc', icon: '🏔️' },
  { value: 'CENTRAL', label: 'Miền Trung', icon: '🌊' },
  { value: 'SOUTH', label: 'Miền Nam', icon: '🌴' },
];

/** Stored as an Int (days); the UI offers four buckets represented by these values. */
export const DURATIONS: Option[] = [
  { value: '2', label: '1–2 ngày', icon: '⏱️' },
  { value: '4', label: '3–4 ngày', icon: '🗓️' },
  { value: '7', label: '5–7 ngày', icon: '📅' },
  { value: '14', label: 'Trên 7 ngày', icon: '🧳' },
];

/** Map any stored day count onto one of the UI buckets so the saved value is always highlighted. */
export function durationToBucket(days: number | null | undefined): string | null {
  if (!days || days < 1) return null;
  if (days <= 2) return '2';
  if (days <= 4) return '4';
  if (days <= 7) return '7';
  return '14';
}

// ─── Avatar helpers ───────────────────────────────────────────────────────────

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024;
export const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp'];

/** Uploaded avatars are stored as relative paths; resolve them against the API origin. */
export function resolveAvatarUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return url.startsWith('/uploads/') ? `${API_BASE_URL}${url}` : url;
}

export function validateAvatarFile(file: File): string | null {
  if (!AVATAR_TYPES.includes(file.type)) return 'Ảnh phải ở định dạng PNG, JPG hoặc WEBP';
  if (file.size > AVATAR_MAX_BYTES) return 'Ảnh không được vượt quá 2MB';
  return null;
}

// ─── API ──────────────────────────────────────────────────────────────────────

export const profileApi = {
  get: () => authFetch<Profile>('/api/v1/profile/me'),

  update: (input: {
    full_name: string;
    phone: string;
    country: string;
    province: string;
    bio: string;
  }) => authFetch<Profile>('/api/v1/profile/me', { method: 'PATCH', body: JSON.stringify(input) }),

  uploadAvatar: (file: File) =>
    authFetch<Profile>('/api/v1/profile/me/avatar', {
      method: 'POST',
      headers: { 'Content-Type': file.type },
      body: file,
    }),

  updatePreferences: (input: {
    travel_style: string | null;
    preferred_budget: string | null;
    preferred_transport: string | null;
    interests: string[];
    preferred_regions: string[];
    preferred_trip_duration: number | null;
  }) => authFetch<Profile>('/api/v1/profile/me/preferences', { method: 'PATCH', body: JSON.stringify(input) }),
};

/** Keep the cached user (used by Navbar/useAuth) in sync after profile changes. */
export function syncStoredUser(profile: Profile) {
  if (typeof window === 'undefined') return;
  try {
    const raw = localStorage.getItem('user');
    const current = raw ? JSON.parse(raw) : {};
    localStorage.setItem(
      'user',
      JSON.stringify({ ...current, fullName: profile.fullName, avatarUrl: profile.avatarUrl }),
    );
    window.dispatchEvent(new Event('auth:user-updated'));
  } catch {
    /* ignore corrupted cache */
  }
}
