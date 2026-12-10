// One-time helper: marks the teacher's login with a protected "admin" flag that the database rules can trust.
// Usage (README, Part E, "Stronger teacher login"):
//   npm i firebase-admin
//   node tools/set-admin-claim.js path/to/serviceAccountKey.json teacher@example.com
// Afterwards DELETE the key file: it can do anything in your Firebase project.
const path = require("path");
const admin = require("firebase-admin");
const [, , keyFile, email] = process.argv;
if (!keyFile || !email) { console.error("Usage: node tools/set-admin-claim.js <serviceAccountKey.json> <teacher e-mail>"); process.exit(1); }
admin.initializeApp({ credential: admin.credential.cert(require(path.resolve(keyFile))) });
admin.auth().getUserByEmail(email)
  .then(u => admin.auth().setCustomUserClaims(u.uid, { admin: true }).then(() => console.log("Done: " + email + " now has the admin flag. Log out and log in again in the app.")))
  .catch(e => { console.error("Failed:", e.message); process.exit(1); })
  .then(() => process.exit(0));
