import {
  DEFAULT_BRANCHES,
  DEFAULT_INQUIRIES,
  DEFAULT_PROPERTIES,
  DEFAULT_SITE_CONTENT
} from '../data/defaultData';
import {
  AppBootstrapData,
  Branch,
  Inquiry,
  InquiryStatus,
  Property,
  SiteContent,
  UserRole
} from '../types';
import { computeStorageSummary } from './storageRouter';

const LS_CONTENT = 'fre_cms_content_v2';
const LS_BRANCHES = 'fre_branches_v1';
const LS_PROPERTIES = 'fre_properties_v1';
const LS_INQUIRIES = 'fre_inquiries_v1';
const LS_PASS_DEV = 'fre_pass_dev_v1';
const LS_PASS_OWNER = 'fre_pass_owner_v1';
const LS_SESSION = 'fre_local_session_v1';
const LS_ATTEMPTS = 'fre_local_attempts_v1';

// Default credentials (override in Cloudflare Pages env vars in production!)
export const DEFAULT_DEV_PASS = 'DevFsd@2026!';
export const DEFAULT_OWNER_PASS = 'OwnerFsd@2026!';

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: string, value: unknown): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

function normalizeSiteContent(raw?: Partial<SiteContent> | null): SiteContent {
  return {
    ...DEFAULT_SITE_CONTENT,
    ...(raw || {}),
    navLabels: {
      ...DEFAULT_SITE_CONTENT.navLabels,
      ...(raw?.navLabels || {})
    },
    storageConfig: {
      ...DEFAULT_SITE_CONTENT.storageConfig,
      ...(raw?.storageConfig || {})
    },
    heroMode: raw?.heroMode === 'video' ? 'video' : 'slideshow',
    heroSingleVideoUrl: raw?.heroSingleVideoUrl || '',
    heroHeadline: raw?.heroHeadline || DEFAULT_SITE_CONTENT.heroHeadline,
    heroSlides: Array.isArray(raw?.heroSlides) && raw!.heroSlides.length > 0 ? raw!.heroSlides : DEFAULT_SITE_CONTENT.heroSlides,
    stats: Array.isArray(raw?.stats) && raw!.stats.length > 0 ? raw!.stats : DEFAULT_SITE_CONTENT.stats,
    categories: Array.isArray(raw?.categories) && raw!.categories.length > 0 ? raw!.categories : DEFAULT_SITE_CONTENT.categories
  };
}

function getLocalBootstrap(): AppBootstrapData {
  const siteContent = normalizeSiteContent(readJson<Partial<SiteContent> | null>(LS_CONTENT, null));
  const branches = readJson<Branch[]>(LS_BRANCHES, DEFAULT_BRANCHES);
  const properties = readJson<Property[]>(LS_PROPERTIES, DEFAULT_PROPERTIES);
  return {
    mode: 'local',
    siteContent,
    branches,
    properties,
    storage: computeStorageSummary(properties)
  };
}

export async function fetchBootstrap(): Promise<AppBootstrapData> {
  try {
    const res = await fetch('/api/bootstrap', { credentials: 'include' });
    if (res.ok) {
      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data = await res.json();
        return {
          mode: 'live',
          siteContent: normalizeSiteContent(data.siteContent),
          branches: Array.isArray(data.branches) && data.branches.length > 0 ? data.branches : DEFAULT_BRANCHES,
          properties: Array.isArray(data.properties) && data.properties.length > 0 ? data.properties : DEFAULT_PROPERTIES,
          storage: data.storage || computeStorageSummary(data.properties || DEFAULT_PROPERTIES)
        };
      }
    }
  } catch {
    // Fall through to local preview mode
  }
  return getLocalBootstrap();
}

export interface UploadMediaResult {
  ok: boolean;
  url?: string;
  sizeMb?: number;
  error?: string;
}

/**
 * Real file upload helper:
 * - In live Cloudflare Pages mode, posts multipart/form-data to POST /api/upload (stored in R2 VIDEO_BUCKET).
 * - In local preview mode, creates a local data URL (for small images) or object URL (for videos) so preview works immediately.
 */
export async function uploadMediaFile(
  mode: 'live' | 'local',
  file: File,
  folder: 'images' | 'videos' | 'hero'
): Promise<UploadMediaResult> {
  const sizeMb = Number((file.size / (1024 * 1024)).toFixed(2));
  const isVideo = file.type.startsWith('video/');

  if (mode === 'live') {
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('folder', folder);

      const res = await fetch('/api/upload', {
        method: 'POST',
        credentials: 'include',
        body: formData
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        return { ok: false, error: data.error || 'Upload failed. Check R2 VIDEO_BUCKET binding in Cloudflare.' };
      }
      return { ok: true, url: data.url, sizeMb: data.sizeMb || sizeMb };
    } catch {
      return { ok: false, error: 'Network error while uploading file.' };
    }
  }

  // Local preview fallback (works offline/in dev without R2)
  if (!isVideo && file.size <= 3.5 * 1024 * 1024) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('Failed to read image.'));
      reader.readAsDataURL(file);
    });
    return { ok: true, url: dataUrl, sizeMb };
  }

  const objUrl = URL.createObjectURL(file);
  return { ok: true, url: objUrl, sizeMb };
}

export interface SubmitInquiryResult {
  ok: boolean;
  id?: string;
  error?: string;
  retryAfterSec?: number;
}

export async function submitInquiry(
  mode: 'live' | 'local',
  payload: {
    propertyId: string;
    propertyTitle: string;
    branchId: string;
    fullName: string;
    phone: string;
    inquiryType: string;
    preferredDate: string;
    message: string;
    website_url?: string;
    form_started_at?: number;
    idempotencyKey: string;
  }
): Promise<SubmitInquiryResult> {
  if (mode === 'live') {
    const res = await fetch('/api/inquiry', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      return { ok: false, error: data.error || 'Too many requests.', retryAfterSec: data.retry_after_sec || 60 };
    }
    if (!res.ok) {
      return { ok: false, error: data.error || 'Unable to submit inquiry.' };
    }
    return { ok: true, id: data.id };
  }

  // Local mode with honeypot & spam guard parity
  if (payload.website_url && payload.website_url.trim().length > 0) {
    return { ok: true, id: 'accepted' };
  }
  if (/(https?:\/\/|www\.|<script|javascript:)/i.test(`${payload.fullName} ${payload.message}`)) {
    return { ok: false, error: 'Links and scripts are blocked by spam protection.' };
  }

  const list = readJson<Inquiry[]>(LS_INQUIRIES, DEFAULT_INQUIRIES);
  const newItem: Inquiry = {
    id: `inq_${Date.now().toString(36)}`,
    propertyId: payload.propertyId,
    propertyTitle: payload.propertyTitle,
    branchId: payload.branchId,
    fullName: payload.fullName.trim(),
    phone: payload.phone.trim(),
    inquiryType: payload.inquiryType,
    preferredDate: payload.preferredDate,
    message: payload.message.trim(),
    status: 'new',
    createdAt: Date.now()
  };
  writeJson(LS_INQUIRIES, [newItem, ...list]);
  return { ok: true, id: newItem.id };
}

export async function checkSession(mode: 'live' | 'local'): Promise<{ authenticated: boolean; role: UserRole | null }> {
  if (mode === 'live') {
    try {
      const res = await fetch('/api/auth/session', { credentials: 'include' });
      if (res.ok) return await res.json();
    } catch {}
    return { authenticated: false, role: null };
  }
  const s = readJson<{ role: UserRole; exp: number } | null>(LS_SESSION, null);
  if (!s || s.exp < Date.now()) return { authenticated: false, role: null };
  return { authenticated: true, role: s.role };
}

export async function loginRole(
  mode: 'live' | 'local',
  role: UserRole,
  password: string
): Promise<{ ok: boolean; error?: string; retryAfterSec?: number }> {
  if (mode === 'live') {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role, password })
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 429) {
      return { ok: false, error: data.error || 'Too many failed attempts.', retryAfterSec: data.retry_after_sec || 900 };
    }
    if (!res.ok) return { ok: false, error: data.error || 'Incorrect password.' };
    return { ok: true };
  }

  // Local mode rate limit parity (5 attempts / 15 min)
  const attempts = readJson<Record<string, { cnt: number; winStart: number }>>(LS_ATTEMPTS, {});
  const now = Date.now();
  const entry = attempts[role];
  if (entry && now - entry.winStart < 900_000 && entry.cnt >= 5) {
    const retryAfterSec = Math.ceil((900_000 - (now - entry.winStart)) / 1000);
    return { ok: false, error: 'Too many failed attempts. Login temporarily locked.', retryAfterSec };
  }

  const stored = localStorage.getItem(role === 'dev' ? LS_PASS_DEV : LS_PASS_OWNER) || (role === 'dev' ? DEFAULT_DEV_PASS : DEFAULT_OWNER_PASS);
  if (password !== stored) {
    attempts[role] = entry && now - entry.winStart < 900_000 ? { cnt: entry.cnt + 1, winStart: entry.winStart } : { cnt: 1, winStart: now };
    writeJson(LS_ATTEMPTS, attempts);
    return { ok: false, error: 'Incorrect password.' };
  }

  delete attempts[role];
  writeJson(LS_ATTEMPTS, attempts);
  writeJson(LS_SESSION, { role, exp: now + 1000 * 60 * 60 * 12 });
  return { ok: true };
}

export async function logoutSession(mode: 'live' | 'local'): Promise<void> {
  if (mode === 'live') {
    await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' });
    return;
  }
  localStorage.removeItem(LS_SESSION);
}

export async function changeRolePassword(
  mode: 'live' | 'local',
  targetRole: UserRole,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  if (newPassword.length < 8) return { ok: false, error: 'Password must be at least 8 characters.' };
  if (mode === 'live') {
    const res = await fetch('/api/auth/password', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ targetRole, newPassword })
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return { ok: false, error: data.error || 'Could not update password.' };
    return { ok: true };
  }
  localStorage.setItem(targetRole === 'dev' ? LS_PASS_DEV : LS_PASS_OWNER, newPassword);
  return { ok: true };
}

export async function fetchInquiries(mode: 'live' | 'local'): Promise<Inquiry[]> {
  if (mode === 'live') {
    const res = await fetch('/api/control/inquiries', { credentials: 'include' });
    if (!res.ok) return [];
    const data = await res.json();
    return data.inquiries || [];
  }
  return readJson<Inquiry[]>(LS_INQUIRIES, DEFAULT_INQUIRIES);
}

export async function updateInquiryStatus(mode: 'live' | 'local', id: string, status: InquiryStatus): Promise<void> {
  if (mode === 'live') {
    await fetch('/api/control/inquiries', {
      method: 'PATCH',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status })
    });
    return;
  }
  const list = readJson<Inquiry[]>(LS_INQUIRIES, DEFAULT_INQUIRIES);
  writeJson(LS_INQUIRIES, list.map((item) => (item.id === id ? { ...item, status } : item)));
}

export async function deleteInquiry(mode: 'live' | 'local', id: string): Promise<void> {
  if (mode === 'live') {
    await fetch(`/api/control/inquiries?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' });
    return;
  }
  const list = readJson<Inquiry[]>(LS_INQUIRIES, DEFAULT_INQUIRIES);
  writeJson(LS_INQUIRIES, list.filter((item) => item.id !== id));
}

export async function saveSiteContent(mode: 'live' | 'local', siteContent: SiteContent): Promise<{ ok: boolean; error?: string }> {
  if (mode === 'live') {
    const res = await fetch('/api/dev/content', {
      method: 'PUT',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ siteContent })
    });
    if (!res.ok) return { ok: false, error: 'Failed to save content to D1.' };
    return { ok: true };
  }
  writeJson(LS_CONTENT, siteContent);
  return { ok: true };
}

export async function saveProperty(mode: 'live' | 'local', property: Property): Promise<{ ok: boolean; error?: string }> {
  if (mode === 'live') {
    const res = await fetch('/api/dev/properties', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(property)
    });
    if (!res.ok) return { ok: false, error: 'Failed to save property.' };
    return { ok: true };
  }
  const list = readJson<Property[]>(LS_PROPERTIES, DEFAULT_PROPERTIES);
  const exists = list.some((p) => p.id === property.id);
  writeJson(LS_PROPERTIES, exists ? list.map((p) => (p.id === property.id ? property : p)) : [property, ...list]);
  return { ok: true };
}

export async function deleteProperty(mode: 'live' | 'local', id: string): Promise<void> {
  if (mode === 'live') {
    await fetch(`/api/dev/properties?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' });
    return;
  }
  const list = readJson<Property[]>(LS_PROPERTIES, DEFAULT_PROPERTIES);
  writeJson(LS_PROPERTIES, list.filter((p) => p.id !== id));
}

export async function saveBranch(mode: 'live' | 'local', branch: Branch): Promise<{ ok: boolean; error?: string }> {
  if (mode === 'live') {
    const res = await fetch('/api/dev/branches', {
      method: 'POST',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(branch)
    });
    if (!res.ok) return { ok: false, error: 'Failed to save branch.' };
    return { ok: true };
  }
  const list = readJson<Branch[]>(LS_BRANCHES, DEFAULT_BRANCHES);
  const exists = list.some((b) => b.id === branch.id);
  writeJson(LS_BRANCHES, exists ? list.map((b) => (b.id === branch.id ? branch : b)) : [...list, branch]);
  return { ok: true };
}

export async function deleteBranch(mode: 'live' | 'local', id: string): Promise<void> {
  if (mode === 'live') {
    await fetch(`/api/dev/branches?id=${encodeURIComponent(id)}`, { method: 'DELETE', credentials: 'include' });
    return;
  }
  const list = readJson<Branch[]>(LS_BRANCHES, DEFAULT_BRANCHES);
  writeJson(LS_BRANCHES, list.filter((b) => b.id !== id));
}
