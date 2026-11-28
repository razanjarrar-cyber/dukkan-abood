// One-off: stock now leaves the shelf when an order goes out for delivery.
// Orders already "out" from before that change still hold their stock, so take it now and mark them.
// Usage: node migrate-out-orders.js [--apply]
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore();
const apply = process.argv.includes("--apply");
(async () => {
  const outs = await db.collection("orders").where("status", "==", "out").get();
  for (const d of outs.docs) {
    await db.runTransaction(async tx => {
      const o = (await tx.get(d.ref)).data();
      if (o.status !== "out" || o.stockOut !== undefined) return console.log(`skip ${d.id} (status=${o.status}, stockOut=${o.stockOut})`);
      const items = o.items || [], prods = await Promise.all(items.map(it => tx.get(db.collection("products").doc(it.id))));
      prods.forEach((p, i) => { if (!p.exists) return; const s = p.data().stock || 0, n = Math.max(0, s - items[i].qty);
        console.log(`order ${d.id} (${o.name}): ${p.data().name} ${s} -> ${n}`); if (apply) tx.update(p.ref, { stock: n }); });
      if (apply) tx.update(d.ref, { stockOut: true });
    });
  }
  console.log(apply ? "APPLIED" : "DRY RUN", outs.size, "out orders");
})().catch(e => { console.error("FAILED", e.message); process.exit(1); });
