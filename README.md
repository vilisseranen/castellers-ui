# castellers-ui

## Project setup
```
npm install
```

### Compiles and hot-reloads for development
```
npm run serve
```
The dev server runs on http://localhost:5173 and proxies `/api` to the API on http://localhost:8080.

### Compiles and minifies for production
```
npm run build
```

### Serves the production build locally
```
npm run preview
```

### Lints files
```
npm run lint
```

### Public agenda
`public/agenda/` is a small page apart from the app, without build step, which lists the next practices and presentations. The website of the Castellers de Montréal embeds it:
```
<iframe src="https://amunt.castellersdemontreal.info/agenda/?lang=fr" title="Prochains entraînements" loading="lazy" style="width:100%;height:560px;border:0"></iframe>
```
`lang` is `fr` (default), `ca` or `en`. The sites allowed to embed it are listed in `deployment/fly.io/etc/security-headers-agenda.conf`. In development, open http://localhost:5173/agenda/index.html.

### Configuration
The app is built with [Vite](https://vite.dev/config/) (`vite.config.js`). Environment variables prefixed with `VITE_` or `VUE_APP_` (e.g. `VUE_APP_API_URL` in `.env.production`) are exposed to the app through `import.meta.env`.
