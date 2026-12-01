// Read-only: break down the cash box from all data in Firestore.
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore();
(async () => {
  const [prods, costs, orders] = await Promise.all([db.collection("products").get(), db.collection("costs").get(), db.collection("orders").get()]);
  const name = {}; prods.forEach(d => name[d.id] = d.data().name);
  let spent = 0, fin = {};
  costs.forEach(d => { if (d.id === "_finance") { fin = d.data(); return; }
    const l = d.data().purchases || [], s = l.reduce((a, x) => a + (+x.packPrice || 0) * (+x.packs || 1), 0); spent += s;
    console.log(`PUR ${name[d.id] || "(deleted product " + d.id + ")"}: ${s} | ${l.map(x => `${x.date} ${x.packs || 1}x${x.packPrice} (${x.units}/box)`).join(" ; ")}${(d.data().adjustments||[]).length ? " adj:" + JSON.stringify(d.data().adjustments) : ""}`); });
  const st = {}; let sales = 0;
  orders.forEach(d => { const o = d.data(); st[o.status] = (st[o.status] || 0) + (o.total || 0); if (o.status === "done") sales += o.total || 0;
    console.log(`ORD ${o.status} ${o.inPerson ? "shop" : "deliv"} ${o.total} ${o.name} ${(o.createdAt && o.createdAt.toDate ? o.createdAt.toDate().toISOString() : "")}`); });
  const exp = (fin.expenses || []).reduce((a, x) => a + (+x.amount || 0), 0);
  console.log("EXP", JSON.stringify(fin.expenses || []));
  console.log(`SUM capital=${fin.capital} setAt=${fin.capitalSetAt} archivedSpent=${fin.archivedSpent || 0} purchases=${spent} salesDone=${sales} byStatus=${JSON.stringify(st)} expenses=${exp}`);
  console.log(`CASH = ${fin.capital || 0} + ${sales} - ${spent + (+fin.archivedSpent || 0)} - ${exp} = ${(fin.capital || 0) + sales - spent - (+fin.archivedSpent || 0) - exp}`);
})().catch(e => { console.error("FAILED", e.message); process.exit(1); });
