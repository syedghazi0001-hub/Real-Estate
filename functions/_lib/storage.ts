// 20 GB Free Dual-Pool Storage Auto-Router
// Pool 1: Cloudflare R2 (10 GB free, unlimited egress; 9.5 GB safety threshold)
// Pool 2: Backblaze B2 via Cloudflare proxied CNAME (10 GB free, unlimited egress via Bandwidth Alliance; 9.5 GB safety threshold)
// Overflow: YouTube Unlisted for heavy 4K full-property walkthroughs

export const R2_LIMIT_MB = 10240;     // 10 GB
export const B2_LIMIT_MB = 10240;     // 10 GB
export const SAFETY_CAP_MB = 9728;    // 9.5 GB safety threshold per pool

export interface StorageSummary {
  r2UsedMb: number;
  b2UsedMb: number;
  youtubeCount: number;
  r2LimitMb: number;
  b2LimitMb: number;
  totalUsedMb: number;
  totalLimitMb: number;
  nextUploadProvider: 'r2' | 'b2' | 'youtube';
  statusMessage: string;
}

export async function getStorageSummary(db: D1Database): Promise<StorageSummary> {
  const rows = await db
    .prepare('SELECT provider, COALESCE(SUM(size_mb), 0) AS used_mb, COUNT(*) AS cnt FROM room_videos GROUP BY provider')
    .all<{ provider: string; used_mb: number; cnt: number }>();

  let r2UsedMb = 0;
  let b2UsedMb = 0;
  let youtubeCount = 0;

  for (const row of rows.results || []) {
    if (row.provider === 'r2') r2UsedMb = Number(row.used_mb || 0);
    if (row.provider === 'b2') b2UsedMb = Number(row.used_mb || 0);
    if (row.provider === 'youtube') youtubeCount = Number(row.cnt || 0);
  }

  let nextUploadProvider: 'r2' | 'b2' | 'youtube' = 'r2';
  let statusMessage = 'Pool 1 (Cloudflare R2) active — free tier with zero egress fees.';

  if (r2UsedMb >= SAFETY_CAP_MB && b2UsedMb < SAFETY_CAP_MB) {
    nextUploadProvider = 'b2';
    statusMessage = 'R2 reached 9.5 GB safety cap — auto-routing new videos to Pool 2 (Backblaze B2 via Cloudflare CDN).';
  } else if (r2UsedMb >= SAFETY_CAP_MB && b2UsedMb >= SAFETY_CAP_MB) {
    nextUploadProvider = 'youtube';
    statusMessage = 'Both 10 GB free pools near full (19+ GB used). Remove sold properties, add YouTube Unlisted URLs, or enable R2 paid ($0.0185/GB).';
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
