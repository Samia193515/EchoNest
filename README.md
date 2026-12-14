# EcoNest – AI Sustainable Home Decor Advisor (v3)

## ▶ How to run (v4 — now with Login, Registration & Admin)
Install **Node.js 16+** once (https://nodejs.org), then in this folder:

```
node server.js
```
Open **http://localhost:3000**. No `npm install` needed (zero dependencies).
Do NOT double-click `index.html` any more — login needs the server.

On the FIRST run the console prints the **admin email + password (shown once)**. To choose your own:
`ADMIN_EMAIL=you@mail.com ADMIN_PASSWORD='YourStrongPass1' node server.js`
(Windows PowerShell: `$env:ADMIN_EMAIL='you@mail.com'; $env:ADMIN_PASSWORD='YourStrongPass1'; node server.js`)

## Security built in
- Passwords hashed with **scrypt + unique salt** (nobody, even admin, can read them)
- Sessions: random token, **HttpOnly + SameSite=Strict** cookie, stored hashed, 7-day expiry
- Login brute-force protection (account lock after 5 wrong tries, IP rate limit), same error for wrong email/password
- CSRF defence, strict Content-Security-Policy, XSS-safe output, input validation + size limits
- **Admin rights are checked on the server**; users can only read their OWN saved plans
- Admin panel: all users (name, email, phone, join/last login, plans & prices), disable/enable, reset password, delete, activity log
- User data is in `data/db.json` (never served to browsers). Backup this file. For real production use HTTPS + a real database.

## Suggest again
On the 3D page, “✨ Suggest again” now opens a list of what changed: Added / Removed / Kept items with prices, before→after cost, eco score, money left. Choose “Keep this idea” or “Go back to previous”.

---
(Old note) the original site needed no install:
For the REALISTIC 3D room you need internet once (Three.js loads from cdnjs). Offline? Download
https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js and save it as `js/three.min.js`.
Without Three.js the site still works and shows a basic 3D view.

## Pages
Dashboard → Room → Your taste → Ideas → 3D preview → Plan → Saved plans (+ Settings, Help)

## 12 smart helpers
Expert's Best Idea · Smart Check · Eco things · Plant Advisor · Sunlight Tips · Smart Lights · Reuse Old Things ·
Realistic 3D Preview · Budget Advisor · Energy Saver · Colour Palette · Plant Care Calendar

## Customise
- `js/data.js`  all options, products, prices, photos (`IMG`), room "best idea" profiles (`PROFILE`).
- `js/app.js`   `rel()` ranking · `check()` Smart Check rules · `pickSet()` suggestion engine.
- `js/scene3d.js` realistic 3D models (furniture, plants, lamps, textures).
- `css/style.css` top `:root` variables = colours and fonts.
- `img/` photos cropped from the proposal figures; replace with your own and list in `IMG`.
