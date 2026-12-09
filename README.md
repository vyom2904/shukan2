# Shukan2

A mobile-first PWA that answers one question in seconds: **"Whose car is blocking me?"**

A resident types any part of a number plate, a car model, a neighbour's name or a flat number and immediately sees
the owner's flat and a big **Call** / **WhatsApp** button. The directory is private: only residents approved by the
committee can sign in and see phone numbers.

```
client/   React 18 + Vite + Tailwind + framer-motion + lucide-react (installable PWA)
server/   Node.js + Express + Mongoose REST API (JWT auth)
```

---

## What is included

| Area | Behaviour |
| --- | --- |
| Search | One box, live results (250 ms debounce). Plate partials (`4521`, `MH12 4521`, `mh-12-ab-4521`), `white swift`, `B-204`, resident names. Spaces, dashes and case are ignored. |
| Flats | Fixed society layout: **A** and **B** blocks have 4 floors with 4 flats each (`A-101`–`A-404`, `B-101`–`B-404`), **C** block is row houses `C-1`–`C-5`, **D** block is row houses `D-1`–`D-10`. Registration, admin editing and CSV import only accept these. |
| Result cards | Plate, model, colour, owner name, flat, role, phone + **Call** (`tel:`) and **WhatsApp** (`wa.me` with a pre-filled "please move your car" message). |
| Unknown vehicle | Zero results shows "Not registered – possibly a visitor" and a report form that lands in the admin panel. |
| Residents | Register (pending), sign in with phone + password, edit own name/email/photo, change password, add/remove own vehicles. |
| Admin | Approve/reject residents, full member & vehicle CRUD, search/filter, CSV import + export, visitor reports, audit log, invite link & QR. |
| Privacy | Directory requires auth + approval. Passwords hashed with bcrypt. Helmet, strict CORS, rate limits on login/search/writes. Every admin action audited. |
| PWA | Manifest, service worker, generated icons, installable on Android and iPhone, dark mode, large touch targets. |
| Offline | App shell cached by the service worker; every search is merged into a device-local directory copy so a saved car can still be found with no signal. |

---

## Project structure

```
server/
  src/
    config/         env + Mongoose connection
    models/         Member, Vehicle, AuditLog, Report
    middleware/     JWT auth, admin guard, rate limiters, error handler
    routes/         auth, search, members, vehicles, reports, admin
    services/       search engine, serializers
    utils/          normalization, validation, CSV, audit
  scripts/
    seed.js         ~22 members and 30 vehicles of sample data
    createAdmin.js  create or promote the first admin
  .env.example

client/
  src/
    pages/          Login, Register, Home (search), Profile, Admin + 7 admin tabs
    components/     cards, search bar, modal, states, icons
    lib/            api client, auth context, theme, offline cache, formatters
  public/
    manifest.webmanifest, sw.js, icons/
  scripts/generate-icons.mjs   regenerates the PNG icons
  vercel.json
netlify.toml       alternative frontend config
```

---

## 1. Run it locally

**Requirements:** Node 20+ and either a local MongoDB or a free MongoDB Atlas cluster.

### Backend

```bash
cd server
cp .env.example .env          # then edit the values
npm install
npm run seed                  # optional: sample society data
npm run dev                   # http://127.0.0.1:4000
```

Minimum `.env` values:

```env
PORT=4000
MONGODB_URI=mongodb://127.0.0.1:27017/shukan2
JWT_SECRET=<paste a long random string>
CLIENT_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
PUBLIC_APP_URL=http://localhost:5173
```

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Health check: <http://127.0.0.1:4000/api/health>

### Frontend

```bash
cd client
npm install
npm run dev                   # http://127.0.0.1:5173
```

Vite proxies `/api` to `http://127.0.0.1:4000`, so no `VITE_API_URL` is needed in development. Leave
`client/.env` absent or empty locally.

### Sample logins (from the seed script)

| Role | Phone | Password |
| --- | --- | --- |
| Committee admin | `9876543210` | `Admin@12345` |
| Resident (Rajesh, A-101) | `9820011001` | `Resident@123` |
| Pending request (Neha, D-6) | `9820011021` | `Resident@123` — sign-in blocked until approved |

Try searching: `4521`, `MH12 4521`, `white swift`, `B-204`, `rajesh`.

`npm run seed -- --reset` wipes members, vehicles, reports and audit logs before seeding. **Never run it against
production data.**

---

## 2. Create the first admin

An admin is just a member with `isAdmin: true` and `status: active`. Three ways:

1. **Seed script** (local testing) — creates `9876543210 / Admin@12345`.
2. **CLI** (works against local or Atlas, because it reads `MONGODB_URI`):

   ```bash
   cd server
   npm run create-admin -- 9876543210 "MyStrongPassword" "Asha Secretary"
   ```

   Running it for an existing phone promotes that member and resets their password.

3. **Promote from the admin panel** — Members → edit → tick *Committee admin*.

After that, all further admins can be created from the UI.

---

## 3. Environment variables

### `server/.env`

| Variable | Required | Notes |
| --- | --- | --- |
| `NODE_ENV` | production | `development` locally. In production `JWT_SECRET` must be ≥ 32 chars. |
| `PORT` | yes | `4000` locally; Render injects its own. |
| `MONGODB_URI` | yes | Local URI or Atlas `mongodb+srv://…/shukan2`. |
| `JWT_SECRET` | yes | Long random string. Rotating it signs everyone out. |
| `JWT_EXPIRES_IN` | no | Defaults to `7d`. |
| `CLIENT_ORIGINS` | yes | Comma-separated exact origins allowed by CORS, no trailing slash. |
| `PUBLIC_APP_URL` | yes | Frontend URL used to build the invite link and QR code. |
| `IMPORT_DEFAULT_PASSWORD` | no | Password for CSV-imported residents who have no password column. Default `Society@123`. |

### `client/.env` (build time)

| Variable | Notes |
| --- | --- |
| `VITE_API_URL` | Backend origin, e.g. `https://shukan2-api.onrender.com` (no `/api` suffix, no trailing slash). Empty in development. Changing it requires a rebuild. |

---

## 4. API overview

All endpoints are under `/api`. Everything except `health`, `auth/register` and `auth/login` requires
`Authorization: Bearer <jwt>`; admin routes additionally require an admin account with `status: active`.

| Method | Path | Who | Purpose |
| --- | --- | --- | --- |
| GET | `/health` | public | Uptime + DB state |
| POST | `/auth/register` | public | Request access (creates a pending member) |
| POST | `/auth/login` | public | Phone + password → JWT |
| GET | `/auth/me` | resident | Profile + own vehicles |
| PATCH | `/auth/me` | resident | Edit name/email/photo/password |
| POST/PATCH/DELETE | `/auth/me/vehicles[/:id]` | resident | Manage own vehicles |
| GET | `/search?q=` | resident | Directory search |
| GET | `/members/:id` | resident | One resident + vehicles |
| GET/POST/PATCH/DELETE | `/members[/:id]` | admin | Member CRUD, list & filter |
| POST | `/members/:id/approve` · `/reject` | admin | Approvals |
| GET/POST/PATCH/DELETE | `/vehicles[/:id]` | admin | Vehicle CRUD |
| POST | `/reports` | resident | Report unknown vehicle |
| GET/PATCH | `/reports[/:id]` | admin | Triage reports |
| GET | `/admin/stats` | admin | Counts |
| GET | `/admin/audit` | admin | Audit log |
| GET | `/admin/export?type=members\|vehicles` | admin | CSV download |
| POST | `/admin/import` | admin | CSV import (`{ csv }`) |
| GET | `/admin/import/template` | admin | CSV template |
| GET | `/admin/invite` | admin | Invite URL |

### How the search works

* Plates are stored normalized (`MH12AB4521`) with a unique index; every query token is normalized the same way, so
  separators and case never matter.
* Flats are validated against the society layout (`server/src/utils/flats.js`) and stored as wing + flat with a
  normalized `B204` field, so `B-204`, `b204` and `B 204` all match. A flat outside the layout is rejected with the
  valid range for that block.
* Multiple words must **all** match somewhere (name, flat, phone, plate, make, model, colour), which is why
  `white swift` finds one car instead of every white car.
* Results are ranked: exact plate → prefix → substring, exact name → prefix → substring.

---

## 5. Privacy & security

* Phone numbers are returned only to authenticated, admin-approved residents; the API gates every directory route.
* Pending and rejected accounts cannot sign in (`403` with a clear message).
* Passwords are hashed with bcrypt (cost 10) and never returned by the API.
* `helmet` security headers, strict CORS allow-list, JSON body limit, Mongo query sanitising through Mongoose casting,
  and validation on every write.
* Rate limits: login 10 failed attempts / 15 min / IP; registration 20 / hour; search 120 / min; writes 300 / 15 min;
  reports 20 / hour.
* Audit log records logins, approvals, member/vehicle changes, imports, exports and reports with actor, IP and time.
* Residents can only edit their own profile and vehicles — never their flat, role or status.
* The service worker never caches `/api/` responses. Offline lookup uses a separate opt-in copy in `localStorage` on
  that resident's own device.

**Known limitation:** there is no SMS OTP or self-service "forgot password". A committee admin resets a password from
Members → edit. For a society app this keeps the attack surface small; add an SMS provider if you need self-service
recovery.

---

## 6. Deployment

You need three free accounts: **MongoDB Atlas**, **Render**, **Vercel** (or Netlify).

### Step 1 — MongoDB Atlas

1. Create a project and an **M0 free cluster** at <https://cloud.mongodb.com>.
2. **Database Access → Add New Database User**: username + strong password (avoid `@ : / ?` characters or URL-encode
   them).
3. **Network Access → Add IP Address → Allow access from anywhere (`0.0.0.0/0`)**. Render's outbound IPs are not
   fixed; Atlas still requires the database password.
4. **Connect → Drivers** and copy the string, then add the database name:

   ```
   mongodb+srv://USER:PASSWORD@cluster0.xxxxx.mongodb.net/shukan2?retryWrites=true&w=majority
   ```

5. Optional: from your machine, seed the production database once:

   ```bash
   cd server
   MONGODB_URI="<atlas-uri>" npm run create-admin -- 9876543210 "StrongPassword" "Secretary"
   ```

   Create real residents from the admin panel instead of seeding sample data.

### Step 2 — Backend on Render

1. Push this repo to GitHub.
2. Render → **New → Web Service** → connect the repo.
3. Settings:
   * **Root Directory:** `server`
   * **Runtime:** Node
   * **Build Command:** `npm install`
   * **Start Command:** `npm start`
   * **Health Check Path:** `/api/health`
   * **Instance type:** Free is fine (it sleeps after inactivity; first request may take ~50 s).
4. **Environment → Add Environment Variable:**

   ```
   NODE_ENV=production
   MONGODB_URI=<atlas uri>
   JWT_SECRET=<48-byte random hex>
   JWT_EXPIRES_IN=7d
   CLIENT_ORIGINS=https://your-app.vercel.app
   PUBLIC_APP_URL=https://your-app.vercel.app
   IMPORT_DEFAULT_PASSWORD=<something only the committee knows>
   ```

   Do **not** set `PORT`; Render provides it.
5. Deploy and open `https://<service>.onrender.com/api/health`. You should see `"database":"connected"`.

### Step 3 — Frontend on Vercel

1. Vercel → **Add New → Project** → import the same repo.
2. **Root Directory:** `client` (framework auto-detects Vite).
3. Build command `npm run build`, output `dist` (defaults are correct).
4. **Environment Variables →** `VITE_API_URL = https://<service>.onrender.com`
5. Deploy. `client/vercel.json` already rewrites unknown paths to `index.html`, so `/profile` and `/admin` survive a
   refresh.
6. Copy the final Vercel domain (e.g. `https://shukan2.vercel.app`) and update **both** `CLIENT_ORIGINS` and
   `PUBLIC_APP_URL` on Render, then redeploy the backend (Render → Manual Deploy). Otherwise the browser blocks the
   API with a CORS error and invite links point to the wrong host.

**Netlify instead of Vercel:** the repo-root `netlify.toml` is already configured (base `client`, publish `dist`, SPA
redirect). Set `VITE_API_URL` in Site settings → Environment variables.

### Step 4 — Post-deploy checklist

- [ ] `https://<api>/api/health` shows `database: connected`
- [ ] Sign in as admin on the deployed frontend
- [ ] Admin → Invite shows the public domain (not `localhost`) and the QR renders
- [ ] Register a test resident → approve them → sign in on a phone
- [ ] Search your own car number and tap **Call** / **WhatsApp**
- [ ] Search an unknown number → **Report to admin** → the report appears in the admin panel
- [ ] Install the PWA, then open it in airplane mode after one search — the saved car is still found

---

## 7. Install on a phone (PWA)

The app must be served over **HTTPS** (Vercel/Netlify provide this; `localhost` also counts).

**Android (Chrome / Edge)**

1. Open the site → tap the **⋮** menu.
2. Tap **Install app** (or *Add to Home screen*).
3. Confirm — Shukan2 appears in the app drawer and opens full-screen.

**iPhone / iPad (Safari — Chrome on iOS cannot install PWAs)**

1. Open the site in **Safari**.
2. Tap the **Share** button (square with an arrow).
3. Scroll down → **Add to Home Screen** → **Add**.

Tell residents: after the first search, the app keeps a copy of those results on the phone, so it still works in the
basement parking where there is no signal.

---

## 8. Invite flow (one link, one QR)

Admin → **Invite** tab:

* **Copy link** — `https://your-app/register?invite=society`.
* **Share on WhatsApp** — opens WhatsApp with a ready message.
* **Download QR code** — print it for the lift, notice board or gate.

Residents who open the link land on the registration form. They appear in Admin → **Overview → Pending approvals**;
nothing is visible to them until a committee member approves. Rejecting keeps the account blocked.

---

## 9. Bulk import / export

Admin → **Import / Export**.

Template columns:

```csv
name,phone,email,flatNumber,wing,role,vehicleNumber,vehicleType,make,model,color,parkingSlot
Ramesh Pawar,9820098200,ramesh@example.com,204,B,owner,MH12AB4521,car,Maruti,Swift,white,B-12
Ramesh Pawar,9820098200,,204,B,owner,MH12CD7788,scooter,Honda,Activa,grey,
```

Rules:

* One row **per vehicle**; rows with the same phone merge into one member.
* `name`, `phone` and (for new members) `flatNumber` + `wing` are required, and the flat must exist in the layout
  (`204` with wing `B`, `3` with wing `C`, `10` with wing `D`).
* Existing phone numbers are updated rather than duplicated; existing plates are updated too.
* Imported members without a password get `IMPORT_DEFAULT_PASSWORD` and should change it from **My profile**.
* Imports are limited to 500 rows and 2 MB; each row's error is reported by line number.
* Export gives a members CSV (one row per vehicle) and a vehicles CSV. Both contain phone numbers — treat the files as
  confidential. Every export is written to the audit log.

---

## 10. Maintenance

* **Resident leaves:** Members → delete. Their vehicles go with them; their past reports are closed.
* **Car sold:** edit the vehicle (or let the resident remove it from **My profile**).
* **Secretary changes:** promote the new admin, untick *Committee admin* on the old one.
* **Backups:** Atlas M0 does not include automated backups. Take a periodic export from Admin → Export, or upgrade the
  cluster. `mongodump` with the Atlas URI also works.
* **Rotating `JWT_SECRET`** signs every resident out — useful if a phone is lost.

---

## 11. Troubleshooting

| Symptom | Cause / fix |
| --- | --- |
| `Missing required environment variable JWT_SECRET` | `server/.env` missing or not copied. |
| Browser console: *blocked by CORS policy* | `CLIENT_ORIGINS` must exactly match the frontend origin (no trailing slash), then redeploy the API. |
| Login works locally, fails in production | `VITE_API_URL` missing at build time, or `CLIENT_ORIGINS` still points at localhost. |
| Invite QR opens `localhost` | Set `PUBLIC_APP_URL` on Render to the deployed frontend URL. |
| PWA not installable | Must be HTTPS; the manifest and icons must return 200. Hard-refresh after a redeploy to pick up a new service worker. |
| "Add to Home Screen" missing on iPhone | Use Safari, not Chrome, and not a private tab. |
| Old UI after deploying | Service worker cache: close all tabs and reopen, or bump `CACHE_NAME` in `client/public/sw.js`. |
| First request after idle takes ~1 min | Render free instances sleep. Upgrade or ping `/api/health` periodically. |
| Search finds nothing for a valid plate | Check the plate was saved normalized; the admin Vehicles tab shows the stored value. |

---

## 12. Scripts

```bash
# server
npm run dev            # nodemon-style watch (node --watch)
npm start              # production
npm run seed           # add sample data
npm run seed -- --reset
npm run create-admin -- <phone> <password> [name]

# client
npm run dev            # Vite on 127.0.0.1:5173
npm run build          # production build to dist/
npm run preview        # serve the build locally
npm run icons          # regenerate PWA icons
```
