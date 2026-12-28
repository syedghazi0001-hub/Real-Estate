import { Property, StorageSummary } from '../types';

export const R2_LIMIT_MB = 10240; // 10 GB
export const B2_LIMIT_MB = 10240; // 10 GB
export const SAFETY_CAP_MB = 9728; // 9.5 GB

export function computeStorageSummary(properties: Property[]): StorageSummary {
  let r2UsedMb = 0;
  let b2UsedMb = 0;
  let youtubeCount = 0;

  for (const p of properties) {
    for (const r of p.rooms || []) {
      if (r.provider === 'r2') r2UsedMb += Number(r.sizeMb || 0);
      if (r.provider === 'b2') b2UsedMb += Number(r.sizeMb || 0);
      if (r.provider === 'youtube') youtubeCount += 1;
    }
  }

  let nextUploadProvider: 'r2' | 'b2' | 'youtube' = 'r2';
  let statusMessage = 'Pool 1 (Cloudflare R2) active — zero egress fees.';

  if (r2UsedMb >= SAFETY_CAP_MB && b2UsedMb < SAFETY_CAP_MB) {
    nextUploadProvider = 'b2';
    statusMessage = 'R2 reached 9.5 GB — new uploads auto-route to Backblaze B2 via Cloudflare CDN.';
  } else if (r2UsedMb >= SAFETY_CAP_MB && b2UsedMb >= SAFETY_CAP_MB) {
    nextUploadProvider = 'youtube';
    statusMessage = 'Both 10 GB free pools near capacity. Move sold videos to archive or add YouTube Unlisted URLs.';
  }

  return {
    r2UsedMb: Math.round(r2UsedMb * 10) / 10,
    b2UsedMb: Math.round(b2UsedMb * 10) / 10,
    youtubeCount,
    r2LimitMb: R2_LIMIT_MB,
    b2LimitMb: B2_LIMIT_MB,
    totalUsedMb: Math.round((r2UsedMb + b2UsedMb) * 10) / 10,
    totalLimitMb: R2_LIMIT_MB + B2_LIMIT_MB,
    nextUploadProvider,
    statusMessage
  };
}

export function extractYoutubeId(url: string): string | null {
  if (!url) return null;
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/);
  return match ? match[1] : null;
}
