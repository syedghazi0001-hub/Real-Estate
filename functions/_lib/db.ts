import { Env, hashPassword } from './security';

let _tablesReady = false;

export async function ensureDatabase(env: Env): Promise<void> {
  if (_tablesReady) return;
  const db = env.DB;

  const statements = [
    `CREATE TABLE IF NOT EXISTS site_content (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      data_json TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS auth_credentials (
      role TEXT PRIMARY KEY CHECK (role IN ('owner', 'dev')),
      password_hash TEXT NOT NULL,
      salt TEXT NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS branches (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      area TEXT NOT NULL,
      address TEXT NOT NULL,
      phone TEXT NOT NULL,
      whatsapp TEXT NOT NULL,
      hours TEXT NOT NULL,
      manager_name TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      sort_order INTEGER NOT NULL DEFAULT 0
    )`,
    `CREATE TABLE IF NOT EXISTS properties (
      id TEXT PRIMARY KEY,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      branch_id TEXT NOT NULL,
      purpose TEXT NOT NULL CHECK (purpose IN ('sale', 'rent')),
      property_type TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'available',
      featured INTEGER NOT NULL DEFAULT 0,
      price_pkr TEXT NOT NULL,
      size_label TEXT NOT NULL,
      bedrooms INTEGER NOT NULL DEFAULT 0,
      bathrooms INTEGER NOT NULL DEFAULT 0,
      garages INTEGER NOT NULL DEFAULT 0,
      location_label TEXT NOT NULL,
      summary TEXT NOT NULL,
      cover_image TEXT NOT NULL,
      gallery_json TEXT NOT NULL DEFAULT '[]',
      highlights_json TEXT NOT NULL DEFAULT '[]',
      specs_json TEXT NOT NULL DEFAULT '{}',
      youtube_tour_url TEXT DEFAULT '',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS room_videos (
      id TEXT PRIMARY KEY,
      property_id TEXT NOT NULL,
      floor_label TEXT NOT NULL DEFAULT '',
      room_name TEXT NOT NULL,
      subtitle TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      provider TEXT NOT NULL CHECK (provider IN ('r2', 'b2', 'youtube')),
      video_url TEXT NOT NULL,
      poster_url TEXT NOT NULL,
      size_mb REAL NOT NULL DEFAULT 0,
      duration_sec INTEGER NOT NULL DEFAULT 0,
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS inquiries (
      id TEXT PRIMARY KEY,
      idempotency_key TEXT UNIQUE,
      property_id TEXT DEFAULT '',
      property_title TEXT DEFAULT '',
      branch_id TEXT DEFAULT '',
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL,
      inquiry_type TEXT NOT NULL DEFAULT 'general',
      preferred_date TEXT DEFAULT '',
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'visit_scheduled', 'closed')),
      created_at INTEGER NOT NULL
    )`,
    `CREATE TABLE IF NOT EXISTS rate_limits (
      k TEXT PRIMARY KEY,
      cnt INTEGER NOT NULL,
      win_start INTEGER NOT NULL,
      meta TEXT DEFAULT ''
    )`,
    `CREATE INDEX IF NOT EXISTS idx_properties_branch ON properties(branch_id)`,
    `CREATE INDEX IF NOT EXISTS idx_properties_status ON properties(status)`,
    `CREATE INDEX IF NOT EXISTS idx_room_videos_property ON room_videos(property_id)`,
    `CREATE INDEX IF NOT EXISTS idx_room_videos_provider ON room_videos(provider)`,
    `CREATE INDEX IF NOT EXISTS idx_inquiries_status ON inquiries(status)`,
    `CREATE INDEX IF NOT EXISTS idx_inquiries_created ON inquiries(created_at DESC)`
  ];

  for (const sql of statements) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Ignore already-exists edge cases
    }
  }

  // Safe auto-migration for existing D1 databases (no data loss)
  const migrations = [
    `ALTER TABLE properties ADD COLUMN specs_json TEXT NOT NULL DEFAULT '{}'`,
    `ALTER TABLE room_videos ADD COLUMN floor_label TEXT NOT NULL DEFAULT ''`
  ];
  for (const sql of migrations) {
    try {
      await db.prepare(sql).run();
    } catch {
      // Column already exists
    }
  }

  // Seed default credentials ONLY if absent
  const devRow = await db.prepare('SELECT role FROM auth_credentials WHERE role = ?').bind('dev').first();
  if (!devRow) {
    const devPass = env.DEFAULT_DEV_PASSWORD || 'DevFsd@2026!';
    const { hash, salt } = await hashPassword(devPass);
    await db
      .prepare('INSERT INTO auth_credentials (role, password_hash, salt, updated_at) VALUES (?, ?, ?, ?)')
      .bind('dev', hash, salt, Date.now())
      .run();
  }

  const ownerRow = await db.prepare('SELECT role FROM auth_credentials WHERE role = ?').bind('owner').first();
  if (!ownerRow) {
    const ownerPass = env.DEFAULT_OWNER_PASSWORD || 'OwnerFsd@2026!';
    const { hash, salt } = await hashPassword(ownerPass);
    await db
      .prepare('INSERT INTO auth_credentials (role, password_hash, salt, updated_at) VALUES (?, ?, ?, ?)')
      .bind('owner', hash, salt, Date.now())
      .run();
  }

  _tablesReady = true;
}
