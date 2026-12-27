// Sends a push notification to shoppers when new products or new offers appear.
// Runs every few minutes from .github/workflows/push-notify.yml.
// State (what was already announced) lives in meta/push, which clients can't read.
// Usage: node push-notify.js [--dry] [--probe]
const admin = require("firebase-admin");
admin.initializeApp({ projectId: "dukkan-abood" });
const db = admin.firestore(), fcm = admin.messaging();
const dry = process.argv.includes("--dry");
const today = new Date(Date.now() + 2 * 3600e3).toISOString().slice(0, 10); // Palestine time, close enough for offer end dates
const offerOn = p => p.offer && (p.offer.free || +p.offer.price > 0) && (!p.offer.until || p.offer.until >= today);
const money = n => (Math.round(+n * 100) / 100) + " ₪";

async function send(tokens, data) {
  const dead = [];
  for (let i = 0; i < tokens.length; i += 500) {
    const chunk = tokens.slice(i, i + 500);
    const r = await fcm.sendEachForMulticast({ tokens: chunk.map(t => t.token), data,
      webpush: { headers: { Urgency: "high", TTL: String(3 * 86400) } } });
    r.responses.forEach((x, k) => { if (!x.success) { const c = x.error && x.error.code;
      console.log("fail", chunk[k].id, c);
      if (/not-registered|invalid-registration-token|invalid-argument/.test(c || "")) dead.push(chunk[k].id); } });
    console.log(`sent ${r.successCount}/${chunk.length}`);
  }
  for (const id of dead) await db.collection("pushTokens").doc(id).delete();
}

(async () => {
  if (process.argv.includes("--probe")) { // check that FCM works for this project
    try { await fcm.send({ token: "fake-token-for-probe", data: { a: "b" } }, true); console.log("PROBE ok?"); }
    catch (e) { console.log("PROBE", e.code, e.message); }
    return;
  }
  const [prods, stateDoc, toks] = await Promise.all([db.collection("products").get(), db.collection("meta").doc("push").get(), db.collection("pushTokens").get()]);
  const list = prods.docs.map(d => ({ id: d.id, ...d.data() })).filter(p => p.active !== false);
  const offerKey = p => `${p.id}:${p.offer.price}:${p.offer.until || ""}`;
  const nowProducts = list.map(p => p.id), nowOffers = list.filter(offerOn).map(offerKey);
  if (!stateDoc.exists) { console.log("first run, remembering current products and offers");
    if (!dry) await stateDoc.ref.set({ products: nowProducts, offers: nowOffers }); return; }
  const st = stateDoc.data(), known = new Set(st.products || []), knownOffers = new Set(st.offers || []);
  const fresh = list.filter(p => !known.has(p.id));
  const offers = list.filter(p => offerOn(p) && !knownOffers.has(offerKey(p)) && !fresh.includes(p));
  // Back in stock: restockedAt (set by the admin app when stock goes from 0 to more) newer than what we announced.
  const seenRestock = st.restock || null, nowRestock = {};
  list.forEach(p => { if (p.restockedAt) nowRestock[p.id] = p.restockedAt; });
  const back = seenRestock ? list.filter(p => (p.stock || 0) > 0 && p.restockedAt && p.restockedAt > (seenRestock[p.id] || 0) && !fresh.includes(p) && !offers.includes(p)) : [];
  const tokens = toks.docs.map(d => ({ id: d.id, token: d.data().token })).filter(t => t.token);
  console.log(`products=${list.length} new=${fresh.length} newOffers=${offers.length} back=${back.length} tokens=${tokens.length}`);
  const msgs = [];
  if (fresh.length) msgs.push({ tag: "new-products",
    title: fresh.length === 1 ? `🆕 جديد بدكان عبود: ${fresh[0].name}` : `🆕 نزل ${fresh.length} أصناف جديدة بدكان عبود`,
    body: fresh.length === 1 ? (fresh[0].desc || "تعال شوفه بالدكان").slice(0, 120) : fresh.map(p => p.name).join("، ").slice(0, 160) });
  if (offers.length) msgs.push({ tag: "offers",
    title: offers.length === 1 ? `🔥 عرض بدكان عبود: ${offers[0].name}` : `🔥 ${offers.length} عروض جديدة بدكان عبود`,
    body: offers.map(p => p.offer.free ? `${p.name}: حبة مجاناً مع أي طلب` : `${p.name}: ${money(p.offer.price)} بدل ${money(p.price)}`).join("، ").slice(0, 160) });
  if (back.length) msgs.push({ tag: "back-in-stock",
    title: back.length === 1 ? `🔄 رجع لدكان عبود: ${back[0].name}` : `🔄 رجعوا لدكان عبود: ${back.length} أصناف`,
    body: back.length === 1 ? "رجع متوفر، الحق حالك قبل ما يخلص" : back.map(p => p.name).join("، ").slice(0, 160) });
  for (const m of msgs) { console.log("MSG", m.title, "|", m.body); if (!dry && tokens.length) await send(tokens, { ...m, url: "./" }); }
  if (!dry && (fresh.length || offers.length || back.length || !seenRestock || (st.products || []).length !== nowProducts.length))
    await stateDoc.ref.set({ products: [...new Set([...known, ...nowProducts])], offers: [...new Set([...knownOffers, ...nowOffers])].slice(-500), restock: { ...(seenRestock || {}), ...nowRestock } });
})().catch(e => { console.error("FAILED", e.code || "", e.message); process.exit(1); });
