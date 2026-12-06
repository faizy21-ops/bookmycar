# BookMyCar – MERN Ride Booking App

Book cars, auto rickshaws, e-rickshaws and bike taxis, with a dummy online checkout or cash payment, and a full admin panel.
Dark "electric" UI with icons and glass-style buttons.

**Stack:** MongoDB (Atlas) · Express · React (Vite) · Node.js · Leaflet + OpenStreetMap (maps & address search, no API key) · lucide-react icons

> This is a demo project: online payments are **simulated** (UPI / Card / Net banking / Wallet screens, no real money).

---

## 1. Setup (one time)

```powershell
npm run install-all
```

## 2. Connect MongoDB Atlas

1. Atlas → **Database → Connect → Drivers** → copy the connection string.
2. Atlas → **Network Access** → *Add IP Address* → **Allow access from anywhere (0.0.0.0/0)** (needed for hosting; for local testing your own IP is enough).
3. Open `server/.env` and set `MONGO_URI`. Put the real password in place of `<db_password>` and add the database name `bookmycar` after `.net/`:

```
MONGO_URI=mongodb+srv://USERNAME:PASSWORD@cluster0.xxxxx.mongodb.net/bookmycar?retryWrites=true&w=majority
```

> If the password has special characters (`@ : / ? # %`), URL-encode them, e.g. `@` → `%40`.

On first start the server automatically creates the **default vehicle types** and the **admin account** (`ADMIN_EMAIL` / `ADMIN_PASSWORD` from `.env`) in the empty Atlas database. No separate seed step is needed (`npm run seed` still exists if you want it).

## 3. Run locally

```powershell
npm run dev
```

- Website: http://localhost:5173
- Admin panel: http://localhost:5173/admin (log in with `ADMIN_EMAIL` / `ADMIN_PASSWORD`, default `admin@bookmycar.com` / `Admin@123`. **Change it before going live.**)

## 4. Go live (Render – free, one service for frontend + API)

1. Push the project to a GitHub repository (`.env` is git-ignored, so secrets are not uploaded).
2. On https://render.com → **New → Blueprint** → pick the repo. Render reads `render.yaml` (build `npm run render-build`, start `npm start`, health check `/api/health`, `NODE_ENV=production`, auto-generated `JWT_SECRET`).
3. It asks for three values:

   | Key | Value |
   |---|---|
   | `MONGO_URI` | your Atlas connection string (with `/bookmycar`) |
   | `ADMIN_EMAIL` | your admin email (e.g. `admin@bookmycar.com`) |
   | `ADMIN_PASSWORD` | a strong password, 8+ characters (the default `Admin@123` is refused in production) |

4. **Apply**. After the build, the site and API are both at the Render URL (e.g. `https://bookmycar.onrender.com`). Share that link.

Notes:
- `ADMIN_PASSWORD` is re-applied on every start, so change it in Render → Environment to change the admin password.
- Free Render services sleep after ~15 minutes without visitors; the first visit after that takes ~30–60 seconds to wake up.
- Every `git push` to the repo redeploys automatically.
- Login/register are rate-limited (30 attempts per 15 minutes per IP).

---

## Features

### Customer side
- Sign up / login (JWT), profile edit, change password
- Landing page: hero with quick route search, fleet, how-it-works, features
- **Booking:** search address or tap the map → upfront fare for every vehicle → ride now or schedule → passenger details → pay online (dummy) or cash
- **Dummy checkout:** choose UPI / Card / Net banking / Wallet → processing → success screen (or simulate a failure)
- My bookings with tabs (All / Upcoming / Completed / Cancelled)
- Booking detail: dark route map, status timeline, ride OTP, driver details, fare breakdown, transactions, cancel, retry payment

### Admin panel (`/admin`)
- **Dashboard:** revenue, today's numbers, active rides, cash to collect, 7-day chart, bookings by status, popular vehicles, recent bookings
- **Bookings:** search & filters, side panel with map, assign driver, change status, payment actions, history
- **Payments:** totals, filters, mark cash received, mark refunds
- **Users:** search, bookings & spend per user, block/unblock, make/remove admin
- **Vehicles & fares:** add/edit/delete, base fare, per-km, minimum fare, seats, EV tag, on/off switch

### Booking status flow
`pending` (awaiting online payment) → `confirmed` → `assigned` (driver) → `ongoing` → `completed`, or `cancelled`.
Cash bookings are confirmed right away; when admin marks a cash ride completed, the cash payment is recorded automatically.

## Project structure
```
bookmycar/
├─ server/                 Express API
│  └─ src/
│     ├─ models/           User, VehicleType, Booking, Payment
│     ├─ routes/           auth, vehicles, bookings, payments (dummy), admin
│     ├─ middleware/       JWT auth + admin guard
│     ├─ utils/            fare calculation, first-start bootstrap
│     └─ seed.js
└─ client/                 React (Vite)
   └─ src/
      ├─ pages/            Home, Book, Payment, MyBookings, BookingDetail, Profile, Login, Register
      ├─ admin/            Dashboard, Bookings, Payments, Users, Vehicles
      ├─ components/       Navbar, Footer, Logo, LocationSearch, RouteMap, …
      └─ styles.css        dark theme
```

## Notes
- Address search uses the free OpenStreetMap Nominatim service (India only). Fine for a demo; heavy traffic needs a paid geocoder.
- Map tiles are standard OpenStreetMap tiles shown dark with a CSS filter (no API key).
- Distance is estimated from coordinates with a road factor, not exact road routing.
