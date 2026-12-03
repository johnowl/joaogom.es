# João Paulo Gomes · 3D Résumé

Interactive résumé at a beachfront Brazilian restaurant, built with Three.js and Vite.
Live at **https://joaogom.es**.

## Develop

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static site in dist/
```

Résumé content lives in `src/data.js`.

## Deploy

Every push to `main` builds and publishes the site to GitHub Pages
(`.github/workflows/deploy.yml`). The custom domain is set by `public/CNAME`.
