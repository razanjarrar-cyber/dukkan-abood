// One-off: remove "مشتريات بضاعة" expenses that exactly repeat that day's recorded purchases (they were counted twice in the cash box).
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore(), apply = process.argv.includes("--apply");
(async () => {
  const costs = await db.collection("costs").get(); const byDay = {}; let fin = null, ref = null;
  costs.forEach(d => { if (d.id === "_finance") { fin = d.data(); ref = d.ref; return; }
    (d.data().purchases || []).forEach(x => byDay[x.date] = (byDay[x.date] || 0) + (+x.packPrice || 0) * (+x.packs || 1)); });
  const ex = fin.expenses || [], keep = ex.filter(x => !(/مشتريات/.test(x.desc || "") && Math.abs((byDay[x.date] || 0) - (+x.amount || 0)) < 0.01));
  console.log("BEFORE", JSON.stringify(ex)); console.log("AFTER", JSON.stringify(keep)); console.log("purchases by day", JSON.stringify(byDay));
  if (apply && keep.length !== ex.length) { await ref.update({ expenses: keep, removedExpenses: [...(fin.removedExpenses || []), ...ex.filter(x => !keep.includes(x))] }); console.log("APPLIED"); }
})().catch(e => { console.error("FAILED", e.message); process.exit(1); });
