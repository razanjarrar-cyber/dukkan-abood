// One-off stock reconciliation: stock = purchased units - units in orders that took stock (out for delivery or delivered).
// Products with no purchase history are reported and left unchanged.
// Usage: node reconcile-stock.js [--apply]
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore();
const apply = process.argv.includes("--apply");
(async () => {
  const [prods, costs, orders] = await Promise.all([db.collection("products").get(), db.collection("costs").get(), db.collection("orders").get()]);
  const cost = {}; costs.forEach(d => cost[d.id] = d.data());
  const sold = {};
  const byStatus = {};
  orders.forEach(d => { const o = d.data(); byStatus[o.status] = (byStatus[o.status] || 0) + 1;
    if (!(o.stockOut !== undefined ? o.stockOut : o.status === "done")) return; // stock taken (out for delivery or delivered)
    for (const it of o.items || []) sold[it.id] = (sold[it.id] || 0) + (+it.qty || 0); });
  console.log("orders by status:", JSON.stringify(byStatus));
  const batch = db.batch(); let changes = 0;
  prods.forEach(d => { const p = d.data(), c = cost[d.id] || {}, list = c.purchases || [];
    const bought = list.reduce((a, x) => a + (+x.units || 0) * (+x.packs || 1), 0), s = sold[d.id] || 0;
    const detail = list.map(x => `${x.date}:${x.packs || 1}x${x.units}@${x.packPrice}`).join(" | ");
    if (!list.length) { console.log(`SKIP  ${p.name} [${d.id}] stock=${p.stock} sold=${s} (no purchases recorded)`); return; }
    // A double-tapped save could record the same purchase twice while stock counted it once.
    // If dropping same-day identical entries makes the numbers agree with the current stock, drop them.
    const seen = new Set(), uniq = list.filter(x => { const k = [x.date, x.units, x.packPrice, x.packs || 1].join("|"); if (seen.has(k)) return false; seen.add(k); return true; });
    const uBought = uniq.reduce((a, x) => a + (+x.units || 0) * (+x.packs || 1), 0);
    if (uniq.length < list.length && uBought - s === (p.stock || 0)) {
      console.log(`DEDUP ${p.name} [${d.id}] stock=${p.stock} sold=${s}: dropping ${list.length - uniq.length} duplicate purchase(s), stock stays ${p.stock}  was: ${detail}`);
      changes++; batch.set(db.collection("costs").doc(d.id), { ...c, purchases: uniq }); return; }
    const want = Math.max(0, bought - s);
    console.log(`${want === (p.stock || 0) ? "OK   " : "FIX  "} ${p.name} [${d.id}] stock=${p.stock} bought=${bought} sold=${s} -> ${want}${bought - s < 0 ? " (sold more than bought!)" : ""}  purchases: ${detail}`);
    if (want !== (p.stock || 0)) { changes++; batch.update(d.ref, { stock: want }); } });
  if (apply && changes) { await batch.commit(); console.log(`APPLIED ${changes} changes`); }
  else console.log(apply ? "nothing to change" : `DRY RUN: ${changes} would change`);
})().catch(e => { console.error("FAILED", e.message); process.exit(1); });
