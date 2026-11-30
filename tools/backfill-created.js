// One-off: give products made before createdAt existed a createdAt from their first purchase date.
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore(), apply = process.argv.includes("--apply");
(async () => {
  const [prods, costs] = await Promise.all([db.collection("products").get(), db.collection("costs").get()]);
  const cost = {}; costs.forEach(d => cost[d.id] = d.data());
  const b = db.batch(); let n = 0;
  prods.forEach(d => { const p = d.data(); if (p.createdAt) return;
    const dates = ((cost[d.id] || {}).purchases || []).map(x => x.date).filter(Boolean).sort();
    const t = dates.length ? new Date(dates[0] + "T12:00:00Z").getTime() : 0;
    console.log(p.name, dates[0] || "(no purchases)", t); b.update(d.ref, { createdAt: t }); n++; });
  if (apply && n) await b.commit(); console.log(apply ? "APPLIED" : "DRY", n);
})().catch(e => { console.error("FAILED", e.message); process.exit(1); });
