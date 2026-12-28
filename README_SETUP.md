# Faisalabad Real Estate — Vite + React + Cloudflare Pages (20 GB Free Video System)

Yeh project **Vite + React** par bana hai (Next.js ke baghair — ultra-fast build, zero errors), aur iske saath **Cloudflare Pages Functions (`functions/api/*`) + D1 Database + 20 GB Dual-Pool Video Router (R2 + Backblaze B2) + Cloudinary Images** included hai.

## 1. Default Passwords (Foran Change Kar Lena!)

- **Developer CMS Panel (`/dev-panel`):** `DevFsd@2026!`
  - Yahan se poori website ka har lafz, hero slides, stats, branches, properties, room-by-room videos, 20 GB storage endpoints, aur dono passwords change honge.
- **Owner Portal (`/control`):** `OwnerFsd@2026!`
  - Sirf client (owner) ke liye — incoming WhatsApp leads, visit requests, lead status update, aur direct WhatsApp reply.

## 2. Local PC Par Test Karna

```bash
npm install
npm run dev
```

Browser mein `http://localhost:5173` kholein. Local mode mein automatically `localStorage` fallback chalta hai taake D1 bind kiye baghair har feature test ho jaye.

## 3. Production Build (Cloudflare Pages)

- **Framework Preset:** `Vite`
- **Build Command:** `npm run build`
- **Build Output Directory:** `dist`

### Cloudflare Environment Variables (Recommended)
Cloudflare Pages → Settings → Environment Variables mein set karein:
- `SESSION_SECRET` — koi bhi lambi random string (32+ chars)
- `DEFAULT_DEV_PASSWORD` — apna strong developer password
- `DEFAULT_OWNER_PASSWORD` — client ka initial owner password

### D1 Database Binding
1. Cloudflare Dashboard → D1 → Create Database (`faisalabad_real_estate_db`).
2. `wrangler.toml` mein `database_id` paste karein aur Pages Settings → Bindings mein binding name **`DB`** add karein.
3. Manual SQL chalane ki zaroorat nahi — pehli API request par tables aur indexes **auto-create** ho jati hain (reference ke liye `schema.sql` included hai).

### 20 GB Free Dual-Pool Video Setup
- **Pool 1 (10 GB Free):** Cloudflare R2 bucket banayein (`VIDEO_BUCKET`), public custom domain connect karein (`videos.yourdomain.com`).
- **Pool 2 (10 GB Free):** Backblaze B2 public bucket banayein, Cloudflare DNS mein **proxied CNAME** (`media2.yourdomain.com`) set karein taake Bandwidth Alliance ke zariye egress **$0** rahe.
- **Images Only:** Cloudinary Free account sirf photos aur room video posters ke liye use karein (videos Cloudinary par mat daalein).
- **Heavy 4K Overflow:** Kisi 2–3 GB full-house walkthrough video ke liye YouTube Unlisted URL paste kar dein.

## 4. Security Controls Included from Day 1
- PBKDF2-SHA256 salted password hashing (Web Crypto API)
- HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Lax` session cookies
- D1 sliding-window rate limiting (`5` attempts / `15 min` login lockout with live countdown UI; `25` inquiries / `10 min`)
- Hidden honeypot field, submit-time guard, spam/link filter, and `idempotency_key` duplicate protection
- Hardened `public/_headers` (`X-Frame-Options: DENY`, `HSTS`, `nosniff`, `Referrer-Policy`, `Permissions-Policy`, `COOP: same-origin-allow-popups`, `X-Robots-Tag: noindex, nofollow` on `/control` and `/dev-panel`)
