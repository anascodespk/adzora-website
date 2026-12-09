/* =========================================================
   SITE SETTINGS  —  edit these values for your business
   ========================================================= */
window.SITE = {
  businessName: "Adzora Marketing Agency",
  logo: "assets/logo.png",                // <- put your logo file here
  tagline: "We grow brands online.",
  description:
    "Adzora helps Lahore businesses get more customers with social media, SEO, paid ads, content, design and websites — clear pricing, direct WhatsApp support and progress you can track.",
  whatsapp: "923701774985",               // <- WhatsApp number, international format, digits only
  email: "anas.mughal03701774985@gmail.com",          // <- your business email
  phone: "+92 370 1774985",
  currency: "PKR",
};

/* =========================================================
   FIREBASE CONFIG
   Paste the config from Firebase Console -> Project settings
   -> Your apps -> Web app. While apiKey starts with "PASTE",
   the site runs in DEMO MODE (data saved only in this browser).
   ========================================================= */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyD3Ihym1eg8W-GUg8UTGwvCSUiuu4TdE9c",
  authDomain: "adzora-agency.firebaseapp.com",
  projectId: "adzora-agency",
  storageBucket: "adzora-agency.firebasestorage.app",
  messagingSenderId: "276017466374",
  appId: "1:276017466374:web:5c6d954e49a7010fcf4787",
};

/* Services used to fill the site the first time (editable later in Admin). */
window.DEFAULT_SERVICES = [
  { name: "Social Media Management", icon: "social", price: 25000, priceNote: "/ month",
    description: "Content calendar, post design, captions and community management for Instagram, Facebook, TikTok & LinkedIn.", order: 1, active: true },
  { name: "Search Engine Optimization (SEO)", icon: "seo", price: 30000, priceNote: "/ month",
    description: "Keyword research, on-page optimization, technical fixes and backlinks to rank higher on Google.", order: 2, active: true },
  { name: "Paid Ads (Meta & Google)", icon: "ads", price: 20000, priceNote: "/ month + ad spend",
    description: "Campaign setup, targeting, creatives and weekly optimization to get leads and sales at a lower cost.", order: 3, active: true },
  { name: "Content Writing", icon: "content", price: 5000, priceNote: "/ article",
    description: "Blog posts, website copy, product descriptions and ad copy that converts.", order: 4, active: true },
  { name: "Graphic Design & Branding", icon: "design", price: 15000, priceNote: "starting",
    description: "Logos, brand identity, social media creatives, flyers and brand guidelines.", order: 5, active: true },
  { name: "Website Development", icon: "web", price: 60000, priceNote: "starting",
    description: "Fast, mobile-friendly business websites and landing pages built to convert visitors.", order: 6, active: true },
];
