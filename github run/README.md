# B.unique — GitHub Pages demo (frontend only)

This is an independent, **static, frontend-only** copy of the B.unique storefront.
It is designed to be hosted on GitHub Pages and **does not require a backend,
database, server-side authentication, or any API**.

The original full-stack project (`frontend/`, `backend/`, `database/`) is kept
separately and is not touched by this clone.

## What runs here

- React 18 single-page app built with Create React App.
- `HashRouter` routing (`/#/shop`, `/#/contact`, ...) so deep links work on
  GitHub Pages without server rewrites.
- All data comes from `src/services/mockData.js` and `src/services/api.js`.
- The products section shows one default sample product only; no extra dummy
  catalogue items are seeded.
- Cart, wishlist, wishlist/cart counts, orders, reviews, settings and admin
  edits are persisted in `localStorage` under the `bunique_demo_*` namespace.
- Product/category/banner images are bundled in `public/uploads/` and
  `public/images/`; no `localhost:8080` URLs remain.

## Demo behavior

- **Demo customer:** `user@example.com` / `user@123`
- **Demo admin:** `admin10@gmail.com` / `admin@#123`
- Login/register work locally and are stored in the browser only.
- Checkout, coupon application, contact form, newsletter signup, uploads and
  SMTP email are simulated. No payment is taken and no email is sent; the UI
  shows a demo confirmation message.
- Changes reset by clearing this site's browser storage.

## Build and deploy

```bash
npm install
npm run build
```

The `build/` output is ready for GitHub Pages. `package.json` uses
`"homepage": "."`, so all asset URLs are relative and work from a repository
subpath (for example `https://<user>.github.io/<repo>/`).

### GitHub Pages setup (source: GitHub Actions)

Create `.github/workflows/deploy.yml` in your repository:

```yaml
name: Deploy to GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 20
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: build
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

Then in **Settings → Pages**, set **Source** to **GitHub Actions**.

If you prefer the legacy **Deploy from a branch** method, build locally and
publish the `build/` folder to the `gh-pages` branch (keep the `.nojekyll` file
included).
