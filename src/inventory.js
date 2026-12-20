/* Inventory business rules, shared by the browser and Node tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Inventory = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const STORAGE_KEY = "stockroom-lite.inventory.v1";
  function clean(value, max, label, required = false) {
    const result = String(value ?? "").trim();
    if (required && !result) throw new Error(label + " is required.");
    if (result.length > max) throw new Error(label + " must be at most " + max + " characters.");
    if (/[\u0000-\u001f\u007f]/.test(result)) throw new Error(label + " contains an invalid character.");
    return result;
  }
  function normalize(raw) {
    const quantity = typeof raw.quantity === "number" ? raw.quantity : /^\d+$/.test(String(raw.quantity).trim()) ? Number(raw.quantity) : NaN;
    if (!Number.isSafeInteger(quantity) || quantity < 0 || quantity > 999999999) throw new Error("Quantity must be a whole number from 0 to 999,999,999.");
    return {
      barcode: clean(raw.barcode, 100, "Barcode", true),
      name: clean(raw.name, 160, "Part name", true),
      location: clean(raw.location, 60, "Location"),
      quantity
    };
  }
  function upsert(items, raw, originalBarcode = null) {
    const item = normalize(raw);
    if (items.some(x => x.barcode === item.barcode && x.barcode !== originalBarcode)) throw new Error("This barcode already exists.");
    if (originalBarcode !== null && !items.some(x => x.barcode === originalBarcode)) throw new Error("The original item no longer exists.");
    return originalBarcode === null ? [...items, item] : items.map(x => x.barcode === originalBarcode ? item : x);
  }
  function remove(items, barcode) {
    return items.filter(x => x.barcode !== barcode);
  }
  function search(items, query, status = "all") {
    const terms = String(query ?? "").toLowerCase().trim().split(/\s+/).filter(Boolean);
    return items.filter(x => {
      const haystack = [x.barcode, x.name, x.location].join(" ").toLowerCase();
      const matches = terms.every(term => haystack.includes(term));
      return matches && (status === "all" || (status === "out" && x.quantity === 0) ||
        (status === "low" && x.quantity > 0 && x.quantity <= 5) ||
        (status === "in" && x.quantity > 5));
    });
  }
  function stats(items) {
    return {items: items.length, units: items.reduce((sum, x) => sum + x.quantity, 0),
      low: items.filter(x => x.quantity > 0 && x.quantity <= 5).length,
      out: items.filter(x => x.quantity === 0).length};
  }
  function parseBackup(text) {
    const data = JSON.parse(text);
    if (!data || data.version !== 1 || !Array.isArray(data.items)) throw new Error("Invalid Stockroom Lite backup.");
    const seen = new Set();
    return data.items.map(raw => {
      const item = normalize(raw);
      if (seen.has(item.barcode)) throw new Error("Backup contains duplicate barcodes.");
      seen.add(item.barcode);
      return item;
    });
  }
  function serialize(items) {
    return JSON.stringify({version: 1, items}, null, 2);
  }
  function demo() {
    return [
      {barcode:"0001001001",name:"Cabin air filter",location:"A-01",quantity:12},
      {barcode:"0001001002",name:"Oil drain washer",location:"A-02",quantity:38},
      {barcode:"0001001003",name:"Wiper blade",location:"B-01",quantity:4},
      {barcode:"0001001004",name:"Universal fuse kit",location:"B-03",quantity:0},
      {barcode:"0001001005",name:"Hose clamp",location:"C-02",quantity:18},
      {barcode:"0001001006",name:"Rubber grommet",location:"C-04",quantity:3}
    ];
  }
  return {STORAGE_KEY, normalize, upsert, remove, search, stats, parseBackup, serialize, demo};
});
