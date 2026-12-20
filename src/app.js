"use strict";
(function () {
  const I = window.Inventory;
  const $ = id => document.getElementById(id);
  let items = [], editing = null, storageReady = true;
  function notify(message, error = false) {
    $("notice").textContent = message;
    $("notice").classList.toggle("error-notice", error);
  }
  try {
    const saved = localStorage.getItem(I.STORAGE_KEY);
    items = saved ? I.parseBackup(saved) : [];
    localStorage.setItem(I.STORAGE_KEY, I.serialize(items));
  } catch {
    storageReady = false;
    notify("Browser storage is unavailable or damaged. Changes are temporary; save a backup before closing.", true);
  }
  function commit(next, message) {
    items = next;
    try {
      if (!storageReady) throw new Error("Storage unavailable");
      localStorage.setItem(I.STORAGE_KEY, I.serialize(items));
      notify(message);
    } catch {
      notify(message + " Browser storage could not be saved; export a backup before closing.", true);
    }
    render();
  }
  function visible() { return I.search(items, $("search").value, $("filter").value); }
  function cell(row, text, className = "") {
    const td = document.createElement("td"); td.textContent = text; td.className = className;
    row.appendChild(td); return td;
  }
  function action(parent, label, fn, cls = "") {
    const btn = document.createElement("button"); btn.type = "button"; btn.textContent = label;
    btn.className = cls; btn.addEventListener("click", fn); parent.appendChild(btn);
  }
  function render() {
    const s = I.stats(items), shown = visible();
    $("item-count").textContent = s.items.toLocaleString();
    $("unit-count").textContent = s.units.toLocaleString();
    $("low-count").textContent = s.low.toLocaleString();
    $("out-count").textContent = s.out.toLocaleString();
    $("record-count").textContent = shown.length + " of " + items.length + " items";
    $("rows").replaceChildren();
    $("empty").hidden = shown.length > 0;
    for (const item of shown) {
      const tr = document.createElement("tr");
      cell(tr, item.barcode); cell(tr, item.name); cell(tr, item.location || "—"); cell(tr, item.quantity.toLocaleString(), "number");
      const state = item.quantity === 0 ? ["Out of stock","out"] : item.quantity <= 5 ? ["Low stock","low"] : ["In stock","in"];
      const tag = document.createElement("span"); tag.textContent = state[0]; tag.className = "stock-label stock-" + state[1];
      cell(tr,"").appendChild(tag);
      const actions = document.createElement("div"); actions.className = "row-actions";
      action(actions,"Edit",() => openEditor(item));
      action(actions,"Delete",() => {
        if (window.confirm("Delete " + item.name + " (" + item.barcode + ")?")) commit(I.remove(items,item.barcode),"Item deleted.");
      },"delete");
      cell(tr,"").appendChild(actions); $("rows").appendChild(tr);
    }
  }
  function openEditor(item = null, code = "") {
    editing = item ? item.barcode : null;
    $("editor-title").textContent = item ? "Edit item" : "Add item";
    $("barcode").value = item ? item.barcode : code;
    $("name").value = item ? item.name : "";
    $("location").value = item ? item.location : "";
    $("quantity").value = item ? item.quantity : 0;
    $("form-error").textContent = "";
    $("editor").showModal();
    if (item) { $("quantity").focus(); $("quantity").select(); }
    else if (code) $("name").focus();
    else $("barcode").focus();
  }
  function download(bytes, mime, name) {
    const url = URL.createObjectURL(new Blob([bytes], {type:mime}));
    const link = document.createElement("a"); link.href = url; link.download = name;
    document.body.appendChild(link); link.click(); link.remove(); setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
  const dated = (base, ext) => base + "-" + new Date().toISOString().slice(0,10) + "." + ext;
  $("add").addEventListener("click",() => openEditor());
  $("close").addEventListener("click",() => $("editor").close());
  $("cancel").addEventListener("click",() => $("editor").close());
  $("editor-form").addEventListener("submit", e => {
    e.preventDefault();
    try {
      const next = I.upsert(items, {barcode:$("barcode").value, name:$("name").value, location:$("location").value, quantity:$("quantity").value}, editing);
      const message = editing === null ? "Item added." : "Item updated.";
      $("editor").close(); commit(next,message);
    } catch (error) { $("form-error").textContent = error.message; }
  });
  $("scan-form").addEventListener("submit", e => {
    e.preventDefault(); const code = $("scan-input").value.trim();
    if (!code) { $("scan-input").focus(); return; }
    const item = items.find(x => x.barcode === code);
    $("scan-input").value = ""; openEditor(item || null, code);
  });
  $("search").addEventListener("input",render);
  $("filter").addEventListener("change",render);
  $("export").addEventListener("click",() => {
    try {
      download(window.Workbook.create(items),"application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",dated("inventory","xlsx"));
      notify("Excel export prepared (" + items.length + " items, all stock records).");
    } catch (error) { notify("Export failed: " + error.message,true); }
  });
  $("download").addEventListener("click",() => download(I.serialize(items),"application/json",dated("inventory-backup","json")));
  $("demo").addEventListener("click",() => {
    if (items.length && !window.confirm("Replace your current inventory with fictional demo data? Save a backup first if needed.")) return;
    commit(I.demo(),"Fictional demo inventory loaded.");
  });
  $("import").addEventListener("click",() => $("backup-file").click());
  $("backup-file").addEventListener("change",async e => {
    const file = e.target.files[0]; e.target.value = "";
    if (!file) return;
    try {
      if (file.size > 20 * 1024 * 1024) throw new Error("Backup exceeds the 20 MB import limit.");
      const next = I.parseBackup(await file.text());
      if (window.confirm("Replace current inventory with " + next.length + " imported items?")) commit(next,"Backup imported.");
    } catch (error) { notify("Import failed: " + error.message,true); }
  });
  render();
})();
