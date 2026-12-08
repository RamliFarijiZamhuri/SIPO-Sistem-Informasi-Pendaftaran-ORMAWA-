---
version: alpha
name: Clearday
description: "A bright, airy system for products that turn a pile of data into one clear answer. Near-white pages with a faint blueprint grid, one cobalt blue, headlines in Figtree at medium weight with one phrase in blue, text and every number in Inter. The landing page opens with the sky panel, a full-bleed blue sky photograph with an arched bottom edge that holds the headline while three stacks of solid interface cards in glass rims rise from that edge. From the Clearday design on Foldline (foldline.co)."
colors:
  primary: "#1257E3"
  primary-hover: "#0E46BD"
  primary-pressed: "#0B3A9E"
  on-primary: "#FFFFFF"
  surface: "#FCFCFE"
  surface-card: "#FFFFFF"
  surface-tray: "#EEF2F8"
  tint: "#DCEBFD"
  on-surface: "#0B1220"
  on-surface-variant: "#5A6475"
  sky-top: "#1552C8"
  sky: "#1B63D6"
  sky-low: "#4A90EA"
  on-sky: "#FFFFFF"
  on-sky-variant: "#EDF4FF"
  sky-glass: "rgba(11, 18, 32, 0.16)"
  inverse-surface: "#0B1220"
  inverse-surface-hover: "#1B2740"
  inverse-on-surface: "#FFFFFF"
  glass-rim: "rgba(255, 255, 255, 0.28)"
  halo: "rgba(255, 255, 255, 0.36)"
  scrim-sky: "rgba(21, 82, 200, 0.72)"
  scrim: "rgba(11, 18, 32, 0.48)"
  hairline: "rgba(11, 18, 32, 0.08)"
  hairline-strong: "rgba(11, 18, 32, 0.16)"
  hairline-on-sky: "rgba(255, 255, 255, 0.32)"
  outline: "#7C8799"
  outline-on-sky: "#FFFFFF"
  shadow: "rgba(18, 52, 120, 0.14)"
  glass-edge: "rgba(18, 52, 120, 0.10)"
  glow: "rgba(18, 87, 227, 0.32)"
  success: "#176B39"
  success-container: "#DFF5E4"
  error: "#C5221F"
  error-container: "#FDE7E5"
  error-on-dark: "#FFE4E1"
typography:
  display:
    fontFamily: Figtree
    fontSize: 60px
    fontWeight: 500
    lineHeight: 1.08
    letterSpacing: -0.035em
  headline:
    fontFamily: Figtree
    fontSize: 40px
    fontWeight: 500
    lineHeight: 1.15
    letterSpacing: -0.025em
  title:
    fontFamily: Figtree
    fontSize: 24px
    fontWeight: 500
    lineHeight: 1.25
    letterSpacing: -0.02em
  title-sm:
    fontFamily: Figtree
    fontSize: 20px
    fontWeight: 600
    lineHeight: 1.3
    letterSpacing: -0.01em
  figure:
    fontFamily: Inter
    fontSize: 40px
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: -0.03em
  body-lg:
    fontFamily: Inter
    fontSize: 18px
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: -0.005em
  body:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: 400
    lineHeight: 1.55
    letterSpacing: 0em
  label:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: 500
    lineHeight: 1.3
    letterSpacing: 0em
  caption:
    fontFamily: Inter
    fontSize: 13px
    fontWeight: 400
    lineHeight: 1.4
    letterSpacing: 0em
  button:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
  nav:
    fontFamily: Inter
    fontSize: 15px
    fontWeight: 500
    lineHeight: 1.2
    letterSpacing: 0em
rounded:
  xs: 6px
  sm: 10px
  md: 14px
  lg: 20px
  xl: 28px
  pill: 999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  base: 16px
  lg: 24px
  xl: 32px
  xxl: 48px
  xxxl: 64px
  block: 96px
  section: 96px
  arc: 96px
  gutter: 24px
  rim: 8px
  margin: 120px
  container: 1200px
  header: 80px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 48px
    padding: 0px 8px 0px 24px
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
    textColor: "{colors.on-primary}"
  button-primary-pressed:
    backgroundColor: "{colors.primary-pressed}"
    textColor: "{colors.on-primary}"
  button-primary-disabled:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface-variant}"
  button-primary-on-sky:
    backgroundColor: "{colors.inverse-surface}"
    textColor: "{colors.inverse-on-surface}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 48px
    padding: 0px 8px 0px 24px
  button-primary-on-sky-hover:
    backgroundColor: "{colors.inverse-surface-hover}"
    textColor: "{colors.inverse-on-surface}"
  button-secondary:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 48px
    padding: 0px 24px
  button-secondary-hover:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface}"
  button-menu:
    backgroundColor: "{colors.inverse-surface}"
    textColor: "{colors.inverse-on-surface}"
    typography: "{typography.button}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0px 16px 0px 8px
  label-pill:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 32px
    padding: 0px 14px 0px 6px
  chip:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface}"
    typography: "{typography.label}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0px 16px 0px 8px
  chip-selected:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.primary}"
  chip-success:
    backgroundColor: "{colors.success-container}"
    textColor: "{colors.success}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    height: 24px
    padding: 0px 8px
  chip-error:
    backgroundColor: "{colors.error-container}"
    textColor: "{colors.error}"
    typography: "{typography.caption}"
    rounded: "{rounded.pill}"
    height: 24px
    padding: 0px 8px
  icon-tile:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.sm}"
    size: 36px
  ring-node:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.pill}"
    size: 128px
  card:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.lg}"
    padding: 32px
  card-tray:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.xl}"
    padding: 8px
  card-featured:
    backgroundColor: "{colors.sky}"
    textColor: "{colors.on-sky}"
    rounded: "{rounded.lg}"
    padding: 32px
  field:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.md}"
    height: 48px
    padding: 0px 16px
  field-disabled:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface-variant}"
  field-capture:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    rounded: "{rounded.pill}"
    height: 60px
    padding: 0px 6px 0px 24px
  header:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.nav}"
    rounded: "{rounded.pill}"
    height: 64px
    padding: 0px 8px 0px 24px
  nav-group:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.nav}"
    rounded: "{rounded.pill}"
    height: 52px
    padding: 4px
  nav-item-active:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    rounded: "{rounded.pill}"
    height: 44px
    padding: 0px 16px
  menu:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title}"
    padding: 8px 20px 24px
  table-header:
    backgroundColor: "{colors.surface-tray}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.label}"
    height: 44px
    padding: 0px 20px
  table-row:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.body}"
    height: 56px
    padding: 0px 20px
  table-row-selected:
    backgroundColor: "{colors.tint}"
    textColor: "{colors.on-surface}"
  accordion:
    backgroundColor: "{colors.surface-card}"
    textColor: "{colors.on-surface}"
    typography: "{typography.title-sm}"
    padding: 20px 24px
  footer:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.on-surface-variant}"
    typography: "{typography.body}"
    padding: 80px 0px 0px
---

# Clearday

## Overview

Clearday is bright, calm and exact: a near-white page, one cobalt blue and a great deal of air, so that a single answer stands out from the data around it. Blue is spent on one button, one phrase per headline, small icons and the comets on connector lines. Headlines are centred, medium in weight and modest in size, because the sky and the interface cards carry the show. Cards look like the product itself: white faces in pale trays, hairline edges, small chips, real figures. Depth is soft and rare: one float shadow for the showpiece cards, one glow under the main button, glass only on those cards' rims and on the header.

1. **The sky panel (the showpiece).** The landing page's first screen is one full-bleed panel, edge to edge with no inset and square top corners, filled with the sky photograph under `scrim-sky` over a vertical gradient from `sky-top` through `sky` at 60% to `sky-low`. Its bottom edge is one smooth arc: the sides end where the first screen ends and the middle dips `spacing.arc` lower (96px from 1024px, 72px from 768px, 40px below), drawn with an elliptical mask centred on the panel's top edge (horizontal radius 117% of the width from 1024px, 132% from 768px, 168% below; vertical radius the full height). Centred in its upper part sit the header row, a pill label, the `display` headline (at most 880px wide, set as two fixed lines, and it may hold one inline ring mark 0.8em tall, the brand's sun), an intro and one or two buttons (the ink pill and a white secondary), all above the 60% line. From the bottom edge rise three stacks of interface cards built from the product's own screens and read left to right as input, answer, output: the centre stack is one tall answer card, each side stack a 72px chip card over a taller card with 8px between, all three equally wide, the side stacks starting 64px lower. At 1440×900 each stack is 400px wide with 32px between, and the arc cuts the centre card about 480px below its top. Below 1024px only the centre card shows (326px wide at 390px), and the side stacks become two empty faces in their rims behind it (no content), 24px lower and showing 24px on each side. Each card is a solid `surface-card` face at `rounded.lg` inside a glass rim at `rounded.xl` (an 8px rim of `glass-rim` that counts in the width, a 16px backdrop blur, a 1px `hairline-on-sky` edge and a 1px `glass-edge` ring so it stays distinct over white cloud) with the float shadow. Behind the cards' tops lies the halo: an ellipse of `halo` fading to nothing, 1100×400px (520×300px below 1024px), centred 120px below the centre card's top and never reaching the intro. In the sky's outer thirds, from 768px, hang the light rays: on each side a 260px beam with a white core at 17% tilted 24° and a 120px beam at 12% tilted 32°, both leaning outward from just above the top edge, softened with a 10px blur and fading out between 30% and 92% of their length. Over the sky, under the rays, the text and the cards, lies the kinetic grid: square cells of 80px from 1100px (64px from 720px, 56px below) with one vertical line on the panel's centre, 0.5px white lines at 9% with dots of 0.9px radius at 5%, faded out between 38% and 70% of the panel height, clear of the clouds and cards. Within 190px of the pointer the lines light up, thicken and bend toward it: strength (1 − distance/190)³; line colour from white through light blue (176, 212, 255) back to white, opacity 9% + 85% of the strength, width 0.6px + 1.8px × strength; dots grow to 2.5px radius; a soft white light at 10% sits under the pointer; points within 400px move toward it by up to 20px (at most 35% of a cell) on a spring (stiffness 0.05, damping 0.72). Hovering or focusing the hero's primary button pulls the light onto the button (radius 220px). On touch screens a ghost pointer drifts across the panel for 5 seconds once it is in view, and afterwards each tap sends a ring 360px outward over 900ms. The grid fades in over 1.2s, sleeps once settled, pauses off screen, and is one still frame (lines at 8%) with reduced motion, Save-Data or four processor cores or fewer. On load the cards rise 24px and fade in, centre first, 80ms apart, and the pill label, the two headline lines, the intro and the buttons rise 12px and fade in, 600ms each, 80ms apart. From 2.4 seconds in, the showpiece plays the product at work, calmly, only while on screen and the tab is visible, on one scheduler so that one small thing happens at a time: every 4.0–4.4 seconds a new sample input (here a review) slides into the top of the input list (rise 8px and fade, 420ms; the oldest slides out, the list never grows), its source disc flashes `tint` → `primary` and the live dot pulses once; 1.25 seconds later the answer card's read count ticks up and, when the input matches a ranked item, that count rises by one with the count slide and its bar eases in 480ms (capped at a few steps, reset quietly off screen); every second beat (8.0–8.8 seconds) the output card cross-fades and rises to the next output (here the next reply) and its two checks pop. The sky breathes: the photograph, on its own layer, drifts ±0.9vw over 72 seconds each way; each ray breathes ±20% in opacity over 8.2 or 9.2 seconds, out of phase; the headline's ring turns once every 12 seconds. From 1024px with a mouse the stacks shift against the pointer, 8px at the sides and 4px in the centre (half that vertically), eased; the headline block and the halo never move. Below 1024px only the centre card updates. Nothing else decorates the sky: no glass panes, slabs, floating shapes or dither. It appears once, on the landing page only, and a landing page without it is not Clearday; pricing and sign-up open with a centred heading block on `surface` over a patch of blueprint grid, and the dashboard opens straight on its cards.
2. **The flow diagram.** Many sources flowing into one answer, drawn as an exact mirror. From 1024px three source pills stand on the left and three on the right, every pill the same width (248px) and both columns equally far from the centre, where the `ring-node` sits, vertically centred on the columns: a 128px node (112px below 1024px), a white disc inside a 4px ring whose conic sweep runs from `tint` to `primary` and turns once every 10 seconds, holding the ring mark over the product name in Figtree 600 at 17px (15px below 1024px), with the `glow` under it and a soft 340px `tint` glow behind. A source pill is 60px tall (52px under 768px), `rounded.pill`, white fading to a faint `surface-tray` at its foot, with a 1px `hairline` edge and a 1px white line along its top inside, never a drop shadow; it holds a 44px icon disc (34px under 768px; a gradient from white to `tint` with a faint `primary` ring at 12% and a 20px `primary` icon), the source name in Inter 600 at 15px (14px under 768px) and, from 768px, a short `caption` in `on-surface-variant` saying what is read there. Each pill sits against its inner edge and carries a port on that edge: an 8px white dot with a 1.5px `primary` ring, where its curve starts. Smooth curves (1px `hairline-strong`, never elbows) run from the six ports into the node. The flow never stops while it is on screen: on every curve a comet (a 4.5px `primary` head with a faint glow on a 2px fading tail, 64px long, 40px below 1024px) travels from port to node, each at its own speed with a random pause of up to about a second, never in sync; the port flashes `primary` as a comet leaves, and the node gives a soft ripple as one arrives. Every 4.2 seconds the node answers: its ring swells by 5%, one soft wave spreads outward and its glow brightens, then settles. Hovering a pill with a mouse turns its edge `hairline-strong`, brightens its curve and speeds its comets while the other curves dim; nothing depends on it. Under the diagram (72px below from 1024px, 56px below that) the steps sit in one row of three equal, centred columns, each a 36px `tint` disc with a `primary` numeral, a `title-sm` title, a short `body` paragraph in `on-surface-variant` and a tag, joined by a 1px rail along which a soft light travels, crossing the middle step as the node answers. Below 1024px the pills sit in two columns at most 560px wide, two rows above the node and one below, their curves running into the node from above and below, and the steps stack. It sits on a patch of blueprint grid (1px `hairline` squares of 160px, faded out at the edges), is drawn on one canvas measured only on load and resize, pauses off screen or in a hidden tab, and is one still frame with every comet resting mid-line under reduced motion. It may appear once on a long page, never on a form page.
3. **The pill label.** Every section heading block on a marketing page starts with one `label-pill` (28px tall under 768px): a 20px `primary` disc with a white 12px glyph on the left, then two to four words. It appears once per section, above the section headline only; on the sky and on gradient cards it is filled with `sky-glass` with no edge or stroke, set in `on-sky`, and its disc turns `surface-card` with a `primary` glyph.
4. **The two-tone headline.** Every section headline on a light ground sets exactly one phrase of one to three words in solid `primary`; the rest stays `on-surface`, in the same weight, upright. Never on card titles, and never on the sky or a gradient card, where the whole headline is `on-sky`. The phrase never breaks across lines (`white-space: nowrap`), on phones too, so the headline wraps around it.
5. **The tray card.** A showcase card is two shells: an outer `card-tray` and an inner `card` face, and from the face's bottom edge a wash of `tint` rises and fades out at 45% of the height. In a group either every card carries the wash or none does, and a featured card never does. In a row of three the middle card is featured: a `sky-top` to `sky` gradient (`card-featured`), `on-sky` text, 24px taller than its neighbours (12px above and below). On a phone the cards stack in one column at container width, and the featured card moves to the top and keeps its fill.

### Imagery

Clearday's imagery is its own interface: cards, chips, figures and flow diagrams drawn in HTML and SVG with the site owner's real data or data clearly marked as a sample, never pasted screenshots. Photographs have three places only: the sky photograph (the sky panel and the footer's brand word), round portraits of 28 to 40px wherever a person is named (customers beside their quotes, teammates in a seat row, sources in chips), and small square product thumbnails wherever a product is named (36 to 48px, `rounded.sm`, on `surface-tray`). Each photo lies over its initials at the same size, with a 1px `hairline` ring inside its edge, so a missing or failed photo leaves the initials in `primary` on a `tint` disc or tile (a white tile inside a `surface-tray` well). Every portrait and product is shot on the same seamless pale blue-grey backdrop in soft daylight, so the set reads as one on the system's pale grounds. The sky comes as a wide 16:9 crop (from 768px) and a tall 9:16 crop (phones), each sized to cover the panel from its bottom centre with its upper 60% cloudless, graded to the cobalt of `sky-top` and `sky`, and always under `scrim-sky`. That blue grade applies to the sky only: portraits, product pictures and every chart keep their true colours, and status stays green or red. Logos of other companies appear only when they are real customers or integrations, in one colour (`on-surface-variant`) inside `surface-tray` pills. With no photographs at all the page is still complete: the sky panel keeps its gradient, halo, rays and grid, the footer word takes the gradient, people and products show their initials, and the pill label, the two-tone headline and the tray card are type and drawn shapes by nature. Never fill a gap with stock illustration, 3D objects or abstract blobs.

### Shot list

- **1. Sky, wide** — the sky panel from 768px up and the footer's brand word. 16:9, at least 2750px wide, cropped so the top 60% is cloudless.
  A clear midday sky seen straight on: deep cobalt above, a soft bank of white cumulus along the bottom, even light, graded toward `sky-top` and `sky`, clean whites, no vignette.
  Keep out: the sun and any flare, aircraft, contrails, birds, land, buildings, wires, any text.
  Search: blue sky cumulus copy space, clear sky low clouds, minimal cloudscape, sky above clouds. Generate: "A clear deep cobalt-blue midday sky filling the upper 60% of the frame with a soft bank of white cumulus clouds along the bottom, straight-on view, no sun, no aircraft, no land, bright and clean, 16:9."
- **2. Sky, tall** — the sky panel on phones. 9:16, at least 1200px wide, a vertical crop of shot 1 or a second take in the same light.
  The same sky with the clouds confined to the lower 35% and plain blue everywhere above, same cobalt grade.
  Keep out: as shot 1.
  Search: vertical blue sky clouds bottom, portrait sky copy space, tall cloudscape blue. Generate: "A tall vertical photograph of a clear cobalt-blue midday sky with white cumulus clouds only in the bottom third, no sun, no aircraft, no land, 9:16."
- **3. Portrait set** — circles of 28 to 40px beside every named customer and teammate (about nine customers and five teammates for a full landing page). 1:1, at least 512px, framed from the collar up and centred, every person different in age and look.
  One person facing the camera with a calm, friendly, natural expression, in simple everyday clothes, on a seamless pale blue-grey backdrop, soft even daylight from the front, true colours, sharp focus on the eyes.
  Keep out: logos on clothing, name tags, sunglasses, busy rooms, other people, readable text.
  Search: studio portrait plain light background, headshot soft daylight, friendly portrait neutral backdrop. Generate: "A close studio portrait of one person, framed from the collar up and centred in a square frame. <the person: age, hair, clothing in one sentence> Facing the camera, calm friendly expression, natural look. Seamless pale blue-grey backdrop, soft even daylight from the front, true natural colours, sharp focus on the eyes. No text, no logos, no watermark, no props."
- **4. Product set** — square thumbnails of 36 to 48px beside every named product of the sample shop. 1:1, at least 512px, one product centred with generous space around it, seen at a slight three-quarter angle.
  Each product alone on the same seamless pale blue-grey backdrop as the portraits, soft even daylight from the upper left, a gentle soft shadow on the floor, true colours, crisp materials, calm premium catalogue look.
  Keep out: brand names or logos on the product, text, props, hands, people, coloured backdrops.
  Search: product photo plain light grey background, studio product shot soft shadow. Generate: "A studio product photograph of <the product in one phrase>, seen at a slight three-quarter angle and centred in a square frame with generous space around it. Seamless pale blue-grey backdrop, soft even daylight from the upper left, a gentle soft shadow on the floor, true natural colours, crisp detail on the materials. Calm, clean, premium catalogue look. No text, no logos, no watermark, no props, no people."

## Colors

- `primary` — main button fill, the blue headline phrase, links, icon tiles, chart bars, comets; never a page ground, never directly on the sky.
- `primary-hover` — hover fill of the primary button and hover colour of links; never at rest.
- `primary-pressed` — pressed fill of the primary button and pressed links; never at rest.
- `on-primary` — label and arrow disc on `primary` fills; never text on light grounds.
- `surface` — page ground of every page, the footer and the phone menu; never inside the sky panel.
- `surface-card` — card faces, fields, menus, white pills, the floating header; never the page ground.
- `surface-tray` — card trays, wells, pill labels, chips, tags, table headers, disabled fills; never under paragraphs longer than three lines.
- `tint` — the wash in cards, selected rows and chips, initials discs, number discs, quote highlights; never a whole section ground.
- `on-surface` — headlines, body and figures on every light ground and on glass; never directly on the sky.
- `on-surface-variant` — intros, captions, placeholders on light grounds and glass; never on the sky or on `primary`.
- `sky-top` — top of the sky gradient and of the featured and closing card gradients; never under `on-surface` text.
- `sky` — gradient stop at 60% and foot of the card gradients; the lightest ground allowed under white text.
- `sky-low` — bottom of the sky gradient (behind the cards) and the light end of a bar gradient in a chart; never behind text.
- `on-sky` — headline, navigation and labels on the sky and on gradient cards; never on light grounds.
- `on-sky-variant` — intro and captions on the sky (above the 60% line) and on gradient cards; never on light grounds.
- `sky-glass` — fill of the pill label on the sky and on gradient cards; never on light grounds.
- `inverse-surface` — the ink pill: the primary button on the sky and gradient cards, the menu pill and compact in-product actions; never a section ground.
- `inverse-surface-hover` — hover fill of the ink pill; nowhere else.
- `inverse-on-surface` — label on the ink pill; nowhere else.
- `glass-rim` — the 8px frosted rim around a showpiece card, always with the 16px blur; never under text.
- `halo` — centre of the glow behind the showpiece cards; never behind text.
- `scrim-sky` — top colour of the gradient scrim over the sky photograph, in the panel and in the footer word; never a hard-edged box.
- `scrim` — veil under dialogs and the phone menu; never decoration.
- `hairline` — card edges, row dividers, blueprint grid, photo rings; never a field border.
- `hairline-strong` — connector lines, chart axes, secondary-button edge, hovered card edge; never a field border.
- `hairline-on-sky` — edges of glass cards on the sky and row dividers on gradient cards; never on light grounds and never around a pill label.
- `outline` — borders of fields, checkboxes and radios on light grounds, at 3:1; never decoration.
- `outline-on-sky` — edge of the capture field on the sky; never on light grounds.
- `shadow` — the float shadow of showpiece cards, menus, dialogs and the skip link, and at 32% the floating header's shadow; never under list cards.
- `glass-edge` — the 1px ring around showpiece rims (at 8%, around their faces); nowhere else.
- `glow` — the glow under the primary button and the ring node; never under cards.
- `success` — positive status text, valid-field border and icon, the live dot; never decoration.
- `success-container` — fill of positive status chips; never a card ground.
- `error` — error text, error borders and negative status text on light grounds; never on the sky.
- `error-container` — fill of negative status chips; never a card ground.
- `error-on-dark` — error text on the sky, on `primary` and on the ink pill, always with an icon.

On a long page `surface` takes about 80%, card faces and trays about 12%, the sky about 6% (one first screen plus gradient cards), `primary` under 3% and the ink pills well under 1%; short pages and the dashboard have no sky apart from one featured card. On `surface`, `surface-card`, `surface-tray` and `tint` the text is `on-surface` or `on-surface-variant`, and `primary` is allowed for links and the headline phrase; on the sky and on gradient cards the text is `on-sky` or `on-sky-variant` only. Errors always carry an icon beside the words. Text on the sky photograph stays on the photograph: the picture is cropped so the text sits on cloudless blue, and `scrim-sky` runs as a soft gradient from the top edge, holding 52% opacity at 46% of the panel height and fading to nothing at 72%, never as a box, bringing the headline to at least 3:1 and all other text to 4.5:1. Green and red are status colours for data and form states, not accents: in a chart a spike or high value is a deeper `primary`, and red appears only in the status chip beside it; there is no second accent and no dark page ground.

## Typography

Two families: Figtree for `display`, `headline`, `title` and `title-sm`, and Inter for everything else, including every number. The stacks are `"Figtree", "Inter", system-ui, -apple-system, "Segoe UI", sans-serif` and `"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`. Load both from Google Fonts in one request with `display=swap`, weights 500 and 600 for Figtree and 400, 500 and 600 for Inter, after a preconnect to the font host. Sizes are fluid from 390px to 1440px and stay at the token on wider screens; on a phone a role may wrap further than its 1440px line limit. Apart from the footer's brand word, no type spans the page, and none may be added. Body text runs 45 to 72 characters per line, and an intro under a headline is at most 560px wide and centred with it. Numbers are always Inter with `font-variant-numeric: tabular-nums lining-nums`, and a unit or period after a figure is set in `caption` on the same baseline, while a currency sign before it is Inter 600 at 55% of the figure size, top-aligned, in the figure's colour. Headlines and titles use `text-wrap: balance` and paragraphs `pretty`; no headline or intro ends on a single word at any width. Title Case keeps articles, conjunctions and prepositions of up to three letters in lower case; nothing is set in all capitals, nothing is italic, and links follow the Text link component.

- `display` — the landing page's hero headline only; Title Case; 2 lines; `clamp(36px, 2.286vw + 27.09px, 60px)`.
- `headline` — section headlines and the first headline of pricing and sign-up; Title Case; 2 lines; `clamp(28px, 1.143vw + 23.54px, 40px)`.
- `title` — card titles, plan names, phone-menu links; Title Case; 2 lines; `clamp(20px, 0.381vw + 18.51px, 24px)`.
- `title-sm` — small card titles, step titles, email subjects, dashboard panel titles, accordion questions; sentence case; 2 lines; `clamp(18px, 0.19vw + 17.3px, 20px)`.
- `figure` — prices and key figures in cards and dashboard panels; 1 line; `clamp(30px, 0.952vw + 26.3px, 40px)`.
- `body-lg` — the intro under a headline; sentence case; 2 lines; `clamp(16px, 0.19vw + 15.3px, 18px)`.
- `body` — paragraphs, card text, table cells, field text; sentence case; 6 lines in a card; `clamp(16px, 16px, 16px)`.
- `label` — pill labels, chips, field labels, table headers; Title Case; 1 line; `clamp(14px, 14px, 14px)`.
- `caption` — helper and error messages, units, footnotes; status chips and tags take it at weight 500; sentence case; 2 lines; `clamp(13px, 13px, 13px)`.
- `button` — buttons and standalone text links; Title Case; 1 line; `clamp(15px, 15px, 15px)`.
- `nav` — header navigation; Title Case; 1 line; `clamp(15px, 15px, 15px)`.

## Layout & Spacing

- Container: 1200px at most, centred; side margins are 20px at 390px (container 350px), 32px at 768px (704px), 120px at 1440px (1200px) and 360px at 1920px (1200px).
- The sky panel ignores the container and runs edge to edge; its height is the viewport height, never under 640px or over 900px, plus `spacing.arc`, which only the middle of the arc reaches.
- The showpiece's card row is `min(1264px, 100% - 128px)` wide and centred from 1024px, the three stacks shrinking together; below 1024px the centre card is `min(400px, 100% - 64px)`.
- Columns: 12 with a 24px gutter from 1024px, 8 with a 20px gutter from 768px, 4 with a 16px gutter below.
- Gaps come from the `spacing` scale (4 to 96px); fluid gaps run between two of its steps, and the stepped values this file names (such as 80px between sections on tablets) are the only others. `spacing.arc` (96px) is only the depth of the arc.
- Between sections: 96px from 1024px, 80px from 768px, 64px below; inside a heading block the pill label, headline and intro are 16px apart and the content starts 48px below.
- Alignment: heading blocks are centred and at most 760px wide; a section that pairs text with one card may split 6 and 6 columns with the text left-aligned; text inside cards is left-aligned.
- Header: fixed to the top of the viewport on every page; at the top of the sky it is an 80px row (64px under 768px) with side padding of 20px, 32px from 768px and 48px from 1200px; once the page scrolls it becomes a floating pill (see Header and navigation).
- Anchored sections take a `scroll-margin-top` of the header height plus 16px: 96px, and 80px under 768px.
- First screen at 1440×900: the panel, 900px tall at its sides, holding header 80, gap 48, pill label 32, gap 16, headline 130 (two lines), gap 24, intro 54 (two lines), gap 32, buttons 48, gap 48 and the cards; the middle of the arc continues 96px below the fold, so the first screen invites the scroll.
- First screen at 390×844: the panel, 844px tall at its sides, holding header 64, gap 32, pill label 28, gap 12, headline 121 (three lines), gap 16, intro 72 (three lines), gap 24, two stacked buttons of 48 with 12 between (side by side from 600px), gap 32 and the cards; the middle of the arc continues 40px below the fold.
- A long page (the landing page) is the sky panel followed by sections at the section gap, with at most one flow diagram among them, and ends with the closing card (see Card) before the footer.
- A short flat page (pricing, sign-up, sign-in, contact) has no sky panel and no diagram: its heading block starts 64px under the header (48px on phones), blocks are 64px apart, a form is one column of at most 440px inside a tray card, and the page should end within two screens at 1440×900.
- The dashboard is a 12-column grid of flat cards with 24px between cards and 48px between groups; it has no heading block, no pill label, and the wash on one answer card per screen at most.
- No sideways scroll from 320px to 1920px: the sky panel, chip trays, logo rows, blueprint grid and connector lines are clipped by their own section (`overflow-x: clip` on it), and a row that is too long wraps or fades out under a mask to `surface`.
- At 320px the container is 280px wide and every fixed width above becomes a maximum.

## Elevation & Depth

Most surfaces are flat: a card is separated from the page by its tray and a 1px `hairline`, never by a shadow. One float shadow exists, `0 24px 48px -16px` in `shadow`, for the showpiece cards, menus, dialogs and the skip link only; the floating header pill has its own softer one (`0 14px 36px -18px`, the `shadow` hue at 32%), and the primary button and the ring node carry `0 12px 24px -6px` in `glow`. Glass (a backdrop blur over translucent white) exists only on the showpiece rims (16px blur, `glass-rim`, `glass-edge`), on the navigation group over the sky (12px) and on the floating header pill (20px). Nothing overlaps except the showpiece cards cut by the arc, the floating header over the page and small tags set on a card's edge. Stacking from bottom to top: page ground, blueprint grid and connector lines, cards and content, sticky header, `scrim`, phone menu or dialog. The focus ring is a 2px outline with a 2px offset that follows the component's own radius: `primary` on `surface`, `surface-card`, `surface-tray` and `tint`; `on-sky` on the sky, on gradient cards and around the ink pill. A field shows focus as a 2px `primary` border plus the same ring, so its rounded shape is kept.

## Shapes

The radius scale: `xs` for checkboxes, chart bars and focus on text links; `sm` for icon tiles, thumbnails and fills inside a well; `md` for fields, wells and small cards inside cards; `lg` for card faces; `xl` for trays, showpiece rims and the closing card; `pill` for buttons, labels, chips, tags, the navigation group and the floating header. A tray's radius always equals its face radius plus the 8px rim. Images have four shapes only: the arched sky panel, the letters of the footer word, portrait circles and rounded product squares (sizes in Imagery). The brand mark is the ring: a circle whose conic sweep runs from `tint` to `primary` (from white at 42% to white on the sky and on `primary`), cut to a stroke about a sixth of its size (4px at 24px); it is the logo in the header, footer and phone menu, the glyph of the product's icon tile, the centre of the ring node and the headline's sun. Icons are line glyphs with round caps and joins, 20px in a 24px box at a 1.5px stroke (smaller glyphs at 1.75–2px), in `primary` or `on-surface-variant`; inside an `icon-tile` the glyph is `on-primary`, and on a featured card the tile becomes a `surface-card` disc with a `primary` glyph.

## Components

### Header and navigation

- `header`: the ring mark (24px) and the product name in Figtree 600 at 23px on the left, navigation centred in a `nav-group` whose items are 44px tall with 16px side padding, and one button on the right; the current page is `nav-item-active` (a one-page landing page marks none). A "Skip to Content" link, a white pill with the float shadow, appears at the top left on keyboard focus.
- At the top of the sky the header row is see-through and the group is a calm glass pill: white at 12%, a 12px backdrop blur, a 1px white edge at 22% and a faint white line at 26% along its top, with no glow and no shadow. Its items are `on-sky`, a hovered item adds 14% white, the current item is a `surface-card` pill with `on-surface` text, and the button is a white secondary.
- Once the page has scrolled more than 8px the whole header becomes one floating glass pill, `header`, within 320ms: 14px from the top, at most 1120px wide with at least 24px clear on each side, 64px tall (under 768px: 8px from the top and sides, 60px tall, 16px left padding), `rounded.pill`, white at 76% with a 20px backdrop blur and saturation 1.4, a 1px ink edge at 6%, a white top line and its soft shadow. Inside it the group drops its own fill, edge and blur, items turn `on-surface` with a `surface-tray` hover (the current item a `surface-tray` pill), the mark turns blue, the button takes the primary fill and glow (still without a disc) and focus rings turn `primary`. At the very top it spreads full width and see-through again; on a page without the sky panel it is always the pill.
- States: focus-visible shows the ring for its ground; pressed underlines the label at a 4px offset; an item is never disabled, it is removed instead.
- Under 1024px the group and the button fold into the menu pill; the header never holds two primary buttons.

### Phone menu

- Trigger: `button-menu`, an ink pill with a leading 28px white disc for the icon and one short word; hover `inverse-surface-hover`, focus-visible ring in `on-sky` on the sky and `primary` elsewhere.
- Open: a full-screen `menu` sheet over `scrim` that fades in and settles 8px down in 320ms (padding 16px 48px 32px from 768px); its header row lines up with the page header and holds the mark and a Close pill, links are set in `title` on rows 56px tall divided by `hairline`, and the primary button runs full width at the bottom.
- States: a row's hover and pressed fill is `surface-tray`; focus-visible ring in `primary`; focus is trapped, Escape, the Close pill and any link close it, and the page behind does not scroll.
- The sheet holds no sky, no cards and no diagram.

### Primary button

- `button-primary`: a pill with a Title Case label, 16px apart from a trailing 32px disc in `on-primary` holding a 16px arrow in `primary`; at least 120px wide, with the `glow` beneath.
- States: hover `button-primary-hover` and the arrow moves 2px right; focus-visible ring; pressed `button-primary-pressed`; disabled `button-primary-disabled` with no disc and no glow.
- On the sky and on gradient cards it is the ink pill, `button-primary-on-sky` (hover `button-primary-on-sky-hover`), with a white disc, an `on-surface` arrow and no glow.
- One primary button per first screen, section, card or form; under 600px (768px in cards) it may run full width.
- A compact action inside product samples (for example Send Reply) is a small ink pill, 36px tall in a 44px hit area, with a 14px label and a 26px white disc; once done it becomes a success chip (`success-container`, a `success` disc with a white check) reading "Sent".

### Secondary button

- `button-secondary`: a white pill as tall as the primary, with a 1px `hairline-strong` edge on light grounds and no edge on the sky or gradient cards; no arrow and no disc.
- States: hover `button-secondary-hover`; focus-visible ring for its ground; pressed adds a 1px `on-surface` edge; disabled takes the `button-primary-disabled` colours.
- It sits beside a primary button or in the header, never alone as the only action of a section.

### Text link

- Standalone: `primary` text in `button` type with a trailing 16px arrow after a 6px gap, inside a hit area 44px tall.
- States: hover `primary-hover` with a 1px underline at 4px offset and the arrow 4px to the right; focus-visible ring with `rounded.xs`; pressed `primary-pressed`; disabled `on-surface-variant` without the arrow.
- A link inside body text is `primary`, always underlined, without an arrow; on the sky and on gradient cards a link is `on-sky`, always underlined.
- A card holds at most one text link, at its bottom left.

### Label

- `label-pill` is signature 3 and is not interactive, so it has no states; `chip` is its interactive sibling for filters and tabs, with a leading 28px disc or icon.
- Chip states: hover `surface-card` with a 1px `hairline-strong` edge; focus-visible ring; pressed and selected `chip-selected`; disabled `on-surface-variant` text on `surface-tray`.
- A tag is a quiet 24px pill in `surface-tray` and `on-surface-variant` (white inside a `surface-tray` well) with an optional 14px icon, for a small fact beside a title or figure; it is not interactive.
- `chip-success` and `chip-error` mark status in data, are not interactive, and always carry a sign or a word, never colour alone.
- Chips that belong together sit in a chip tray: a `surface-tray` pill with 6px padding and 6px gaps that wraps into rows with `rounded.lg` on phones.
- A segmented control (tabs that switch one view, or a radio group) is a 52px `surface-tray` pill track, at most 456px wide with 4px padding, holding equal 44px segments of plain `label` text in `on-surface-variant`; the active one is `on-surface` on a white indicator with a 1px `hairline` ring that slides to it in 320ms, hover changes only the text colour and pressed turns it `primary`. Under 480px the labels shorten (for example "2 Nov"). Arrow, Home and End keys move between segments.
- A change chip beside a figure shows its direction with an arrow and a number: a rise in a bad measure (complaints) is `error` on `error-container` with ↑, a fall is `success` on `success-container` with ↓, and a new entry reads "new" in `primary` on `tint`.

### Card

- A `card` face inside a `card-tray` (signature 5), with 24px padding under 768px; inside, from the top: icon tile, `title`, `body` in `on-surface-variant`, then one text link or one figure.
- A dashboard panel is the face alone with a 1px `hairline`: no tray, no wash, no shadow, `title-sm` for its title.
- When the whole card is a link: hover turns the face's edge to `hairline-strong` and lifts the wash to 60% of the height; focus-visible puts the ring on the tray; pressed fills the tray with `tint`; disabled sets all text in `on-surface-variant` and removes the wash.
- A tray never sits inside another tray.
- The sample email shows the product's output as a real email (here the Monday summary) in one tray card with the wash, 24px under a segmented control that switches its view: a slim header (the mark in an icon tile, sender and recipient, day and time, a "Sample data" tag), a `title-sm` subject naming the main finding over a `caption` line, then two `surface-tray` wells at `rounded.md` of equal height, side by side from 768px (a ranked bar list, and the item most affected: thumbnail, count in `figure`, change chip and a six-point trend line, 2px `primary` over a `primary` wash fading from 16%, white points ringed in `primary` and a filled last point), then two customer quotes in equal white cards at `rounded.md` with a 1px `hairline` ring. The complaint phrase in a quote carries a `tint` highlight, and a `surface-tray` well at `rounded.sm` under it holds the suggested reply and the compact Send Reply action, which folds the suggestion into one line, "Reply posted to <source> · just now"; nothing is really sent, as a footnote under the card says.
- The closing card ends the landing page before the footer, as a bookend to the sky panel: container wide, `rounded.xl`, the `sky-top` → `sky` gradient, padding 104px by 80px at 1440px (48px by 32px on phones), 40px above and below the buttons. Inside, centred: a pill label on `sky-glass`, the headline whole in `on-sky` (no blue phrase), the intro in `on-sky-variant`, the ink pill primary and a white secondary (stacked under 600px, at most 400px wide), and up to three short check items in `on-sky`. Its decoration is the sky's kinetic grid again (the same code and look, with cells of 64px from 1100px, 56px from 720px and 48px below, centred both ways, clipped by the card's corners, no downward fade, the primary button as its magnet), knocked out behind every block of text (the block plus 20px, blurred 10px) so all text stays at least 4.5:1 even with the lines fully lit, plus one soft white glow at 8%, about 960×420px, centred behind the heading block. Nothing sits in one corner only: the card is symmetric. No blueprint grid, no glass and no date or countdown line.

### List of items

- Two to six tray cards on the grid: 2 make one row of two; 3 make one row of three with the middle card featured; 4 make two rows of two; 5 make one full-width card above two rows of two; 6 make three rows of two.
- From 768px to 1023px everything is two columns, and with 3 or 5 items the featured or first card spans both columns on the first row; under 768px it is one column.
- Cards in a row share one height, except the featured middle card, which stands 24px taller; states are those of Card; a full-width card places its text left and its figure, chips or diagram right.
- More than six items become a table, not a longer grid.
- A features section of five or six items is a bento instead, with 24px gaps. From 1024px it is a 12-column grid: a 7-column card beside a 5-column side holding two shorter cards stacked to the same total height, over a row of 4 + 4 + 4; from 768px it runs full, pair, pair, full; below that, one column. Every bento card is a tray card with the wash and no featured fill (24px face padding up to 1279px), holding a `title` (a tag such as "Pro" may follow it), one or two lines of `body` in `on-surface-variant`, and, 24px below, a vignette: a small live piece of the product's own interface drawn in HTML inside a white panel at `rounded.md` with a 1px `hairline` ring and 20px padding, such as a chart raising an alert, items dropping into ranked rows, quotes being tagged (`primary` on `tint`) or a reply typing itself. In each row the cards share one height: title and text at the top, the vignette anchored to the bottom on a shared baseline (a two-row subgrid), no card left empty and none crammed. Each vignette has one motion that shows what the product does: it plays once, within about 2.8 seconds, when half of it enters the view, and plays again on mouse hover; at most two vignettes loop gently while on screen and the tab is visible (for example teammates taking turns, a reply typing at 40ms a character and being sent), and hover speeds them a little. Hover also turns the card's face edge `hairline-strong`; there is no shadow and no scaling. Vignettes use only the system's tokens and are `aria-hidden` while the card's text carries the meaning; with reduced motion each shows its finished state, with no loop and no typing.

### Form field

- `field` with its label above in `label` at 8px, a 1px `outline` border and an `on-surface-variant` placeholder; a select adds a 20px chevron, a textarea is at least 120px tall with 12px 16px padding, and a checkbox or radio is a 22px box (`rounded.xs`, round for radio) in a 44px hit area, filled `primary` with an `on-primary` mark when checked.
- States: hover border `on-surface`; focus-visible 2px `primary` border plus the ring; disabled `field-disabled`; error a 2px `error` border and a message below in `caption` in `error` with a 16px icon, tied to the field by `aria-describedby`; success a 2px `success` border with a check icon at the right.
- The only field allowed on the sky is `field-capture`: a pill with an `outline-on-sky` edge and the ink pill nested 6px inside it; its message is `on-sky-variant`, or `error-on-dark` with an icon.
- A form is one column with fields 16px apart and one full-width primary button at the end.

### Table or price row

- `table-row` rows with the label left in `body` and the value right in `body` at weight 500, a 1px `hairline` between rows, a `table-header` on top, the whole group inside one tray card.
- A price is the amount in `figure`, its currency sign as Typography sets it and its period ("/ month") in `caption` in `on-surface-variant`, 6px after it, under a plan name in `title`; every amount comes from the site owner, and a missing price shows no placeholder number.
- Plan cards carry no wash and no icon tile, and sit on one shared subgrid, so every part lies on the same line across the cards: name, price, a one-line description, a divider, the same comparison rows in the same order, and the button pinned to the bottom. A comparison row is at least 48px with the feature left in `body` and its value right: a figure or short text, a ✓ in `primary` (`on-sky` on the featured card), or a quiet dash drawn as a 14px line (not a dash character), labelled "Not included" for screen readers (never a red cross); a row the plan lacks sets its label in `on-surface-variant` (`on-sky-variant` on the featured card). Rows are separated by 1px `hairline` (`hairline-on-sky` on the featured card). The featured middle card may carry a faint static grid of white lines at 7% in 40px cells that fades out downward. Under the cards one centred `caption` line restates only true facts.
- A plan picker above the cards asks one question whose answer points to a plan (for example "How many stores do you run?"): the question in `label` and `on-surface-variant`, then a radio group drawn as the segmented control 32px above the cards, with the middle plan as its default. The chosen plan's card gets a 2px `primary` ring 6px inside its face at `rounded.md`, with a 24px "Best fit" tag centred on its top edge in `tint`, `primary` text and a 2px ring of the same colour (ring and tag white on the featured card); when the answer changes, ring and tag travel to the new card in 380ms with the system easing, and the change is announced politely ("Best fit: Team"). Other cards are never dimmed or hidden.
- States of a selectable row: hover `surface-tray`; focus-visible ring inside the row; pressed and selected `table-row-selected`; disabled text in `on-surface-variant`.
- Under 768px a table with more than two columns turns each row into stacked label and value pairs.
- A ranked bar list shows a few ranked items without a table: per row a rank number in `caption` (weight 500, `on-surface-variant`), the label in `body` at weight 500, a change chip, the count in Inter 600 with tabular figures, and a 6px `primary` bar on a track one step off its ground (`surface-tray` on white, `surface-card` inside a well); no header row and no dividers. When the ranking changes, rows move to their new places and a row that drops out fades where it stood.

### Accordion

- Items share one tray card: `accordion` rows at least 64px tall (18px by 20px padding under 560px), each led by its number (01, 02 …) in Inter 500 at 14px with tabular figures in `on-surface-variant`, the question in `title-sm`, and a trailing 32px `surface-tray` disc holding a 16px plus that turns 135° into a cross, with a 1px `hairline` between items.
- The answer is `body` in `on-surface-variant`, at most 68 characters wide (31.5em), indented 64px under the question text from 560px, with 24px below it. Where it helps, the answer ends 16px lower with one small visual in a `surface-tray` well at `rounded.md` that shows the answer with the product's own pieces (source discs, setup steps on a rail, a mini sample output, a plan ladder of meters); visuals use only facts the page states and are `aria-hidden` when the text already says the same.
- States: hover (mouse only) fills the row with `surface-tray` and turns its disc `surface-card`; focus-visible ring 4px inside the row; pressed fills the disc with `tint`; open fills the disc with `primary` and its glyph with `on-primary`; a disabled row is `on-surface-variant` without a disc.
- The whole row is the button; one item is open at a time and the first starts open; Arrow keys, Home and End move between questions. Opening and closing animate the height in 320ms with the system easing; the answer and its visual fade in and rise 6px (closing fades out in 160ms), and the visual plays one short effect (a rail drawing, bars growing, meters filling, about 640ms). The open item is marked by its number turning `primary` and a 2px `primary` rail growing down its left edge inside the tray. With reduced motion everything opens and closes instantly.
- An FAQ section has a centred heading block and one accordion tray centred below it, at most 800px wide, followed 32px lower by one centred line, "Still have a question?", with a text link to the site's real contact address.

### Footer

- `footer` with no top line, 80px below the closing card (72px from 768px, 56px below): the mark alone in a 44px round hit area and a tagline of at most two lines in `caption` on columns 1–4 of the 12-column container, and two to four link columns of equal width and equal gaps on columns 7–12 (from 768px all in one row; on phones two columns, the first group beside the rest stacked), with headings in `label` and `on-surface`.
- 48px lower, under a 1px `hairline`, the closing row in `caption`: © and the brand on the left, an optional note centred (here the sample-data note), and a "Back to Top" text link with a small up arrow on the right (all stacked and centred on phones).
- The page ends on the sky: the brand word, very large (Figtree 500, letter-spacing −0.05em, 22vw, 24vw under 768px, at most 330px), centred across the container 64px below the closing row (48px under 768px), its letters filled with the wide sky photograph and its scrim through `background-clip: text` (cobalt above, white cumulus in the lower part of the letters). The page's bottom edge cuts off the lowest 15% of the word, like a horizon. Without the photograph the letters take the `sky-top` → `sky` → `sky-low` gradient, and without `background-clip: text` they are solid `sky`. The photograph drifts sideways about 4.5% over a 56-second cycle, only while the word is on screen, and is still with reduced motion. The word is `aria-hidden`; it is the only oversized wordmark in the system and appears only here.
- Links are `body` in `on-surface-variant` in hit areas 44px tall; hover `on-surface` with an underline that sweeps in from the left in 160ms (instant with reduced motion); focus-visible ring in `primary`; pressed `primary-pressed`; the footer has no disabled links.
- The footer holds no cards, no social icons and no newsletter form unless the product really has them.

### Motion

One easing curve serves everything: `cubic-bezier(0.22, 1, 0.36, 1)`. Three base durations: 160ms for colour and arrow changes on hover and press, 320ms for the accordion, the phone menu, the header's change into a pill and segmented controls, and 640ms for the showpiece cards rising and for single steps inside vignettes (a bar growing, a chip sliding up 8px, a highlight sweeping in). Measured exceptions: the hero text rises in 600ms, the plan picker's ring and tag travel in 380ms, and inside the sample email rows re-rank and bars ease in 480ms, a changing count slides 0.45em and cross-fades (200ms out, 360ms in), the trend line redraws in 560ms, text cross-fades (160ms out, 320ms in) and a highlight sweeps in over 640ms. Headlines, the halo, the blueprint grid and figures never move on their own: no parallax, no count-up numbers. Only these move by themselves, each only while on screen and the tab is visible: the live showpiece and its kinetic grid (signature 1), the closing card's grid, the flow diagram (signature 2), at most two looping bento vignettes, the sky inside the footer word, and the sample email's view switch, which advances every 6 seconds, oldest to newest and round again, with a thin progress line under the active segment, pauses while the pointer or focus is in the email, and stops for good at the first hover, click, key press or focus on the switch or a Send Reply (only switches the visitor makes are announced). With reduced motion every change becomes an instant swap or a 160ms fade, everything that moves by itself shows one still, finished frame (the showpiece with no entrance, the grids still, comets mid-line), and the sample email opens on its newest view with no autoplay.

## Do's and Don'ts

**Do**

- Do open the landing page with the sky panel, and build its three card stacks from the product's real screens, hidden from screen readers and not focusable.
- Do start every marketing section with one pill label, then the headline, then an intro of at most two lines.
- Do colour exactly one phrase of one to three words in each section headline on a light ground in solid `primary`.
- Do set every number in Inter with tabular figures, and take every price and figure from the site owner.
- Do keep all text on the sky above the 60% line and test it against the lightest pixel behind it: 3:1 for the headline, 4.5:1 for the rest.
- Do wrap every showcase card in its tray, with the tray radius equal to the face radius plus 8px.
- Do keep the showpiece card faces solid; the arc cuts them cleanly, with no fade or see-through face.
- Do keep the flow diagram calm, continuous and exactly mirrored, with one centre and one comet at a time per curve, never in sync.
- Do make every interactive target at least 44px tall, including chips, footer links, compact actions and checkboxes.

**Don't**

- Don't use gradient text (the footer's sky-filled word aside) or an italic accent word.
- Don't put a pill label above card titles, form titles or dashboard panels.
- Don't add an arrow to secondary buttons, chips or navigation items; only primary buttons and standalone text links carry one (a change chip's ↑ or ↓ is data, not an arrow).
- Don't use emoji as icons; use the line glyphs.
- Don't put the float shadow on list cards, pricing cards, form cards or dashboard panels.
- Don't set three identical cards in a row: in a row of three the middle card is featured, and every other count uses rows of two; the bottom row of a features bento is the one exception.
- Don't invent statistics, ratings, customer counts, testimonials or logos; leave the block out when the owner has no real figure.
- Don't add a second accent colour, a dark page ground, a second sky panel or decorative glass panes; the closing card is a gradient card, not a sky.

<!-- Clearday DESIGN.md v1.0.0 · Foldline · https://foldline.co/design-md/clearday
     License FL-16FD7-C765F: for your personal projects (a Premium plan adds client and commercial work). Don't resell or share this file.
     https://foldline.co/license -->
