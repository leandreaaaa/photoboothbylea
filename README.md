# friendzmas by lea

_little moments, printed memories._

a small, nostalgic web photobooth. step in, strike four poses, watch the strip
print, add final touches (strip colour, paper, an optional seasonal frame,
stickers and gems), then save a png.

**made privately in your browser.** the camera, photos, decorating and
exports all happen client-side. nothing is uploaded anywhere.

## run it

```bash
npm install
npm run dev          # http://localhost:3000
```

production build:

```bash
npm run build
npm start
```

the camera only works on `localhost` or over https. if a visitor blocks the
camera (or has none), they can use **upload photos →** instead.

## the flow

1. **welcome** shows the wordmark, the tagline, a sample strip and **step in**.
2. **booth** gives a 3-2-1 countdown, four poses, a flash toggle and upload photos.
3. **print** slides the strip out of the printer. from here you can decorate, download or retake.
4. **final touches** has the preview on the left and numbered cards on the right:
   canvas, strip colour, frame, paper, stickers and gems.
5. **save** gives two sizes only: **story** (1080 × 1920) and **just the strip** (transparent png).

stickers are movable, resizable, rotatable and removable, with undo. you can also use
delete/backspace, ⌘/ctrl+z and esc. the classic sticker theme is always the default.

## your own backdrops and stickers

drop files into `public/` and they show up as ready-made choices:

```
public/backdrops/            → "lea's pictures" under pick some paper
public/stickers/classic/     → classic tab (loose files in public/stickers go here too)
public/stickers/christmas/
public/stickers/vintage/
public/stickers/playful/
```

png, jpg, webp, gif and svg are supported. transparent png works best for stickers.
`npm run dev` and `npm run build` regenerate the `manifest.json` lists
automatically (or run `npm run manifests`). only use art you made or have
permission to use.

## tweaks

- the year printed on the strip is `STRIP_YEAR` in `lib/brand.js`.
- strip colours, paper colours and frames are also in `lib/brand.js`.
- built-in stickers are original inline svgs in `lib/stickers.js`.
- all the canvas drawing (preview and exports share it) is in `lib/render.js`.
