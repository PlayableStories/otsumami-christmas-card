# The Regular: art prompts for rendered assets

Use this sheet to replace the card's SVG placeholders with rendered art, one image per asset.

For every asset, give your image tool **two images and one prompt**:

1. **Style reference:** `assets/reference/style-reference.jpg` (the Otsumami Japan logo). It decides the *look*.
2. **Guide:** the matching file in `assets/reference/guides/`. It decides the *content, framing and angle*.
3. **Prompt:** the shared style block below, then the asset's own prompt.

How to attach them in different tools:

- **ChatGPT or Gemini:** attach both images, then paste the prompt.
- **Midjourney:** use the guide as an image prompt and the style reference with `--sref`.
- **Firefly:** use the guide as the *Composition* reference and the logo as the *Style* reference.

See `guides-overview.png` for all the guides on one sheet.

Send the results back as PNGs. I'll remove plain backgrounds, trim, resize and wire them into the game.

---

## Shared style block (paste at the start of every prompt)

> Hand-drawn Japanese comfort-food illustration in exactly the style of the attached logo: bold black brush-ink outlines with slightly uneven, tapering line weight; flat colour fills with a light watercolour and paper texture; small white highlight strokes on shiny surfaces; warm, friendly, slightly cartoonish. Palette: sun red #d32f27, indigo #24427c, deep navy #1d2232, cream #fbf7ef, golden katsu #d9973a, egg yellow #f6c33c, spring-onion green, warm skin tones. Lighting from the top left. Follow the attached guide image for the content, composition, angle and proportions. Keep the same framing as the guide. No text, no logos, no watermark, no border.

**For single objects (everything except the two backgrounds and the chef), also add:**

> Isolated object centred on a plain pure white background (#ffffff), no shadow on the background, nothing else in the frame.

---

## Must-have assets (14)

| # | File name | Guide | Shape |
|---|---|---|---|
| 1 | `bg-street.png` | `bg-street.png` | 4:3 landscape |
| 2 | `bg-kitchen.png` | `bg-kitchen.png` | 4:3 landscape |
| 3 | `cutlet-chicken.png` | `cutlet-chicken.png` | about 2:1 |
| 4 | `cutlet-aubergine.png` | `cutlet-aubergine.png` | about 2:1 |
| 5 | `pot-of-oil.png` | `pot-of-oil.png` | about 2:1 |
| 6 | `chopping-board.png` | `chopping-board.png` | about 2:1 |
| 7 | `knife.png` | `knife.png` | tall, 1:4 |
| 8 | `pan-with-tare.png` | `pan-with-tare.png` | about 2.4:1 |
| 9 | `egg-layer.png` | `egg-layer.png` | about 2:1 |
| 10 | `lid.png` | `lid.png` | about 2:1 |
| 11 | `rice-bowl.png` | `rice-bowl.png` | about 3:2 |
| 12 | `chef-handover-chicken.png` | `chef-handover.png` | square 1:1 |
| 13 | `chef-handover-aubergine.png` | your result for 12 | square 1:1 |
| 14 | `egg-bowl.png` | `egg-bowl.png` | about 3:2 |

### 1. bg-street.png: panel 1 background

> A railway-arch food stall at night in winter, seen from the street, front view. Dark indigo brick wall around a big rounded arch. Inside the arch, a small wooden stall counter glows warmly. Three red noren curtain panels hang across the top of the opening, **left completely blank**. A red paper lantern hangs at the top left, **blank**. Cold blue night outside, warm amber light inside. Leave the bottom-right quarter fairly simple: an order ticket is placed there by the game.

*Notes: the game adds the snow, the order ticket, and the おつまみ / 和 lettering on top, because image tools garble Japanese text. Keep the curtains and lantern blank.*

### 2. bg-kitchen.png: background for the cooking panels (2–6)

> A calm, almost empty kitchen backdrop: a cream plaster wall filling most of the frame, and along the bottom edge a narrow counter edge tiled in indigo seigaiha wave pattern with a black ink line on top. Very simple and quiet, as a background for food illustrations placed on top.

*Notes: keep the middle empty. Pots, pans and bowls are placed on top by the game.*

### 3. cutlet-chicken.png

> A single whole tonkatsu-style breaded chicken cutlet, seen from directly above, lying flat. Golden-brown crunchy panko crust with visible crumbs, a few darker crisp spots and a soft highlight. Irregular organic oval outline in bold ink.

*Notes: draw it fully golden. The game makes it pale before frying and slices it in code.*

### 4. cutlet-aubergine.png

> A single breaded aubergine (nasu) katsu, seen from directly above, lying flat: a long narrow oval slice of aubergine coated in golden panko crust, with a thin line of deep purple aubergine skin showing along the top edge. Bold ink outline.

### 5. pot-of-oil.png

> A deep black cast-iron frying pot seen from the front at a slight angle from above, with two short side handles, filled with hot golden frying oil with a few shiny highlight lines on the surface. Nothing in the oil.

### 6. chopping-board.png

> A thick rectangular wooden chopping board, seen from slightly above, with visible wood grain and a darker front edge showing its thickness. Empty.

### 7. knife.png

> A Japanese kitchen knife pointing straight down, blade at the bottom and dark wooden handle with two metal rivets at the top. Steel blade with a bright highlight stripe. Seen flat from the side.

### 8. pan-with-tare.png

> A small round black iron oyakodon pan seen from slightly above, with a short wooden handle sticking out to the right. Inside: glossy brown sweet tare sauce with thin slices of soft white onion. Nothing else in the pan.

*Notes: the handle **must** stick out to the right, as in the guide. The game's "hold to pour" ring sits just above it.*

### 9. egg-layer.png

> A loose, flat layer of softly set beaten egg, as poured over katsudon, seen from above: glossy bright yellow with swirls and streaks of white, uneven wavy edges, a couple of small shiny highlights. Only the egg, no pan, no food underneath.

### 10. lid.png

> A round domed stainless steel pan lid with a small dark wooden knob on top, seen from the front at a slight angle. Cool silver-grey with strong white reflection streaks. Plain lid, no steam.

*Notes: the game fogs the lid and writes the message on it. Keep the dome's surface clean and fairly flat in tone.*

### 11. rice-bowl.png

> A Japanese donburi bowl seen from the front at a slight angle from above, exactly like the bowl in the attached logo: a white band around the top rim and an indigo body covered in cream seigaiha wave pattern, with a small indigo foot. Filled with a neat dome of fluffy white rice. No toppings.

### 12. chef-handover-chicken.png: final panel

> The friendly chef from the attached logo: round black glasses, grey wavy hair and a short grey beard, indigo bandana with white wave pattern tied at the side, dark navy chef jacket, tan apron straps, a big warm smile with his eyes crinkled. He holds a steaming bowl of chicken katsudon out towards the viewer with both hands, exactly like the logo pose: white-rimmed indigo seigaiha bowl, sliced golden chicken katsu with white meat showing, soft yellow egg, spring onion rings and red pickled ginger on top. A big red dry-brush rising-sun circle behind his head. Cream background. Square composition matching the guide, with room at the top right for a speech bubble.

### 13. chef-handover-aubergine.png

Do **not** generate this one from scratch. Use your result for 12 and ask the tool to edit it:

> Change only the food in the bowl: replace the chicken katsu with sliced aubergine katsu (golden panko crust, pale green-cream aubergine inside, a thin purple skin edge). Keep everything else exactly the same.

---

### 14. egg-bowl.png

> A small white ceramic bowl with a single indigo band, seen from the side at a slight angle from above, full of beaten raw egg (bright yellow with a little shine).

*Notes: keep it a separate small object. It sits at the top right of the pan panel and tilts while pouring, so it can't be part of the pan or the background.*

---

## Optional extras

Generate these only if you have time. The SVG versions already work.

- `sun.png`: "A red dry-brush ink circle like the logo's rising sun, on white."
- `toppings.png`: "A few spring onion rings and thin strips of red pickled ginger, scattered, seen from above."
- Sliced katsu: not needed as an image. The game slices the cutlet itself. `guides/sliced-katsu-chicken.png` is only there to show what the cut faces should look like.

## What stays in code (don't draw these)

- All the Japanese lettering: おつまみ on the curtain, 和 on the lantern, and the sound effects (ジュワ… sizzle, きつね色! golden, ザク crunch, ジュッ, ふわっ fluffy, コトッ clunk, ほかほか steaming hot, するっ slide). The game draws these on top of the art.
- The order ticket with the recipient's name, the snow, the steam, the oil bubbles and the fog on the lid.
- The red tap circles, the swipe cues and the "hold to pour" ring.
- The pale (unfried) cutlet and the slicing: the game makes both from the golden cutlet image.
- The speech bubble and the captions.

## Checklist before you send them

- [ ] Every object is on plain white, with the same angle as its guide.
- [ ] Line weight and colours match across all the images. If one looks off, regenerate that one with the same prompt.
- [ ] No text in the images.
- [ ] Each file is PNG or high-quality JPG, at least 1200 px on the long side.

---

## Re-render: lid (v2)

The first lid was drawn from slightly below, so you see its underside, and its rim is flatter than the pan's. This version must match `pan-with-tare.png` exactly.

**Attach three images:** `style-reference.jpg`, `guides/lid-v2.png` (the lid alone) and `guides/lid-on-pan.png` (how it must sit on the pan). If your tool takes a fourth, add your generated `pan-with-tare.png` too, so it matches the pan's angle and line weight.

**Prompt (after the shared style block):**

> A round domed stainless-steel pan lid with a small dark wooden knob on top, seen from **above at the same angle as the attached pan** (about 35° down), so we see the **top of the dome** and the knob from above, never the inside of the lid. The lid's bottom rim is an oval that exactly matches the pan's rim: about **2.2 times as wide as it is tall**. The front edge of the rim curves downward like the bottom of an oval. The dome is fairly low and rounded, like an oyakodon lid. Cool silver-grey steel getting slightly darker towards the bottom, with one strong white reflection streak on the upper left. Follow `lid-v2.png` for the shape and `lid-on-pan.png` for how it sits on the pan. Isolated object centred on a plain pure white background (#ffffff), no shadow on the background, nothing else in the frame. No text.

**Check before sending:**

- Lay it over the pan (or compare with `lid-on-pan.png`). The rim's left and right ends should line up with the pan's rim, not stick out past it or fall short.
- You should see the outside of the dome and the knob from above. If you can see into the lid, regenerate.

Send back `lid.png`. Transparent or white background are both fine.
