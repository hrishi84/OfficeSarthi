# OfficeSarthi · ऑफिस सारथी

Simple office tools (PDF scan, photo tools, ZIP) for Indian office users, in English, हिंदी and मराठी.
Works as a desktop website and as an installable mobile app (PWA).

**Everything runs on the user's device. There is no backend and files are never uploaded.**

## Run it

```bash
npm install
npm run dev      # local dev server
npm run build    # production build in dist/
npm run preview  # serve the build (service worker + offline work here)
```

`dist/` is a static site: deploy it to GitHub Pages, Cloudflare Pages, Netlify, or any static host.

## Add a language

1. Copy `src/i18n/locales/en.json` to `src/i18n/locales/<code>.json` (e.g. `gu.json`).
2. Translate the values and set `_meta.name` (in its own script), `_meta.englishName` and `_meta.order`.

That's it: the language picker and switcher pick it up automatically.
Fonts for other scripts (e.g. Gujarati, Tamil) can be added from `@fontsource` in `src/main.tsx`.

## Layout

- `src/lib/tools.ts`: the list of tools, their categories, and which file types they accept.
- `src/components/DropZone.tsx`: "Choose a file" box that suggests the tools that fit the picked file.
- `src/components/ToolPage.tsx`: the shared tool page shell (each tool's UI lands here in later steps).
- `src/components/LanguagePicker.tsx`: first-visit language picker.
- `src/components/PwaPrompts.tsx`: install button, offline-ready and update toasts.
- `vite.config.ts`: PWA manifest and offline caching.

## Roadmap

1. ✅ Foundation: app shell, PWA, languages
2. ✅ Image tools: convert, crop, resize, reduce to target KB, form photo/signature
3. ✅ PDF scanner: camera capture, edge detection, perspective fix, scan filter, multi-page PDF (+ Photos to PDF)
4. ZIP tools and launch

## Deploy

`.github/workflows/deploy-pages.yml` builds and publishes to GitHub Pages on every push to `main`.
One-time setup: repo **Settings → Pages → Build and deployment → Source: GitHub Actions**.
The build uses relative paths, so it also works on any other static host (Netlify, Cloudflare Pages) as-is.

## Analytics (optional)

Anonymous, cookieless counts via [Umami](https://umami.is): visitors, country/state/city, devices, and which tools are used.
Off by default. To turn it on, put your Umami website ID in `src/analytics.config.ts`.
Events sent: screen views, `language`, `result` / `save` / `share` (with the tool id and page count), `install`. File names and contents are never sent.
