# Designing Your Own Passport Pages (`public/pages/`)

You have **100% visual control** over the passport artwork! You can design any page in **Figma, Canva, Photoshop, or Illustrator**, export it as a high-resolution PNG, and drop it into `public/pages/` — the 3D passport will automatically wrap your artwork with real cotton-paper normal maps, curved page-turn physics, metallic gold foil detection, and live dual signatures.

---

## 1. Canvas Dimensions (Exact ISO/IEC 7810 ID-3 Ratio)

- **Recommended Export Size:** **`1280 × 1818 px`** (exact `0.704` aspect ratio matching `88 mm × 125 mm`).
- **Format:** PNG (`.png`) — sRGB color profile.
- **Safe Margins:** Keep important text at least **`90 px`** away from outer edges and **`120 px`** away from the spine edge.

---

## 2. Drop-In Filenames (`public/pages/`)

Drop **any** of these files into `public/pages/` (you can override just one page or all of them — any missing file automatically falls back to the built-in artwork):

| Filename | 3D Location | Special 3D Behavior |
| --- | --- | --- |
| `cover.png` | Front Cover (Outer) | **Auto Gold-Foil Detection:** Warm gold pixels (`#D4AF37`–`#FCE79C`) automatically get metallic sheen, clearcoat, and subtle embossed normal relief on top of the pebble leather! |
| `signature-page.png` | Inside Front Cover (Left of Spread 1) | Live handwritten signatures from `signature_pad` still composite cleanly on top at `x: 430..1110`, `y: 185..360` (Marcos) and `y: 475..650` (Allison). |
| `page-1-biodata.png` | Page 1 Right (Biodata) | Wrapped with cotton-paper fiber normal map & rounded outer corners. |
| `page-2-left.png` | Page 2 Left (Guatemala Spread — Left) | Wrapped with cotton-paper normal map & spine gutter shading. |
| `page-2-right.png` | Page 2 Right (Guatemala Spread — Right) | Wrapped with cotton-paper normal map & rounded outer corners. |
| `page-3-left.png` | Page 3 Left (Santo Domingo Spread — Left) | Wrapped with cotton-paper normal map & spine gutter shading. |
| `page-3-right.png` | Page 3 Right (Santo Domingo Spread — Right) | Wrapped with cotton-paper normal map & rounded outer corners. |

---

## 3. Quick Workflow (Figma / Canva / Photoshop)

1. Create a **`1280 × 1818 px`** artboard.
2. Design freely using your favorite typography, photos, stamps, and textures.
3. Export as PNG and save into `passport-interactive/public/pages/` using the exact filename from the table above.
4. Refresh `http://localhost:5173/` — your custom artwork appears live on the 3D passport immediately!
