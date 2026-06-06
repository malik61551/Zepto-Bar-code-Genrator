# PO Barcode Sticker Generator

A modern, production-ready web application designed to generate printable A4 barcode stickers from uploaded Excel or CSV data. Perfect for supply chain, logistics, and warehouse operations.

## Key Features
- **File Upload**: Drag and drop Excel (.xlsx, .xls) and CSV files.
- **Dynamic Serial Numbering**: Automatically expands rows based on "Box Quantity" and formats serial indexes (e.g. `1/10` to `10/10` for a quantity of 10).
- **Barcode & QR Codes**: Supports EAN-13 barcodes (via JsBarcode) and custom QR Codes.
- **A4 Multi-page Pagination**: Auto-chunks layouts into 8 sticker sheets (2 columns x 4 rows) with customizable margins, gaps, and sizes.
- **Real-Time Data Validation**: Live warnings for missing barcode digits, invalid EAN checksums, empty PO fields, or blank items.
- **Company Logo Integration**: Upload your business logo to overlay on every printed label.
- **Operations Dashboard**: View quick statistics (total POs, stickers, products, sheets) and logs.
- **Print Preview Stage**: Live responsive layout with multi-level zoom (30% to 150%), pagination selectors, search filters, and PDF download options.
- **Light & Dark Mode**: Modern design system using premium glassmorphism styling.
- **Admin Upload History**: Re-load and reprint previous Excel upload jobs.

---

## Directory Structure

```
/bar-code
 ├── public/                   # Static browser assets
 │    └── placeholder-logo.svg # Default starter logo
 ├── server/                   # Express Backend
 │    ├── db.json              # Mock JSON datastore for history & templates
 │    ├── package.json         # CommonJS setting for node
 │    └── server.js            # API routing for saving templates & job logs
 ├── src/                      # React Frontend Source
 │    ├── components/          # Dashboard, FileUploader, StickerCard, etc.
 │    ├── utils/               # Excel parsing, EAN-13 check digit validators
 │    ├── App.jsx              # Main tab routing & offline fallbacks
 │    ├── index.css            # Stylesheet (light/dark variables, @media print)
 │    └── main.jsx             # Entry bootstrapper
 ├── package.json              # Root build manager
 ├── vite.config.js            # Bundler configurations
 ├── README.md                 # Documentation
 └── .gitignore
```

---

## Getting Started

### 1. Installation
Clone the repository, open a terminal in the root directory, and install dependencies:
```bash
npm install
```

### 2. Run in Development Mode
To run the full stack, you can launch the Express backend and the Vite server:

**Terminal 1 (Start React Frontend):**
```bash
npm run dev
```
By default, the client runs on [http://localhost:5173](http://localhost:5173).

**Terminal 2 (Start Express Backend):**
```bash
npm run server
```
By default, the API runs on [http://localhost:5000](http://localhost:5000).

*Note: The frontend is fully offline-resilient. If the Express server is offline, the React app will save all job uploads and custom templates locally in the browser's `localStorage`.*

### 3. Build for Production
To bundle the frontend into static assets:
```bash
npm run build
```
This generates a production folder named `dist/`. The Express backend is configured to serve this static folder automatically when run in a production environment.

---

## Excel & CSV Column Specifications
To successfully parse your files, make sure the sheet includes the following columns (headers are case-insensitive and allow variations like `qty`, `loc`, etc.):

| Standard Column | Accepted Synonyms | Example Value | Validation Rule |
| :--- | :--- | :--- | :--- |
| **PO Number** | PO, Purchase Order, PO#, po_number | PO-99214 | Required (Alerts if empty) |
| **Box Quantity** | Quantity, Qty, Box Qty, boxes | 12 | Positive integer (Defaults to 1 if invalid) |
| **Location** | Loc, Bin, Warehouse, loc_id | W14-A2 | Optional (Defaults to N/A) |
| **EAN Barcode** | Barcode, EAN, UPC, SKU, barcode number | 4006381333931 | 12 or 13 digits (EAN-13 auto-checksum check) |
| **Product Name**| Product, Item Name, Description | LED Desk Lamp | Optional (Defaults to Unknown Product) |

---

## Deployment Guides

### A. Deploying to GitHub Pages (Serverless Frontend)
Since the React frontend is fully capable of running without the Express backend, you can host the Sticker Generator on GitHub Pages for free.

1. **Configure Vite Base Path**:
   If your GitHub repository is named `po-stickers` (giving a URL of `https://<username>.github.io/po-stickers/`), open `vite.config.js` and add `base`:
   ```javascript
   export default defineConfig({
     plugins: [react()],
     base: '/po-stickers/' // Add this line
   })
   ```
2. **Install Deployment Helper**:
   ```bash
   npm install --save-dev gh-pages
   ```
3. **Add Scripts to `package.json`**:
   Add the following scripts to your root `package.json`:
   ```json
   "predeploy": "npm run build",
   "deploy": "gh-pages -d dist"
   ```
4. **Deploy**:
   ```bash
   npm run deploy
   ```

---

### B. Deploying to Vercel

#### Option 1: Frontend Only (Static Vite Build)
1. Install Vercel CLI: `npm install -g vercel`
2. Run `vercel` in the root directory.
3. Link project, select default settings. Vercel will auto-detect Vite and set the output directory to `dist`.

#### Option 2: Full Stack (Frontend + Express server)
To run both the server and client on Vercel, create a `vercel.json` in the root:
```json
{
  "version": 2,
  "builds": [
    { "src": "server/server.js", "use": "@vercel/node" },
    { "src": "package.json", "use": "@vercel/static-build", "config": { "distDir": "dist" } }
  ],
  "routes": [
    { "src": "/api/(.*)", "dest": "server/server.js" },
    { "src": "/(.*)", "dest": "/$1" }
  ]
}
```

---

### C. Deploying to Firebase Hosting
1. Install Firebase CLI:
   ```bash
   npm install -g firebase-tools
   ```
2. Log in and initialize:
   ```bash
   firebase login
   firebase init hosting
   ```
3. Setup parameters during configuration:
   - Select your project.
   - Set **public directory** to `dist` (since Vite bundles to `dist`).
   - Configure as a single-page app: **Yes**.
   - Overwrite existing `index.html`? **No**.
4. Compile and deploy:
   ```bash
   npm run build
   firebase deploy
   ```
