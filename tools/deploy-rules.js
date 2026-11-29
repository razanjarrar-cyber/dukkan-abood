// Publish firestore.rules with the Admin SDK (the hosting deploy can't publish rules).
const admin = require("firebase-admin"), fs = require("fs");
admin.initializeApp({ projectId: "dukkan-abood" });
(async () => {
  const src = fs.readFileSync(__dirname + "/../firestore.rules", "utf8");
  const r = await admin.securityRules().releaseFirestoreRulesetFromSource(src);
  console.log("RELEASED", r.name, r.createTime);
})().catch(e => { console.error("FAILED", e.code || "", e.message); process.exit(1); });
