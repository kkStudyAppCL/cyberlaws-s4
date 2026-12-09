# KK Learning App - Cyber Law

KK Learning App - Cyber Law · Multidisciplinary subject · Semester IV

The app is a **Progressive Web App (PWA)**: one set of HTML/CSS/JS files that runs in any browser on
Android phones, iPhones, iPads, Android tablets, Windows, macOS, Linux and Chromebooks. Students can
also **install it to the home screen** so it opens full screen like a normal app, and it keeps
needs an internet connection and a student login. The notes are not stored for offline use.

```
cyberlaws-app/
├── index.html            ← the PUBLIC page: only the login. The real app is NOT in this file
├── chapters/             ← ONE FILE PER CHAPTER. NOT uploaded to GitHub: you upload these from the Admin panel (Part E)
├── source/               ← YOUR private readable copy of the whole app (never upload)
├── chapters.json         ← the chapter list with an "enabled" switch for each chapter (see Part E)
├── tools/make-single-file.py ← optional: builds one self-contained file for previews
├── manifest.json         ← app name, icons and colours used when installing
├── sw.js                 ← only removes old offline copies (there is no offline viewing)
├── icons/                ← app icons (192, 512, maskable 512, favicon)
├── privacy.html          ← the privacy notice students read before registering (fill in the yellow blanks)
├── firebase-sync.js      ← OPTIONAL: teacher login, chapter switches and progress sync (Parts C and E)
├── firestore.rules       ← OPTIONAL: database security rules (see Part C)
├── .nojekyll             ← tells GitHub Pages to serve files as they are
└── README.md             ← this guide
```

---

## Part A – Upload and deploy on GitHub Pages (free)

### A1. Create a GitHub account
1. Go to <https://github.com> and click **Sign up**.
2. Choose a username carefully. Your app address will be `https://USERNAME.github.io/REPO-NAME/`.
3. Verify your email.

### A2. Create a repository
1. Top right **+** → **New repository**.
2. Repository name: `cyber-laws-sem4` (lowercase, no spaces).
3. Select **Public**. GitHub Pages is free only for public repositories on a free account.
4. Leave "Add a README" **unticked** (we already have one). Click **Create repository**.

### A3. Upload the files (no software needed)
1. Unzip `cyberlaws-app.zip` on your computer.
2. On the new repository page click **uploading an existing file**.
3. Open the unzipped folder, select **everything inside it** (including the `icons` folder) and drag it into the browser.
   - Upload the **contents**, not the outer folder, so `index.html` sits at the top level of the repository.
   - `.nojekyll` is a hidden file. On Windows enable *View → Show → Hidden items*; on macOS press `Cmd + Shift + .`. If it is missing, create it on GitHub with *Add file → Create new file*, name it `.nojekyll` and commit it empty.
4. Commit message: `First version`. Click **Commit changes**.

### A4. Turn on GitHub Pages
1. In the repository open **Settings → Pages** (left sidebar).
2. **Source**: *Deploy from a branch*.
3. **Branch**: `main`, folder `/ (root)` → **Save**.
4. Wait 1–3 minutes and refresh the page. A box will show **"Your site is live at https://USERNAME.github.io/cyber-laws-sem4/"**.
5. Open that link on your phone and laptop to test.

### A5. Updating the app later (each new chapter)
1. Open the file on GitHub (for example `index.html`) → pencil icon ✏️ → paste the new version → **Commit changes**.
   Or use *Add file → Upload files* to replace files.
2. Chapter files are not on GitHub. Update them in the Admin panel (Part E). The app files need no version number now.
3. The site updates in 1–2 minutes. Students get the update the next time they open the app while online.

### A6. Optional: GitHub Desktop or Git command line
For frequent updates, install **GitHub Desktop** (<https://desktop.github.com>), *File → Clone repository*, copy new
files into the cloned folder, write a summary, click **Commit to main** then **Push origin**.

Command line equivalent:
```bash
git clone https://github.com/USERNAME/cyber-laws-sem4.git
cd cyber-laws-sem4
# copy the new files here
git add .
git commit -m "Add Unit I chapter 1.1"
git push
```

### A7. Optional: custom domain (e.g. cyberlaws.yourcollege.in)
1. Settings → Pages → **Custom domain** → enter the domain → Save.
2. At your domain provider add a **CNAME** record: `cyberlaws` → `USERNAME.github.io`.
3. When the check passes, tick **Enforce HTTPS**. HTTPS is required for installing and for login.

---

## Part B – Install on every device

Share the GitHub Pages link (or a QR code of it) with students.

| Device | How to install |
|---|---|
| **Android phone / tablet** (Chrome, Edge, Samsung Internet) | Open link → browser menu ⋮ → **Install app** / **Add to Home screen**. Chrome often shows an install banner automatically. |
| **iPhone / iPad** (iOS / iPadOS 16.4+) | Open link in **Safari** (also works from Chrome on iOS 16.4+) → **Share** button → **Add to Home Screen** → Add. |
| **Windows / macOS / Linux / Chromebook** | Chrome or Edge: install icon in the address bar (or menu → *Install KK Learning App - Cyber Law*). Safari on macOS 14+: *File → Add to Dock*. Firefox: works in the browser tab. |

The layout adapts automatically: phone (one column), tablet and laptop (wider column, larger text),
light and dark mode, and screen notches / rounded corners.

### Want it in the Google Play Store / Apple App Store? (optional, later)
The same files can be wrapped as store apps:
- **Google Play (easiest):** go to <https://www.pwabuilder.com>, enter your GitHub Pages link, click **Package for stores → Android**. Upload the generated `.aab` in the Google Play Console (one-time USD 25 developer fee).
- **Apple App Store:** PWABuilder's iOS package or **Capacitor** (<https://capacitorjs.com>) generates an Xcode project. Needs a Mac with Xcode and an Apple Developer account (USD 99/year). Apple expects store apps to offer more than a website, so add the chapters, animations and quizzes before you submit.

Stores are not required. The installed PWA already behaves like an app on all platforms.

---

## Part C – Database (recommended: Google Firebase, free Spark plan)

### Do you need a database?
- **Not for now.** Progress ticks are saved on each device (browser `localStorage`). Content lives in the HTML files on GitHub.
- **Add Firebase when** you want progress to follow a student across phone and laptop, quiz scores, or a teacher view later.

### Why Firebase Firestore
- Free tier (Spark plan) is enough for a class or a whole college: 1 GiB storage, 50,000 reads and 20,000 writes per day.
- Works directly from a static GitHub Pages site. No server to maintain.
- Built-in login (e-mail and password) and security rules that decide who may read what.
- Alternative: **Supabase** (PostgreSQL, SQL tables). Good too, but free projects pause after a week without activity, which is a problem during holidays.

### C1. Create the Firebase project
1. Go to <https://console.firebase.google.com> and sign in with a Google account.
2. **Create a project** → name `cyber-laws-sem4` → Google Analytics optional → **Create**.

### C2. Register the web app
1. Project overview → click the **Web** icon `</>`.
2. Nickname `KK Learning App - Cyber Law`. Do **not** tick Firebase Hosting (we use GitHub Pages). **Register app**.
3. Firebase shows a `firebaseConfig = { apiKey: ..., authDomain: ..., ... }` block. Copy these values.
   (The web API key is not a secret. Security comes from the rules in step C5.)

### C3. Turn on sign-in
1. Left menu **Build → Authentication → Get started**.
2. **Sign-in method** tab → **Email/Password** → Enable → Save.
   (Students register with e-mail and password. See Part E.)
3. **Settings → Authorized domains → Add domain** → `USERNAME.github.io` (and your custom domain, if any).

### C4. Create the Firestore database
1. **Build → Firestore Database → Create database**.
2. Location: **asia-south1 (Mumbai)** for the fastest response in India. The location cannot be changed later.
3. Start in **production mode** → Create.

### C5. Paste the security rules
1. Firestore → **Rules** tab.
2. Replace everything with the contents of `firestore.rules` from this folder → **Publish**.
   Each student can read and write only their own document. Everything else is blocked.

### C6. Connect the app
1. Open `firebase-sync.js` and replace each `PASTE_...` value with the values from step C2.
2. `index.html` already loads `firebase-sync.js` and `sw.js` already caches it, so nothing else needs editing.
3. Upload the changed `firebase-sync.js` to GitHub (Part A5).

### C7. Check it works
1. Open the live site, tick two topics.
2. Firebase console → Firestore → **Data**: a `users` collection appears with one document per device, holding a `progress` map.

### Data structure
```
users (collection)
 └── {uid}                      ← one document per student/device
      ├── subject: "cyber-laws-sem4"
      ├── progress: { "1.1": 1796097094000, "2.3": 1796100000000, ... }   ← topic id → time ticked
      └── updated: <server timestamp>
```
Planned additions as chapters arrive: `quizResults/{uid}_{chapter}` for scores, and a `teachers` list for a class dashboard.

### Costs and limits
- Spark plan has no billing account, so it **cannot charge you**. If daily limits are reached, writes pause until the next day.
- One student ticking 24 topics uses about 25 writes. 500 students a day stays well within the free limits.

## Part E – Student login, approval, hits and chapter content (Firebase)

### What students and the teacher get
- **Students register themselves** (full name, e-mail, roll or enrolment number, programme and year, and a password of at least 10 characters; nothing else is collected) and **log in with e-mail and password**. They can also reset a forgotten password by e-mail.
- Nobody sees any notes until the teacher **approves** the registration. If a student is not registered, or is not approved, the login shows: *"Either not registered or if registered registration is not approved by admin. Contact Admin"*.
- The teacher can **un-approve** at any time. A student who is using the app is locked out at once.
- **There is no offline viewing.** The app stores no copy of the notes on the device, and the old offline cache is removed automatically. Notes load only while the student is online, logged in and approved.
- Chapter text is stored in the **Firestore database** and the database rules send it only to approved students and the teacher. It is **not** in your public GitHub files. (Anything you put on GitHub is public.)

### One-time setup (about 20 minutes)
1. Do Part C steps C1 to C4 (Firebase project, web app, Firestore database). In C3 turn on **Email/Password** sign-in (not Anonymous).
2. Firebase console → Authentication → **Users → Add user**: create the teacher account (your e-mail and a strong password).
3. Open `firebase-sync.js`: paste the Firebase config (C2) and set `ADMIN_EMAILS` to your teacher e-mail in **lower case**.
4. Open `firestore.rules`: replace `teacher@example.com` with the same e-mail. In the Firebase console → Firestore → **Rules**, paste the file and **Publish**.
5. Upload the app files to GitHub (Part A): everything in `KK-Cyber-Law-App-for-GitHub.zip` **except the `source` folder**. The public `index.html` contains only the login page.
6. Open the live site and log in with the teacher e-mail. The page says **Publish the app**: choose `app.html` (from the content zip) and press **Publish**. The app opens. Then go to **Home → Admin panel → Chapters and content → Choose files**, select all the chapter files (`ch11.html` … `ch94.html`, `unit1.html`, `unit2.html`, `unit3.html`, `revision.html`) and press **Upload**. Each file shows "published" with its date.
7. Switch on the chapters you want students to see (the On/Off switches on the same tab).

### Updating a chapter later
Admin panel → Chapters and content → choose the changed file (a chapter, or `app.html` for the app itself) → Upload. Students get it the next time they open that chapter. No app update, no GitHub change.

### The Admin panel
- **Registrations:** every registration with name, e-mail, roll number, programme, date, hits and last login, and a **Download list (CSV)** button for your own backup. A tick box **Approved / Not approved** for each (tick to approve, untick to withdraw). Search and filters (All, Not approved, Approved).
- **Live and hits:** how many students are **active now** (app open in the last 2½ minutes) with the **name and e-mail** of each, and the **total hits till date**. A hit is counted each time a logged-in, approved student opens the app.
- **Chapters and content:** upload content, and switch each chapter **On** (students see *Open notes*) or **Off** (students see *Content soon*).
- **Security:** *Trace a leaked copy* (paste text, see whose login it came from) and the *Activity log* of what was done with the teacher login (last 60 actions, cannot be edited).

### Data kept in Firestore
```
students/{uid}   name, email, roll, programme, approved, hits, lastLogin, progress
content/{page}   html (chapter text)          presence/{uid}  name, email, since, ts (heartbeat)
config/chapters  On/Off switches              stats/hits      total
config/published when each file was uploaded
sessions/{uid}   sid (device code), ts          audit/{id}  who, what, target, ts (append-only)
```
Student details are personal data: use them only for approving access, and delete a student's records from the Firebase console when asked.

### Protecting the content (what it does and what it cannot do)
What the app does for logged-in students:
- The notes are **not files**: there is nothing to download from GitHub, and the database sends chapter text only to approved students.
- The page blocks right-click, copy, cut, drag, text selection, and the shortcuts for View Source, Save Page, Developer Tools (F12, Ctrl+U, Ctrl+S, Ctrl+Shift+I/J/C). **Printing and Save as PDF still work** (the Print button at the end of each chapter).
- Every printed page and saved PDF carries a faint watermark, "Registered to NAME · e-mail", so a leaked copy can be traced.
- The search engine is told not to index the app. The app is minified and served from the database, not from GitHub.

What no web app can do: a browser must receive the page to show it, so a determined person can still use browser tools, screenshots or a camera. These steps stop casual copying and make leaks traceable. They do not make copying impossible. For stronger control, un-approve the student in the Admin panel.

### Response 38: one login at a time, hidden marks, legal notice, student-data security (CIA)
- **One login at a time.** When a student logs in on a second device, the first device is logged out at once with the message *"You were logged out because your account was opened on another device."* This stops one login being shared by a group.
- **Hidden mark in the notes.** Each approved student sees the notes with invisible characters that stand for a code linked to their account. If a copy of the text turns up somewhere, open Admin → **Security → Trace a leaked copy**, paste it, and the page names the student. Limits: a careful person who retypes the text by hand, or passes it through a tool that strips invisible characters, removes the mark; so *No mark found* proves nothing. The mark does not appear on the teacher login.
- **Legal notice.** `terms.html` (terms of use and copyright; fill in the yellow blanks) is linked from the login page, the registration form (students tick that they accept it), Home, and every printed page carries *For registered students only. Not to be copied or shared.*
- **Student data, by the CIA triad**
  - *Confidentiality:* only four things are asked (name, e-mail, roll number, programme) plus a password that Firebase stores in protected form, and you never see it. Database rules let a student read only their own record, and the teacher read all. Registration, presence and session writes are checked for allowed fields and sizes. Passwords need 10 characters. Notes and data travel over HTTPS only.
  - *Integrity:* a student cannot approve themselves, change their name, e-mail or roll number after registering, or raise their hits by more than one. Every teacher action (approve, un-approve, delete, publish, chapter switches) is written to an activity log that nobody can edit or erase.
  - *Availability:* the *Download list (CSV)* button gives you a backup of registrations (keep it in a safe place; it holds personal data). Keep the content zip as your backup of the notes. Firebase Console → Usage and billing → set a **budget alert**. Keep the teacher e-mail's own password strong, with 2-step verification switched on in Google or your mail provider, because the teacher login can see every record. In Firebase console → Authentication → Settings → keep **Email enumeration protection** on, and set the **password policy** to at least 10 characters.
- **After updating:** paste the new `firestore.rules` into Firebase → Firestore → Rules → Publish; upload the new `index.html`, `firebase-sync.js`, `privacy.html`, `terms.html` to GitHub; publish the new `app.html` in the Admin panel.

### Extra protection: Firebase App Check and the privacy notice
**Privacy notice (`privacy.html`).** Open it in any text editor and fill in every yellow **[FILL IN …]** blank (your name, college, contact e-mail, data-centre region, how long you keep data, reply time, date). It is linked from the registration form and from Home, and students tick that they have read it. Adjust the wording if your college has its own policy. This is a template, not legal advice.

**Deleting a student's data.** Admin panel → Registrations → **Delete record** removes the registration, hits and online line. Also delete the login itself in the Firebase console → Authentication → Users. Do this when a student leaves or asks.

**App Check (makes the database answer only your website, not scripts):**
1. Go to <https://www.google.com/recaptcha/admin> → create a site → type **reCAPTCHA v3** → add your website domain (for example `USERNAME.github.io`) → copy the **Site key** and the **Secret key**.
2. Firebase console → **App Check** → Apps → your web app → **reCAPTCHA** → paste the **Secret key** → Save.
3. Open `firebase-sync.js` and paste the **Site key** into `APPCHECK_SITE_KEY`. Upload the file to GitHub.
4. Wait a day while students use the app. Firebase console → App Check → APIs → **Cloud Firestore**: the Metrics show how many requests are **verified**.
5. When almost all requests are verified, press **Enforce** for Cloud Firestore (and for Authentication if the console offers it). **Do not enforce before this**, or students will be locked out. If something goes wrong, press Unenforce.
6. Also restrict your API key: Google Cloud console → APIs & Services → Credentials → your browser key → **Website restrictions** → add your site address.
Testing on your own computer (`localhost`) needs a debug token: the browser console prints it; add it in Firebase console → App Check → Manage debug tokens.

**The main app code is not on GitHub.** The public `index.html` is a small login page. The real app (`app.html`, minified) is stored in the database and is sent only to a student whose registration is approved, or to the teacher. A visitor who is not logged in, or not approved, cannot get it. An approved student's browser still has to receive the app to run it, so it can be seen with browser tools; the steps above only make that hard.

**Changing the app later:** edit `source/index.source.html` (your private copy), run `npm i terser` once, then `python3 tools/build-split.py source/index.source.html dist`. Upload `dist/app.html` in the Admin panel (to change the app) and `dist/index.html` to GitHub (only if the login page changed).

### Good to know
- If Firebase is not set up, the app opens for everyone and says so on Home. Set it up before sharing the link.
- Firebase's free plan is enough for a class. Each logged-in session uses a few dozen reads.
- The Teacher account is only a normal Firebase user. The database rules (not the screen) decide what it may do, so keep its password private.
- `chapters.json` (in the app) still holds a default On/Off list; the Admin panel switches override it.
- `tools/make-single-file.py` builds one all-in-one html file for previews. It has **no** login, so do not share it with students.
- Opening `index.html` by double-clicking will not work: use the hosted site.

---

## Part D – Content roadmap

| Step | What gets added |
|---|---|
| Response 1 | App shell, introduction, evaluation, full topic index, self-learning, outcomes, deployment and database guide |
| Response 33 | Student registration and login, admin approval, active users and total hits, no offline copies, chapter text served only to approved students |
| Response 34 | Content protection: no copy, right-click or source shortcuts for students, watermark on prints, minified app file |
| Response 36 | The main app moved off GitHub into the database: public page is login only |
| Response 37 | Firebase App Check setup, privacy notice page, Delete record in the Admin panel |
| Response 38 | One login at a time, hidden per-student marks and Trace tool, terms and copyright page, fewer registration fields, hardened database rules, activity log, CSV backup |
| Next responses | One chapter at a time: notes, animation, interactive demo, quick quiz (all of Unit I and Unit II (2.1 to 2.8, with overview and revision sheet) and topics 3.1 to 3.6 are published, with Unit III overview; all four self-learning topics (arrest without warrant, jurisdiction, e-commerce taxation, cyber consumers) are published: the course content is now complete, with whole-subject and unit-wise revision sheets) |

**Response 32:** chapters are now separate files with an on/off switch and a teacher login (Part E). **Response 31 additions:** Chapter 1.1 quiz and story answer positions rotated; every chapter now has at least 16 tooltips; every chapter from 1.2 onward has its own "Challenge Zone" page (ordering, matching, spot-the-error or true/false) before the Exam Corner. Zone data lives in the `ZONES` object in `index.html`.

To publish a chapter, upload its file in the Admin panel and switch it On; the topic button changes from "Content soon" to "Open notes".
