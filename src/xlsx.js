/* Minimal dependency-free Office Open XML workbook writer (stored ZIP). */
(function (root, factory) {
  const api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  else root.Workbook = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const encoder = new TextEncoder();
  const xml = value => String(value).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, "").replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");
  function crc32(bytes) {
    let crc = 0xffffffff;
    for (const byte of bytes) {
      crc ^= byte;
      for (let i = 0; i < 8; i++) crc = (crc >>> 1) ^ (0xedb88320 & -(crc & 1));
    }
    return (crc ^ 0xffffffff) >>> 0;
  }
  function zip(files) {
    const chunks = [], central = [];
    let offset = 0, centralSize = 0;
    for (const [name, contents] of Object.entries(files)) {
      const filename = encoder.encode(name), data = encoder.encode(contents), crc = crc32(data);
      const local = new Uint8Array(30 + filename.length), l = new DataView(local.buffer);
      l.setUint32(0,0x04034b50,true); l.setUint16(4,20,true); l.setUint16(6,0x800,true);
      l.setUint16(12,0x21,true); l.setUint32(14,crc,true); l.setUint32(18,data.length,true); l.setUint32(22,data.length,true);
      l.setUint16(26,filename.length,true); local.set(filename,30);
      const entry = new Uint8Array(46 + filename.length), e = new DataView(entry.buffer);
      e.setUint32(0,0x02014b50,true); e.setUint16(4,20,true); e.setUint16(6,20,true); e.setUint16(8,0x800,true);
      e.setUint16(14,0x21,true); e.setUint32(16,crc,true); e.setUint32(20,data.length,true); e.setUint32(24,data.length,true);
      e.setUint16(28,filename.length,true); e.setUint32(42,offset,true); entry.set(filename,46);
      chunks.push(local,data); central.push(entry); offset += local.length + data.length; centralSize += entry.length;
    }
    const end = new Uint8Array(22), d = new DataView(end.buffer);
    d.setUint32(0,0x06054b50,true); d.setUint16(8,central.length,true); d.setUint16(10,central.length,true);
    d.setUint32(12,centralSize,true); d.setUint32(16,offset,true);
    const output = new Uint8Array(offset + centralSize + end.length);
    let position = 0;
    for (const chunk of [...chunks,...central,end]) { output.set(chunk,position); position += chunk.length; }
    return output;
  }
  function create(items) {
    const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
    const ns = "http://schemas.openxmlformats.org/spreadsheetml/2006/main";
    const rel = "http://schemas.openxmlformats.org/officeDocument/2006/relationships";
    const rows = [["Barcode","Part name","Location","Quantity"], ...items.map(x => [x.barcode,x.name,x.location,x.quantity])];
    const sheetRows = rows.map((row,i) => '<row r="'+(i+1)+'">'+row.map((v,j) => {
      const cell = String.fromCharCode(65+j)+(i+1);
      return typeof v === "number" ? '<c r="'+cell+'"><v>'+v+'</v></c>' : '<c r="'+cell+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>';
    }).join("")+'</row>').join("");
    return zip({
      "[Content_Types].xml": declaration+'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      "_rels/.rels": declaration+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      "xl/workbook.xml": declaration+'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets><sheet name="Inventory" sheetId="1" r:id="rId1"/></sheets></workbook>',
      "xl/_rels/workbook.xml.rels": declaration+'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="'+rel+'/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      "xl/worksheets/sheet1.xml": declaration+'<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="1" width="22" customWidth="1"/><col min="2" max="2" width="38" customWidth="1"/><col min="3" max="4" width="15" customWidth="1"/></cols><sheetData>'+sheetRows+'</sheetData><autoFilter ref="A1:D'+rows.length+'"/></worksheet>'
    });
  }
  return {create, crc32};
});
