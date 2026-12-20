const {test} = require("node:test");
const assert = require("node:assert/strict");
const I = require("../src/inventory");
const W = require("../src/xlsx");
const sample = {barcode:"00001",name:"Filter",location:"A-1",quantity:4};
test("preserves leading zeros and trims input", () => {
  assert.deepEqual(I.normalize({...sample,barcode:" 00001 "}),sample);
});
test("validates nonnegative whole quantities and required fields", () => {
  for (const quantity of [-1,1.5,"","abc",Infinity,1000000000]) assert.throws(() => I.normalize({...sample,quantity}));
  assert.throws(() => I.normalize({...sample,name:" "}));
  assert.throws(() => I.normalize({...sample,barcode:""}));
  assert.equal(I.normalize({...sample,quantity:"0"}).quantity,0);
});
test("adds, updates and removes records without mutating original array", () => {
  const original = [];
  const added = I.upsert(original,sample);
  assert.equal(original.length,0);
  assert.throws(() => I.upsert(added,sample),/already exists/);
  const updated = I.upsert(added,{...sample,quantity:8},"00001");
  assert.equal(updated[0].quantity,8);
  assert.equal(added[0].quantity,4);
  assert.deepEqual(I.remove(updated,"00001"),[]);
});
test("rejects duplicate barcode during modification", () => {
  const items = [sample,{...sample,barcode:"00002"}];
  assert.throws(() => I.upsert(items,{...sample,barcode:"00002"},"00001"));
});
test("finds barcode, part name and location, filters stock status", () => {
  const data = I.demo();
  assert.equal(I.search(data,"0001001001")[0].name,"Cabin air filter");
  assert.equal(I.search(data,"CABIN A-01").length,1);
  assert.equal(I.search(data,"","low").length,2);
  assert.equal(I.search(data,"","out").length,1);
  assert.equal(I.search(data,"","in").length,3);
  assert.deepEqual(I.stats(data),{items:6,units:75,low:2,out:1});
});
test("round trips backup and rejects invalid/duplicate contents", () => {
  assert.deepEqual(I.parseBackup(I.serialize([sample])),[sample]);
  assert.throws(() => I.parseBackup('{"version":2,"items":[]}'));
  assert.throws(() => I.parseBackup(I.serialize([sample,sample])));
});
test("creates a ZIP-formatted XLSX with appropriate signatures", () => {
  const bytes = W.create([sample]);
  assert.deepEqual(Array.from(bytes.slice(0,4)),[80,75,3,4]);
  assert.deepEqual(Array.from(bytes.slice(-22,-18)),[80,75,5,6]);
  assert.equal(W.crc32(new TextEncoder().encode("123456789")),0xcbf43926);
});
