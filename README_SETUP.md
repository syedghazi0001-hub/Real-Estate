# Faisalabad Real Estate — Clean Vite + React + Cloudflare Pages (v2)

Is version mein **`wrangler.toml`** aur **`public/_redirects`** hata diye gaye hain taake Cloudflare Pages bina kisi `Invalid database UUID` error ya `Infinite loop` warning ke **1-click deploy** ho jaye, aur D1/R2 **Dashboard Bindings** se aasaani se connect ho sakein.

## 1. Default Login Passwords (Pehle Login Par Change Kar Lena)
- **Developer CMS (`/dev-panel`):** `DevFsd@2026!`
  - Yahan se poori website ka har lafz, hero slides, stats, branches, properties, room-by-room videos, 20 GB storage router config, aur dono passwords change honge.
- **Owner Portal (`/control`):** `OwnerFsd@2026!`
  - Client ke liye — incoming WhatsApp leads, visit requests, lead status update, direct WhatsApp reply, aur owner password change.

## 2. Cloudflare Pages Deployment (Zero-Error Steps)
1. GitHub repo mein yeh saari files push karo.
2. Cloudflare Pages build settings:
   - **Framework preset:** `Vite`
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
3. Deploy complete hone ke baad:
   - **Settings → Bindings → Add → D1 database**
     - Variable name: `DB`
     - Database: apni D1 database select karo → **Save**
   - *(Optional jab R2 ready ho)* **Settings → Bindings → Add → R2 bucket**
     - Variable name: `VIDEO_BUCKET`
     - Bucket: apna R2 bucket select karo → **Save**
   - **Settings → Environment variables:**
     - `SESSION_SECRET` (lambi random string, 32+ chars)
     - `DEFAULT_DEV_PASSWORD` (optional override)
     - `DEFAULT_OWNER_PASSWORD` (optional override)
4. **Deployments** tab mein ja kar **Retry deployment** kar do.
5. Pehli request par D1 tables aur indexes **khud auto-create** ho jayengi (reference ke liye `schema.sql` included hai).

## 3. Local PC Test
```bash
npm install
npm run dev
```
Local mode mein automatically `localStorage` fallback chalta hai taake D1 bind kiye baghair poori site test ho sake.

## 4. Clean Folder Structure (Easy to Read & Edit)
- `src/data/defaultData.ts` — Seed data (Faisalabad Real Estate, 3 branches, 6 properties, room-by-room clips)
- `src/lib/api.ts` — Simple API helper (Live D1 + Local Preview fallback)
- `src/lib/whatsapp.ts` — WhatsApp redirect builder
- `src/lib/storageRouter.ts` — 20 GB Free Pool tracker (R2 10 GB + B2 10 GB + YouTube)
- `src/components/` — Navbar, HeroSlideshow, StatsStrip, StickyShowcase, PropertyGrid, BranchesSection, PropertyDetailView, InquiryModal, Footer
- `src/components/panels/` — PanelLogin, OwnerPanel (`/control`), DeveloperPanel (`/dev-panel`)
- `functions/_lib/` — Simple security (`PBKDF2`, `HMAC`, rate limits, spam shield), lazy D1 setup, and R2/B2 router
- `functions/api/` — Straightforward REST endpoints
