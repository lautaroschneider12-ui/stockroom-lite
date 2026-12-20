# Stockroom Lite

Stockroom Lite is a lightweight, local-first inventory manager for small shops, workshops and independent teams. It bridges the gap between manual spreadsheets and complex inventory platforms by offering barcode-driven stock management without an account, a backend or paid dependencies.

## Features

- Register, edit and delete spare parts with unique barcodes, names, storage locations and quantities.
- Scan existing barcodes to edit stock or scan new codes to create a record. Supports USB scanners configured as keyboard devices with an Enter suffix.
- Search by barcode, part name or location, and filter by stock status.
- View totals, low-stock alerts (1–5 units), and out-of-stock items.
- Export all inventory records as a genuine Excel `.xlsx` workbook, with barcodes stored as text to preserve leading zeros.
- Save and restore JSON backups; browser storage retains inventory between sessions when available.
- Load an optional fictional demo dataset; no private business data is included.

## Quick start

1. Download or clone the repository.
2. In the project directory, start a local server:

   ```sh
   python3 -m http.server 8000 --bind 127.0.0.1
   ```

   On Windows, replace `python3` with `py` if needed.
3. Open <http://127.0.0.1:8000> in a current Chrome, Edge or Firefox browser.
4. Select **Add item**, or select **Load demo data** to explore the app with fictional records.

The app can also be opened directly via `index.html`, but browser restrictions on local file storage vary. The local server is recommended for reliable persistence. No external JavaScript libraries, package installation or internet connection are required after downloading the files.

## Barcode scanners

Connect a scanner that acts as a keyboard (USB HID keyboard mode). Focus the **Scan a barcode** field, scan a barcode, and press Enter if the scanner does not append it automatically. If the exact barcode is found, its record opens for editing; otherwise the add-item form opens with the code filled in.

The application does not interface directly with device firmware and does not guarantee that a particular scanner can read codes displayed on a screen. It does not currently implement camera-based barcode scanning.

## Data and privacy

Data is stored locally in the browser's `localStorage` for the current origin. No information is intentionally sent to a remote service. The optional demo contains only invented item names, locations, codes and quantities.

Use **Save backup** regularly: clearing browser data, changing devices, using another browser or visiting the app at a different origin can make saved records unavailable. Importing a JSON backup or loading demo data replaces the existing inventory after confirmation. Excel export includes all records, regardless of active filters.

This application is designed for single-user inventory tracking. It does not provide authentication, access control, multi-user synchronization, transaction history, or enterprise-grade backup guarantees. Do not use it as the sole authoritative record for critical inventory.

## Project structure

```
index.html                 Application interface
src/app.js                 Browser interactions and persistence
src/inventory.js           Validation, search and inventory operations
src/xlsx.js                Dependency-free Excel workbook writer
src/styles.css             Responsive visual design
tests/inventory.test.js    Inventory and export tests
tests/check_workbook.py     ZIP and workbook XML verification
.github/workflows/test.yml  Automated test workflow
```

## Development and testing

Requires Node.js 20+ and Python 3. No installation of project dependencies is needed.

```sh
npm test
python3 tests/check_workbook.py
```

The GitHub Actions workflow runs both test suites on pushes and pull requests.

## Contributing

Issues and pull requests are welcome. Describe the problem, the proposed change, and how it was tested. Use fictional or anonymized sample records only. Please do not include production inventory data, credentials or personal information in issues or examples.

## Project status

This is an initial functional prototype. Its intended audience is small organizations that need a simple, accessible inventory tool. Adoption figures, download totals, and dependent projects have not been established. Planned improvements include item movement history, optional CSV import and configurable low-stock thresholds.

## License

Released under the MIT License. See [LICENSE](LICENSE).
