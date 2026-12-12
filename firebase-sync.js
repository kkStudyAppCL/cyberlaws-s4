// Cloud features for KK Learning App - Cyber Law. Needs your own free Firebase project (README, Part E).
//   * Student registration, login and teacher approval
//   * Chapter content is stored in Firestore and is sent ONLY to approved students (or the teacher)
//   * Teacher panel: approvals, who is online now, total hits, chapter switches, content upload
// 1. Paste your Firebase web-app config below.  2. Put the teacher's e-mail (lower case) in ADMIN_EMAILS
//    and in firestore.rules (they must match).
const firebaseConfig = {
  apiKey: "AIzaSyDV5A1w0tplR_5FIf-RHnkAfKLgasdf44s",
  authDomain: "cyberlaws-s4.firebaseapp.com",
  projectId: "cyberlaws-s4",
  storageBucket: "cyberlaws-s4.firebasestorage.app",
  messagingSenderId: "919067551498",
  appId: "1:919067551498:web:551f1dce8836ee99363cf3"
};
const ADMIN_EMAILS = ["adminkkcampus@gmail.com"];
// Firebase App Check (README, Part E): makes the database answer only this website.
// Paste your reCAPTCHA v3 SITE key here (leave as is to switch App Check off).
const APPCHECK_SITE_KEY = "6Lca_0MuAAAAAFRcp53xeqEi-z6YxXyRZFR1rcZN";

const EXPIRED = "Your access period has ended. Contact Admin.";
const VERIFYFIRST = "Please verify your e-mail first: we have sent you the link again. Click it, then log in.";
const BLOCKED = "Either not registered or if registered registration is not approved by admin. Contact Admin";

if (firebaseConfig.apiKey.startsWith("PASTE")) {
  window.CLCloud = { configured: false };
  console.info("KK Learning App - Cyber Law: login is off (firebase-sync.js has no config yet).");
  document.dispatchEvent(new CustomEvent("cl-cloud-ready"));
} else {
  const V = "10.12.2";
  const { initializeApp } = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`);
  const A = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`);
  const F = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`);
  const app = initializeApp(firebaseConfig);
  if (!APPCHECK_SITE_KEY.startsWith("PASTE")) {
    try {
      const AC = await import(`https://www.gstatic.com/firebasejs/${V}/firebase-app-check.js`);
      if (location.hostname === "localhost") self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;   // for your own testing only
      AC.initializeAppCheck(app, { provider: new AC.ReCaptchaV3Provider(APPCHECK_SITE_KEY), isTokenAutoRefreshEnabled: true });
    } catch (e) { console.warn("App Check:", e.message); }
  }
  const auth = A.getAuth(app);
  // memory cache only: nothing is kept for offline use. Long polling is used on purpose: it is slower to start but is not
  // stopped by networks, proxies or browsers that block the streaming connection (a common cause of writes that never finish).
  let db;
  try { db = F.initializeFirestore(app, { experimentalForceLongPolling: true }); } catch (e) { db = F.getFirestore(app); }
  // a write that gets no answer must not hang for ever
  const within = (p, ms, what) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error("no answer from the database for " + what + " within " + Math.round(ms / 1000) + " seconds"), { code: "timeout" })), ms))]);
  const KEY = "cyberlaws-sem4-progress-v1";
  const authCbs = [], flagCbs = [];
  let status = { state: "init", notice: "", user: null, student: null, isAdmin: false };
  let verifyFailed = "", selfDeleting = false, accessUntil = 0, lastFlags = null, registering = false, watchers = [], beatTimer = null, progressHandler = null;

  const emit = () => authCbs.forEach(cb => cb(status));
  // Append-only activity log of the teacher's actions (integrity and accountability)
  const audit = (what, target) => F.addDoc(F.collection(db, "audit"), { who: (auth.currentUser && auth.currentUser.email) || "", what, target: target || "", ts: Date.now() }).catch(() => {});
  // One login at a time: a random code that stays in this browser identifies "this device"
  const deviceId = (() => { try { let d = localStorage.getItem("cl-device"); if (!d) { d = Array.from(crypto.getRandomValues(new Uint8Array(12))).map(b => b.toString(16).padStart(2, "0")).join(""); localStorage.setItem("cl-device", d); } return d; } catch (e) { return String(Math.random()); } })();
  const set = (s) => { status = Object.assign({ notice: "", user: null, student: null, isAdmin: false }, s); emit(); };
  const stopWatchers = () => {
    watchers.forEach(u => { try { u(); } catch (e) {} }); watchers = [];
    if (beatTimer) { clearInterval(beatTimer); beatTimer = null; }
    if (progressHandler) { document.removeEventListener("cl-progress", progressHandler); progressHandler = null; }
    lastFlags = null; accessUntil = 0;
  };
  const watchFlags = () => {
    watchers.push(F.onSnapshot(F.doc(db, "config", "chapters"), snap => {
      lastFlags = snap.exists() ? (snap.data().enabled || null) : null;
      flagCbs.forEach(cb => cb(lastFlags));
    }, err => console.warn("chapter switches:", err.message)));
  };

  async function countHit(user, student) {
    try {
      if (sessionStorage.getItem("cl-hit")) return;
      sessionStorage.setItem("cl-hit", String(Date.now()));
      await F.setDoc(F.doc(db, "stats", "hits"), { total: F.increment(1) }, { merge: true });
      await F.updateDoc(F.doc(db, "students", user.uid), { hits: F.increment(1), lastLogin: Date.now() });
    } catch (e) { console.warn("hit count:", e.message); }
  }
  function startPresence(user, student) {
    const since = Number(sessionStorage.getItem("cl-hit")) || Date.now();
    const beat = () => {
      if (accessUntil && Date.now() > accessUntil) { sessionStorage.setItem("cl-notice", EXPIRED); A.signOut(auth); return; }
      if (document.visibilityState === "hidden") return;
      F.setDoc(F.doc(db, "presence", user.uid), { name: student.name || "", email: user.email || "", since, ts: Date.now() }).catch(() => {});
    };
    beat(); beatTimer = setInterval(beat, 45000);
    document.addEventListener("visibilitychange", beat);
  }

  A.onAuthStateChanged(auth, async user => {
    if (registering) return;
    stopWatchers();
    if (!user) { set({ state: "out", notice: sessionStorage.getItem("cl-notice") || "" }); sessionStorage.removeItem("cl-notice"); return; }
    const email = (user.email || "").toLowerCase();
    if (ADMIN_EMAILS.includes(email)) {
      set({ state: "admin", user, isAdmin: true });
      watchFlags();
      return;
    }
    if (location.hash === "#verify") { set({ state: "verify", user }); return; }   // student's own check page
    set({ state: "checking", user });
    let snap;
    try { snap = await within(F.getDocFromServer(F.doc(db, "students", user.uid)), 15000, "reading your record"); }
    catch (e) { set({ state: "error", notice: "Could not reach the server. Check your internet connection and try again." }); return; }
    // e-mail verification: once the student has clicked the link, record it (the rules check the token)
    let student = snap.exists() ? snap.data() : {};
    if (snap.exists()) {
      try {
        await user.reload();
        if (user.emailVerified) {
          await user.getIdToken(true);    // fresh token: the database rules read "e-mail verified" from it
          if (student.verified !== true) {
            try {
              await within(F.updateDoc(F.doc(db, "students", user.uid), { verified: true }), 12000, "recording your verification");
            } catch (e1) {
              await new Promise(r => setTimeout(r, 1500)); await user.getIdToken(true);
              await within(F.updateDoc(F.doc(db, "students", user.uid), { verified: true }), 12000, "recording your verification");
            }
            student = Object.assign({}, student, { verified: true });
          }
        }
      } catch (e) { console.warn("verify:", e.message); verifyFailed = (e && (e.code || e.message)) || "unknown"; }
      // students who registered before verification existed: send them the link once, so the teacher can approve them
      try {
        if (!user.emailVerified && !sessionStorage.getItem("cl-vsent")) { sessionStorage.setItem("cl-vsent", "1"); await A.sendEmailVerification(user); }
      } catch (e) { console.warn("verification mail:", e.message); }
    }
    if (!snap.exists()) {
      // the teacher deleted this record: remove the leftover login too, so nothing stays behind in Firebase
      try { await user.delete(); } catch (e) { console.warn("remove login:", e.message); }
      sessionStorage.setItem("cl-notice", BLOCKED);
      await A.signOut(auth);
      return;
    }
    if (student.approved !== true || student.selfDeleted === true) {
      sessionStorage.setItem("cl-notice", BLOCKED + (verifyFailed ? " (Your e-mail is verified but it could not be recorded: " + verifyFailed + ". Open this site with #verify at the end of the address and log in there.)" : ""));
      verifyFailed = "";
      await A.signOut(auth);
      return;
    }
    if (!user.emailVerified) {
      sessionStorage.setItem("cl-notice", VERIFYFIRST);
      try { await A.sendEmailVerification(user); } catch (e) {}
      await A.signOut(auth);
      return;
    }
    // access end date set by the teacher
    try {
      const ac = await F.getDocFromServer(F.doc(db, "config", "access"));
      accessUntil = ac.exists() ? (Number(ac.data().until) || 0) : 0;
    } catch (e) { accessUntil = 0; }
    if (accessUntil && Date.now() > accessUntil) {
      sessionStorage.setItem("cl-notice", EXPIRED);
      await A.signOut(auth);
      return;
    }
    set({ state: "approved", user, student });
    watchFlags();
    countHit(user, student); startPresence(user, student);
    // claim the single active session; any other device that holds it is signed out at once
    F.setDoc(F.doc(db, "sessions", user.uid), { sid: deviceId, ts: Date.now() }).catch(() => {});
    watchers.push(F.onSnapshot(F.doc(db, "sessions", user.uid), s => {
      if (s.exists() && s.data().sid !== deviceId) {
        sessionStorage.setItem("cl-notice", "You were logged out because your account was opened on another device.");
        A.signOut(auth);
      }
    }));
    watchers.push(F.onSnapshot(F.doc(db, "config", "access"), s => {
      accessUntil = s.exists() ? (Number(s.data().until) || 0) : 0;
      if (accessUntil && Date.now() > accessUntil) { sessionStorage.setItem("cl-notice", EXPIRED); A.signOut(auth); }
    }, () => {}));
    // keep watching the student's own record: if the teacher un-approves, lock at once
    watchers.push(F.onSnapshot(F.doc(db, "students", user.uid), s => {
      if (selfDeleting) return;
      if (!s.exists() || s.data().approved !== true) { sessionStorage.setItem("cl-notice", BLOCKED); A.signOut(auth); }
    }));
    document.dispatchEvent(new CustomEvent("cl-progress-remote", { detail: student.progress || {} }));
    progressHandler = e => { F.updateDoc(F.doc(db, "students", user.uid), { progress: e.detail }).catch(() => {}); };
    document.addEventListener("cl-progress", progressHandler);
  });

  const friendly = (e) => {
    const c = (e && e.code) || "";
    if (c === "auth/email-already-in-use") return "This e-mail is already registered. Use Login, or Forgot password.";
    if (c === "auth/weak-password") return "Choose a stronger password (at least 10 characters).";
    if (c === "auth/invalid-email") return "That e-mail address does not look right.";
    if (c === "auth/network-request-failed") return "No internet connection. Please try again.";
    if (c === "auth/too-many-requests") return "Too many attempts. Wait a few minutes and try again.";
    return "Something went wrong. Please try again.";
  };

  window.CLCloud = {
    configured: true,
    BLOCKED,
    onAuth(cb) { authCbs.push(cb); cb(status); },
    onFlags(cb) { flagCbs.push(cb); cb(lastFlags); },
    async login(email, password) {
      try { await A.signInWithEmailAndPassword(auth, email, password); }
      catch (e) {
        if (["auth/invalid-credential", "auth/user-not-found", "auth/wrong-password", "auth/invalid-login-credentials"].includes(e.code))
          throw new Error("Incorrect e-mail or password. " + BLOCKED);
        throw new Error(friendly(e));
      }
    },
    async register(d, password) {
      registering = true;
      try {
        let cred;
        try { cred = await A.createUserWithEmailAndPassword(auth, d.email, password); }
        catch (e) {
          if (e.code !== "auth/email-already-in-use") throw e;
          cred = await A.signInWithEmailAndPassword(auth, d.email, password);       // half-finished earlier attempt
          const ex = await F.getDoc(F.doc(db, "students", cred.user.uid));
          if (ex.exists()) throw e;
        }
        await F.setDoc(F.doc(db, "students", cred.user.uid), {
          name: d.name, email: d.email.toLowerCase(), roll: d.roll, programme: d.programme,
          approved: false, hits: 0, createdAt: Date.now()
        });
        try { await A.sendEmailVerification(cred.user); } catch (e) { console.warn("verification mail:", e.message); }
      } catch (e) { throw new Error(friendly(e)); }
      finally { registering = false; try { await A.signOut(auth); } catch (e) {} }
    },
    logout() { return A.signOut(auth); },
    // a student ends their own account: needs the password, ends the login, keeps a tagged record for the teacher
    async selfDelete(password) {
      const u = auth.currentUser;
      if (!u || !u.email) throw new Error("Not logged in.");
      try {
        await A.reauthenticateWithCredential(u, A.EmailAuthProvider.credential(u.email, password));
        await u.reload();
        if (!u.emailVerified) throw Object.assign(new Error("Verify your e-mail first."), { code: "not-verified" });
        selfDeleting = true;
        if (beatTimer) { clearInterval(beatTimer); beatTimer = null; }
        try { await within(F.deleteDoc(F.doc(db, "presence", u.uid)), 8000, "presence"); } catch (e) {}
        try { await within(F.deleteDoc(F.doc(db, "sessions", u.uid)), 8000, "session"); } catch (e) {}
        await within(F.updateDoc(F.doc(db, "students", u.uid), { selfDeleted: true, selfDeletedAt: Date.now(), approved: false }), 20000, "the account deletion");
        sessionStorage.setItem("cl-notice", "Your account has been deleted. You can no longer log in.");
        await A.deleteUser(u);
      } catch (e) {
        selfDeleting = false;
        if (e && (e.code === "auth/wrong-password" || e.code === "auth/invalid-credential")) throw new Error("That password is not correct.");
        throw new Error(e && e.code === "not-verified" ? e.message : (e && e.code === "timeout" ? e.message : friendly(e)));
      }
    },
    // Student's own check page: open  your-site/#verify  and log in
    async verifyReport() {
      const out = [], add = (ok, name, detail, hint) => out.push({ ok, name, detail, hint });
      const u = auth.currentUser;
      add(!!u, "Logged in", u ? u.email : "no");
      if (!u) return out;
      try { await u.reload(); add(u.emailVerified, "Firebase says your e-mail is verified", u.emailVerified ? "yes" : "no", "Click the link in the e-mail first (check spam)."); }
      catch (e) { add(false, "Reload your login", e.code || e.message); }
      try {
        const tok = await u.getIdToken(true), p = JSON.parse(atob(tok.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
        add(p.email_verified === true, "Your login token says verified", String(p.email_verified));
      } catch (e) { add(false, "Fresh login token", e.code || e.message); }
      let snap = null;
      try { snap = await within(F.getDocFromServer(F.doc(db, "students", u.uid)), 12000, "reading your record"); add(snap.exists(), "Your registration record exists", snap.exists() ? "yes" : "no (the teacher deleted it)"); }
      catch (e) { add(false, "Read your record", e.code || e.message); }
      if (snap && snap.exists()) {
        const d = snap.data();
        add(d.verified === true, "Record says verified", d.verified === true ? "yes" : "no");
        add(d.approved === true, "Approved by the teacher", d.approved === true ? "yes" : "not yet (this is normal until the teacher approves)");
        if (u.emailVerified && d.verified !== true) {
          try { await within(F.updateDoc(F.doc(db, "students", u.uid), { verified: true }), 12000, "the update"); add(true, "Recorded your verification just now", "done"); }
          catch (e) { add(false, "Record your verification", e.code || e.message, "Send this line to the teacher. permission-denied means the rules in Firebase are not the latest."); }
        }
      }
      return out;
    },
    async resendVerification() {
      try { if (auth.currentUser && !auth.currentUser.emailVerified) await A.sendEmailVerification(auth.currentUser); }
      catch (e) { throw new Error(friendly(e)); }
    },
    async resetPassword(email) { try { await A.sendPasswordResetEmail(auth, email); } catch (e) { throw new Error(friendly(e)); } },
    // ---- content (served by Firestore rules only to approved students and the teacher)
    async getContent(view) {
      const s = await F.getDoc(F.doc(db, "content", view));
      if (!s.exists()) throw new Error("not published");
      return s.data().html;
    },
    // ---- teacher only
    setFlags(map) { audit("chapter switches changed"); return within(F.setDoc(F.doc(db, "config", "chapters"), { enabled: map, updated: Date.now() }), 20000, "the switches"); },
    async putContent(view, html) {
      await within(F.setDoc(F.doc(db, "content", view), { html, updated: Date.now() }), 40000, "the upload of " + view);
      audit("published", view);
      await within(F.setDoc(F.doc(db, "config", "published"), { [view]: Date.now() }, { merge: true }), 20000, "the upload record");
    },
    onPublished(cb) { return F.onSnapshot(F.doc(db, "config", "published"), s => cb(s.exists() ? s.data() : {}), () => {}); },
    onStudents(cb) {
      return F.onSnapshot(F.collection(db, "students"), q => cb(q.docs.map(d => Object.assign({ uid: d.id }, d.data()))), e => console.warn("students:", e.message));
    },
    async deleteStudent(uid) {
      audit("deleted student record", uid);
      await within(F.deleteDoc(F.doc(db, "students", uid)), 20000, "the delete");
      try { await within(F.deleteDoc(F.doc(db, "sessions", uid)), 8000, "session"); } catch (e) {}
      try { await within(F.deleteDoc(F.doc(db, "presence", uid)), 8000, "presence"); } catch (e) {}
    },
    setApproved(uid, v) { audit(v ? "approved" : "un-approved", uid); return within(F.updateDoc(F.doc(db, "students", uid), { approved: !!v, approvedAt: Date.now() }), 20000, "the approval"); },
    onPresence(cb) {
      return F.onSnapshot(F.collection(db, "presence"), q => cb(q.docs.map(d => Object.assign({ uid: d.id }, d.data()))), e => console.warn("presence:", e.message));
    },
    onAudit(cb) {
      return F.onSnapshot(F.query(F.collection(db, "audit"), F.orderBy("ts", "desc"), F.limit(60)), q => cb(q.docs.map(d => d.data())), e => console.warn("audit:", e.message));
    },
    setAccessUntil(ms) {
      audit(ms ? "access end date set" : "access end date cleared", ms ? new Date(ms).toISOString().slice(0, 10) : "");
      return ms ? F.setDoc(F.doc(db, "config", "access"), { until: ms, updated: Date.now() }) : F.deleteDoc(F.doc(db, "config", "access"));
    },
    onAccess(cb) { return F.onSnapshot(F.doc(db, "config", "access"), s => cb(s.exists() ? (Number(s.data().until) || 0) : 0), () => {}); },
    // Connection check for the teacher: finds out which step fails
    async diagnose() {
      const out = [], step = async (name, fn, hint) => { try { const d = await within(fn(), 12000, name); out.push({ ok: true, name, detail: d || "" }); } catch (e) { out.push({ ok: false, name, detail: (e.code || e.message), hint }); } };
      const u = auth.currentUser;
      out.push({ ok: !!u, name: "Logged in", detail: u ? u.email : "not logged in" });
      out.push({ ok: !APPCHECK_SITE_KEY.startsWith("PASTE"), name: "App Check site key in firebase-sync.js", detail: APPCHECK_SITE_KEY.startsWith("PASTE") ? "not set (App Check off in the app)" : "set", info: true });
      out.push({ ok: ADMIN_EMAILS.includes(((u && u.email) || "").toLowerCase()), name: "Teacher e-mail in firebase-sync.js", detail: ADMIN_EMAILS.join(", ") });
      await step("Read from the database", async () => { await F.getDocFromServer(F.doc(db, "config", "chapters")); return "ok"; }, "If this fails: rules not published, or App Check is enforced but the site key is missing or wrong, or the domain is not authorised.");
      await step("Write to the database", async () => { await F.addDoc(F.collection(db, "audit"), { who: (u && u.email) || "", what: "connection test", target: "", ts: Date.now() }); return "ok"; }, "If this fails but reading works: the e-mail in the published firestore.rules differs from your teacher e-mail, or the write connection is blocked (try another network or turn off ad-blockers).");
      return out;
    },
    onStats(cb) { return F.onSnapshot(F.doc(db, "stats", "hits"), s => cb(s.exists() ? s.data() : { total: 0 }), () => {}); }
  };
  document.dispatchEvent(new CustomEvent("cl-cloud-ready"));
}
