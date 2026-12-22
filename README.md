# RAJBHOG — Hyperlocal Kirana E-Commerce Platform

**RAJBHOG** is a full-stack hyperlocal grocery delivery platform built to bring a trusted neighbourhood kirana store (**Nokha, Sasaram, Rohtas, Bihar — 802215**) online with a refined Royal Maroon, Antique Gold & Sandalwood Cream storefront, real-time notifications, payment-first Razorpay checkout, automated dark-mode-safe transactional emails, tax invoice PDFs, and thermal-ready A6 packing slips.

> *"जो भी खाए, दोस्त बन जाए"*

---

## Live Demo

- **Frontend (Netlify):** https://rajbhog-store.netlify.app/
- **Backend (Render):** https://rajbhog-backend.onrender.com
- **Swagger API Docs:** https://rajbhog-backend.onrender.com/swagger-ui.html
- **Support Contact:** `rajbhogstore@gmail.com` · `+91 98765 43210`

---

## Features

### Public Storefront
- Editorial home page with custom photography, category showcases, trust strip, and store story
- Category browsing & product catalog with search, sorting, and grid/list views
- Product details page with white pedestal `object-fit: contain` image stage, lightbox zoom, pack-size variant selector, stock pills, and customer reviews
- Passwordless OTP login / registration flow with profile setup dialog
- Guest Contact Us form
- Responsive mobile-first navigation with unified frosted-glass toast notifications and a shared `PageLoader`

### Customer Portal (`/user/**`)
- **Dashboard:** KPI summary, status snapshot, perforated Royal coupon ticket banners (one-click copy), shop-by-category grid, and recent orders
- **Categories & Products:** Filterable category/product listings and full product detail page with reviews & sticky mobile action bar
- **Cart & Checkout:** Quantity controls, available coupon ticket cards (tap to auto-apply), address preview, wallet toggle, **COD**, **Full Wallet**, and **Online Payments (`UPI`, `CARD`, `NET_BANKING`)** via Razorpay
- **Payment-First Online Checkout:** Online orders are **not created** (no stock deduction, wallet debit, or cart clear) until Razorpay payment succeeds and the server verifies both the HMAC signature and paid amount
- **Orders & Tracking:** Filterable order history, detailed order timeline (`PLACED → CONFIRMED → PACKED → OUT_FOR_DELIVERY → DELIVERED`, plus `CANCELLED` & return flows), invoice PDF preview/print/download, **Cancel Order Modal** (with 10% cancellation fee transparency on confirmed orders & instant wallet refund breakdown), **Return Request Modal**, and **Review Modal**
- **Wallet:** Balance overview and full credit/debit transaction history (including cancellation & return refunds)
- **Support & Settings:** Support ticket history (`MyContacts`), Contact Support form, profile editing, phone numbers, and delivery addresses
- **Real-Time Notifications:** Live SSE notification bell powered by JWT-authenticated streaming with automatic reconnection

### Admin Console (`/admin/**`)
- **Dashboard:** Live analytics across orders, revenue, customers, catalog, reviews, and support inquiries
- **Category & Product Management:** CRUD operations, slug copy, active/hidden toggles, sort controls, live preview modal, and slide-over **Product Variant Drawer**
- **Order Management:**
  - Full customer details (name, clickable phone, email, delivery address) and search across order #, customer name, email, phone, and transaction ID
  - Custom order status dropdown (stacked cleanly above neighboring cards) + inline Return Approve / Reject controls
  - **Synced Mark Paid & Refund actions** tied directly to the unified payment & wallet backend (blocks invalid transitions and prevents downgrading later order statuses)
  - **Print Receipt (A6 / 4×6 in Thermal Packing Slip PDF):** High-contrast monochrome label with **inverted COD collection banner / PREPAID badge**, giant 6-digit routing PIN code, customer phone & address, packer item checklist, totals, and a **Code-128 scannable barcode** — ready for thermal sticker printers or A4 cut-and-paste
- **Payment Management:** Full customer & order status context, method/status filters, search, refund amount tracking, and synchronized status updates
- **Coupons, Reviews & Contacts:** Full coupon CRUD with banner configuration, review moderation (approve/reject), and support ticket status updates with email resolution replies
- **Global Store Settings:** Persistent backend settings synced across devices (`/api/admin/settings` and `/api/settings/public`) for store details, hours, delivery threshold, low-stock threshold, and notification toggles
- **Real-Time Notifications:** Live SSE alerts for new orders, low stock, returns, and support inquiries
- **Hover-to-Expand Sidebar:** Compact collapsed rail with section labels below icons, hover expand on desktop, and responsive drawer on mobile

---

## Tech Stack

### Frontend (`rajbhog-frontend/`)
- **React 19** + **Vite 7**
- **React Router DOM 7**
- **Axios** (shared `axiosInstance` & `adminAxios` with unified error normalization)
- **Tailwind CSS v4** + scoped CSS3 design system (`rad-*`, `rac-*`, `rap-*`, `rao-*`, `radx-*`, `rup-*`, `rnb-*`)
- **Lucide React**, **Font Awesome 7**, **React Icons**
- **React Hot Toast** (custom frosted-glass capsule toaster)
- Typography: `Cinzel` wordmark, `Cormorant Garamond` headings, `Manrope` body, `Noto Sans Devanagari` Hindi tagline

### Backend (`rajbhog-backend/`)
- **Java 17** & **Spring Boot 3.2.5**
- **Spring Security** & **JWT (`jjwt 0.11.5`)** with role-based access (`CUSTOMER`, `ADMIN`)
- **Spring Data JPA / Hibernate** (PostgreSQL in production, MySQL in local dev, `open-in-view: false` in prod)
- **Spring WebFlux (`WebClient`)** for Brevo Transactional Email API
- **Razorpay Java SDK (`1.4.4`)**
- **iText 7 (`layout 7.2.5` + `barcodes 7.2.5`)** for Tax Invoice PDFs & A6 Code-128 Packing Receipts
- **Springdoc OpenAPI / Swagger UI (`2.5.0`)**
- **Spring Boot Actuator**, **Lombok**, **Maven**

### Hosting & Infrastructure
- **Frontend:** Netlify (`https://rajbhog-store.netlify.app`)
- **Backend:** Render (Dockerized Spring Boot service)
- **Database:** Supabase PostgreSQL (prod) / MySQL (dev)
- **Email:** Brevo Transactional Email API
- **Payments:** Razorpay

---

## Project Structure

```text
RAJBHOG/
├── rajbhog-frontend/
│   ├── public/
│   │   └── email/                     # Hosted HTTPS banner images for order emails
│   │       ├── order-confirmed-banner.jpg
│   │       └── order-delivered-banner.jpg
│   ├── src/
│   │   ├── api/                       # Axios clients, public/user/admin/notification APIs
│   │   ├── assets/home/               # Editorial photography & category thumbnails
│   │   ├── components/                # Navbar, Sidebar, NotificationBell, PageLoader, AdminSelect, Footers
│   │   ├── pages/                     # Public, Customer, and Admin views + modals
│   │   ├── routes/                    # AppRoutes, ProtectedRoute, ScrollToTop
│   │   ├── styles/                    # Scoped stylesheets
│   │   └── utils/                     # getErrorMessage helper
│   ├── package.json
│   └── vite.config.js
│
├── rajbhog-backend/
│   ├── src/main/java/com/rajbhog/
│   │   ├── bootstrap/                 # Admin bootstrap
│   │   ├── config/                    # SecurityConfig, CorsConfig, RazorpayConfig
│   │   ├── controller/                # Public, User, Notification & Admin controllers
│   │   ├── dto/                       # Request & Response DTOs
│   │   ├── entity/                    # JPA Entities
│   │   ├── enums/                     # OrderStatus, PaymentMethod, PaymentStatus, Role, etc.
│   │   ├── exception/                 # GlobalExceptionHandler & custom exceptions
│   │   ├── repository/                # Spring Data JPA repositories
│   │   ├── security/                  # JwtAuthFilter & token utilities
│   │   └── service/impl/              # Orders, Payments, Invoices, Packing Receipts, Email, Notifications, Settings
│   ├── src/main/resources/
│   │   ├── email/                     # Dark-mode-safe HTML email templates
│   │   ├── static/invoice/            # Invoice seal & signature images
│   │   ├── application.yml
│   │   ├── application-dev.yml
│   │   └── application-prod.yml
│   ├── Dockerfile
│   ├── pom.xml
│   └── mvnw
└── README.md
```

---

## Key Workflows & Architecture

### 1. Payment-First Online Checkout
- **COD / Full Wallet:** Calls `POST /api/orders` → for COD calls `POST /api/payments/{orderNumber}` (`PLACED`), sends confirmation email + tax invoice PDF.
- **Online (`UPI` / `CARD` / `NET_BANKING`):**
  1. `POST /api/payments/razorpay/initiate` validates cart, address/radius, stock, coupon, and wallet read-only and creates a Razorpay order.
  2. If the user dismisses the Razorpay modal or payment fails, **no order is created** and a clear toaster message explains that the cart is safe.
  3. On payment success, `POST /api/payments/razorpay/verify-and-place` verifies the HMAC signature, guards idempotency, creates the order transactionally, confirms paid amount matches Razorpay, marks `PAID` + `CONFIRMED`, records coupon usage, and emails the confirmation + invoice PDF.

### 2. Order, Payment & Wallet Synchronization
- `Order`, `Payment`, and `Wallet` updates stay synchronized across:
  - **Mark Paid:** `PATCH /api/admin/payments/order/{orderNumber}` (or `PUT /api/admin/orders/{orderNumber}/payment`) — only advances `PLACED → CONFIRMED`, never downgrades `PACKED`/`OUT_FOR_DELIVERY`/`DELIVERED`, and blocks cancelled orders.
  - **Cancel (User):** Instant wallet credit for `PAID` orders (10% fee if `CONFIRMED`) and marks both `Order` and `Payment` as `REFUNDED`.
  - **Return Approval (Admin):** Credits wallet once and marks both `Order` and `Payment` as `REFUNDED`.
  - **Refund (Admin):** Uses `order.refundAmount` when set (else `payment.amount`), prevents double refunds, and locks further transitions.

### 3. Invoices, Packing Slips & Emails
- **Tax Invoice PDF:** `GET /api/orders/{orderNumber}/invoice` (transactional DTO loading compatible with `open-in-view: false`), styled in Royal Maroon + Antique Gold with accurate calculated unit prices (`lineTotal / quantity`), `FREE` delivery display, seal & signature.
- **A6 Thermal Packing Slip:** `GET /api/admin/orders/{orderNumber}/receipt` — monochrome `100 × 150 mm` shipping label with inverted COD / PREPAID banner, extracted 6-digit PIN code, packer checklist, and Code-128 barcode.
- **Dark-Mode-Safe Emails:** `order-placed.html` and `order-delivered.html` use solid light high-contrast surfaces with `color-scheme: light only` so Gmail dark mode never inverts text into unreadable contrast, full-width HTTPS banner images served from `public/email/`, matching 4-column item tables, and attached invoice PDFs for both confirmation and delivery.

### 4. Real-Time Notifications (SSE)
- Header-authenticated streaming via `GET /api/notifications/stream` with 25-second heartbeats and exponential backoff reconnection on the frontend.
- Persists notifications in the database with unread count, mark-read, mark-all-read, and delete endpoints.

### 5. Unified Error Handling
- `GlobalExceptionHandler` maps `OrderException`, `CouponException`, `DeliveryNotAvailableException`, `ResourceNotFoundException`, `ApiException`, validation errors, access denied, and conflicts to consistent `{ success: false, message }` JSON responses.
- Frontend `src/utils/getErrorMessage.js` + Axios interceptors extract readable messages (including `Blob` JSON errors, timeouts, and offline states) and display them directly in toasters.

---

## Environment Variables

### Backend (`application-prod.yml` / hosting env)
```env
DB_URL=
DB_USERNAME=
DB_PASSWORD=
JWT_SECRET=
BREVO_API_KEY=
BREVO_SENDER_EMAIL=
BREVO_SENDER_NAME=RAJBHOG
ADMIN_EMAIL=
RAZORPAY_KEY=
RAZORPAY_SECRET=
APP_FRONTEND_URL=https://rajbhog-store.netlify.app
```

### Frontend (`rajbhog-frontend/.env`)
```env
VITE_API_BASE_URL=https://rajbhog-backend.onrender.com
```

---

## Local Setup

### 1. Clone the Repository
```bash
git clone https://github.com/Saurabhh0000/RajBhog.git
cd RajBhog
```

### 2. Run Backend (`http://localhost:8080`)
```bash
cd rajbhog-backend
./mvnw clean compile
./mvnw spring-boot:run
```
> Requires **Java 17**. On macOS with multiple JDKs installed, set `JAVA_HOME` to your JDK 17 installation before running Maven.

### 3. Run Frontend (`http://localhost:5173`)
```bash
cd rajbhog-frontend
npm install
npm run dev
```

### 4. Build & Lint Frontend
```bash
cd rajbhog-frontend
npm run lint
npm run build
```

---

## Docker Support

```bash
cd rajbhog-backend
docker build -t rajbhog-backend .
docker run -p 8080:8080 rajbhog-backend
```

---

## Core Database Entities

`User` · `UserAddress` · `UserPhone` · `OTPVerification` · `Category` · `Product` · `ProductVariant` · `Cart` · `CartItem` · `Order` · `OrderItem` · `Payment` · `Wallet` · `WalletTransaction` · `Coupon` · `CouponUsage` · `Review` · `Contact` · `Notification` · `StoreSetting`

---

## Developer

**Saurabh Keshri** — Full Stack Java Developer
- GitHub: https://github.com/Saurabhh0000

---

## License

Developed for educational, portfolio, and neighbourhood store operations.

**RAJBHOG** — *"जो भी खाए, दोस्त बन जाए"*
