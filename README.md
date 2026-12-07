# Adzora Marketing Agency Website

A complete website for your marketing business:

| Page | Who uses it | What it does |
|------|-------------|--------------|
| `index.html` | Everyone | Public site: services & prices, how it works, apply form, WhatsApp/email/phone contact |
| `login.html` | Clients & you | Log in / sign up |
| `account.html` | Clients | Track their requests (New → In Progress → Done), see your updates and their invoices |
| `admin.html` | You | Manage requests, clients, services & prices, invoices & payments |

## 1. Try it right now (demo mode)

Double-click `index.html` to open it in your browser. Until Firebase is connected, the site runs in **demo mode**:
data is saved only in that browser.

- Admin login: **anas.mughal03701774985@gmail.com** / **Adzora@2026**
- Sign up as a test client, apply for a service, then log in as admin to manage it.

## 2. Add your business details

Open `js/config.js` and change:

- `businessName`, `logo` (file path), `tagline`, `description`
- `whatsapp` (digits only, e.g. `923001234567`), `email`, `phone`
- `currency`
- `DEFAULT_SERVICES` (optional; you can also edit services from the admin dashboard)

## 3. Go live with Firebase (free)

1. Go to https://console.firebase.google.com, then **Add project**.
2. **Build → Authentication → Get started →** enable **Email/Password**.
3. **Build → Firestore Database → Create database** (production mode, pick a nearby region).
4. **Firestore → Rules:** paste everything from `firestore.rules`, then click **Publish**.
5. **Project settings (gear icon) → Your apps → Web (`</>`)**: register an app, copy the `firebaseConfig`
   values into `FIREBASE_CONFIG` in `js/config.js`.
6. **Make yourself admin:**
   - Open your site, **Sign up** with your own email.
   - In Firebase Console → **Authentication → Users**, copy your **User UID**.
   - In **Firestore → Start collection**, name it `admins`. Use your UID as the **Document ID**, and add any field
     (e.g. `role` = `owner`).
   - Log out and log in again. You'll land in the Admin dashboard.
7. In Admin → **Services**, click **Load default services** (or add your own).

## 4. Put it online

Pick one:

- **Netlify (easiest):** go to https://app.netlify.com/drop and drag this whole folder in.
- **Firebase Hosting:** install Node.js, then run `npm i -g firebase-tools`, `firebase login`,
  `firebase use --add`, and `firebase deploy`.

If you host on a custom domain, add it under **Firebase → Authentication → Settings → Authorized domains**.

## Files

```
index.html  login.html  account.html  admin.html
css/style.css
js/config.js   <- your settings
js/db.js       <- data layer (Firebase / demo)
js/ui.js       <- shared helpers
js/home.js     <- public page logic
js/admin.js    <- admin dashboard logic
firestore.rules  firebase.json
```

## Logo and theme

Put your logo at `assets/logo.png` (any size, transparent background works best). Theme colours are the variables at the top of `css/style.css`.
