# VÉRAX — Engineered Beyond Time
Award-style luxury watch e-commerce **frontend only** (no backend, no build step).

## Run it (VS Code)
1. Unzip `verax-website.zip` and open the `verax` folder in VS Code.
2. Easiest: double-click `index.html` — everything works from the file system.
3. Better (for localStorage consistency): use the VS Code **Live Server** extension → right-click `index.html` → "Open with Live Server".
No `npm install`, no build. Only requirement: internet for Google Fonts + editorial photos (site still works offline, photos hide gracefully).

## Pages (21)
Customer: `index` (cinematic intro) · `collections` · `product?id=` · `studio` (custom watch) · `engineering-lab` · `our-story` · `craftsmanship` · `journal` · `journal-article?id=` · `contact` · `login` · `register` · `account` · `cart` · `checkout` · `order-tracking`
Admin: `admin` · `admin-products` · `admin-orders` · `admin-customers` · `admin-content`
Shared: `style.css` (design system) · `app.js` (data + cart/wishlist/search/drawer/toasts/watch renderer)

## Try it
- Intro plays once per browser session (Skip + optional tick sound toggle; sound never autoplays).
- Discount code at cart/checkout: `VERAX10` (10% off).
- Order tracking sample: `VX-90412`.
- Login/register: any email works (frontend demo); account page reads it back.
- Cart, wishlist, saved studio configurations persist in localStorage.

## Connect your backend later
- All sample data is in `VERAX_DATA` at the top of `app.js` (products/orders/customers/articles) — replace arrays with `fetch()` to your API, same object shapes (documented in the file header).
- Watches are procedural SVG (`veraxWatchSVG`) — integration point marked in `app.js` to swap in Three.js / .glb models.
- Checkout payment methods are labelled placeholders, ready for your gateway.
- Admin edits are in-memory demo state until wired to your API.
