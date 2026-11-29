# Mixora Coffee Builder — Measurement Specification

I inspected the actual layer geometry, layout settings, paints, text properties, and component variants across all five frames. **No designs were changed.**

## Reading conventions

- All dimensions and coordinates are in **pixels**.
- Coordinates are relative to the **top-left corner of the corresponding builder frame**, not the canvas.
- Bounds are written as **`x, y · width × height`**.
- Padding is written as **`top / right / bottom / left`**.
- Corner tuples are **top-left / top-right / bottom-right / bottom-left**.
- Hex colors are 8-bit representations of the stored RGB values. Paint opacity is reported separately.
- Distances calculated from measured bounds are identified as **edge gaps**; these are not necessarily Auto Layout gap settings.
- **UNKNOWN** means the inspected designs do not establish the value.
- The approved styling and the wireframes’ current styling are documented separately. Wireframe styling should not be mistaken for approved final styling.

---

# A. Shared design tokens from the approved reference

Reference: <figma-node-link node-id="631:195">Builder01</figma-node-link>

These are **observed values grouped by semantic role**, not a claim that equivalent named design tokens already exist.

## A1. Colors and effects

| Role | Measured value | Usage |
|---|---|---|
| Main surface | `#FFF9EB` | Page, form panel, preview panel, FAQ |
| Primary foreground | `#27140D` | Text, icons, primary button, footer background |
| Structural border | `#9F8B80` | Panel outlines, FAQ dividers, section rules |
| Accent | `#FF4F9A` | Highlighted heading word, selected lot divider and badge |
| Selected lot background | `#FFF9EB` plus `#FF4F9A` paint at **12% opacity** | Selected first lot |
| Secondary text | `#27140D` at **74% opacity** | Help text, preview labels, unavailable preview value |
| Origin icon background | `#9AE1FA` | Origin badge |
| Processing icon background | `#FC7C3B` | Processing badge |
| Roast icon background | `#FDE00B` | Roast badge |
| Inverse foreground | `#FFF9EB` | Primary button label, footer text and wordmark |
| Icon-frame fill | `#FFFFFF` | Present on the 24 × 24 preview icon frames |
| Shadows, blur, other effects | **None found** | Inspected descendants |

## A2. Typography

All inspected text has **0% letter spacing**.

| Role | Family | Weight/style | Size | Line height | Color |
|---|---|---|---:|---:|---|
| Main title | Boldonse | Regular; numeric weight **UNKNOWN** | 40 | 52 | `#27140D`; “beans” `#FF4F9A` |
| FAQ title | Boldonse | Regular; numeric weight **UNKNOWN** | 40 | 52 | `#27140D`; “beans” `#FF4F9A` |
| Step eyebrow | Inter | Medium 500 | 14 | 18 | `#27140D` |
| Main description | Inter | Regular 400 | 16 | 20 | `#27140D` |
| Main field heading | Inter | Semi Bold 600 | 24 | 28 | `#27140D` |
| Lot-section heading | Inter | Semi Bold 600 | 18 | 22 | `#27140D` |
| Lot names | Inter | Semi Bold 600 | 18 | 22 | `#27140D` |
| Dropdown value | Inter | Medium 500 | 16 | 20 | `#27140D` |
| Helper text | Inter | Regular 400 | 14 | 18 | `#27140D` at 74% |
| Bean-type badge | Inter | Regular 400 | 14 | 20 | `#27140D` |
| Lot metadata and notes | Inter | Regular 400 | 14 | 18 | `#27140D` |
| Estimated-price label | Inter | Medium 500 | 24 | 28 | `#27140D` |
| Estimated-price number | Inter | Semi Bold 600 | 24 | 28 | `#27140D` |
| Estimated-price currency symbol | Inter | Regular 400 | 24 | 28 | `#27140D` |
| Button label and arrow | Inter | Semi Bold 600 | 16 | 20 | `#FFF9EB` |
| Preview attribute label | Inter | Regular 400 | 12 | 16 | `#27140D` at 74% |
| Preview attribute value | Inter | Medium 500 | 14 | 18 | `#27140D` |
| Preview “Not selected” | Inter | Medium 500 | 14 | 18 | `#27140D` at 74% |
| Preview section heading | Inter | Semi Bold 600 | 16 | 20 | `#27140D` |
| FAQ eyebrow | Inter | Medium 500 | 14 | 20 | `#27140D` |
| FAQ question | Inter | Semi Bold 600 | 18 | 26 | `#27140D` |
| Footer group heading | Inter | Semi Bold 600 | 16 | 24 | `#FFF9EB` |
| Footer links and tagline | Inter | Regular 400 | 16 | 24 | `#FFF9EB` |
| Copyright | Inter | Regular 400 | 14 | 20 | `#27140D` |
| Header links | Inter | Regular 400 | 16 | **AUTO**; measured text box 19 high | `#27140D` |

**Text transformation:** the approved main and FAQ titles have an explicit **UPPERCASE** text-case setting. Their stored text is title/sentence case.

## A3. Geometry, borders, and spacing

| Role | Measured value |
|---|---:|
| Desktop frame width | 1440 |
| Main content width | 1344 |
| Outer horizontal margins | 48 each |
| Form-column width | 784 |
| Preview-column width | 560 |
| Column gap | 0 |
| Form-panel padding | `56 / 64 / 56 / 64` |
| Form inner width | 656 |
| Large panel corner radius | 48 |
| Dropdown / primary button / lot-group radius | 30 |
| Selected first lot corners | `29 / 29 / 0 / 0` |
| Unselected last lot corners | `0 / 0 / 29 / 29` |
| Bean badge radius | 10 |
| Preview icon-badge radius | 30 |
| Structural / control borders | 1 |
| Radio inner-ring stroke | 2 |
| Icon path stroke | 1.5 |
| Header bottom border | 1 |
| Common measured gaps | 4, 8, 16, 24, 32, 56, 72 |

**Border placement matters:**

- Form and preview panel outlines: **CENTER**.
- Dropdown, lot-group and FAQ-group borders: **INSIDE**.
- Selected first lot: **bottom border only**, 1 px accent.
- Approved preview composition and taste sections: **top border only**, 1 px structural border.
- Section wrappers also carry horizontal and/or vertical rules. These are additional layers, not a single flattened panel border.

---

# B. Measurement tables for all five frames

## B0. Shared desktop structure

These measurements were confirmed across all five steps.

| Region | Bounds / setting |
|---|---|
| Header | `0, 0 · 1440 × 88` |
| Header inner container | `48, 0 · 1344 × 88` |
| Header column widths | 448 / 448 / 448 |
| Header left-link gap | 24 |
| Header right-control gap | 16 |
| Center logo wrapper | `688, 0 · 64 × 88`; padding `12 / 0 / 12 / 0` |
| Main section | Starts at y = 88; width 1440 |
| Main inner container | x = 48; width 1344 |
| Form column | x = 48; width 784 |
| Preview column | x = 832; width 560 |
| Form content | x = 112; width 656 |
| Form title block | `112, 144 · 656 × 98` |
| Step eyebrow | `112, 144 · 656 × 18` |
| Main title | `112, 170 · 656 × 52` |
| Description | `112, 222 · 656 × 20` |
| Eyebrow → title edge gap | 8 |
| Title → description edge gap | 0 |
| Description → first form section edge gap | 56 |
| Main panel corners | 48 |
| Main panel clipping | Enabled on both columns |

### Header differences

| Step | Left/right navigation regions | Cart control | Profile control |
|---|---|---|---|
| 01 | y = 0; 448 × 88 | `1300, 28 · 32 × 32` | `1348, 22 · 44 × 44` |
| 02 | y = 6.5; 448 × 75 | `1312, 28 · 32 × 32` | `1360, 28 · 32 × 32` |
| 03 | y = 0; 448 × 88 | `1300, 28 · 32 × 32` | `1348, 22 · 44 × 44` |
| 04 | y = 6.5; 448 × 75 | `1312, 28 · 32 × 32` | `1360, 28 · 32 × 32` |
| 05 | y = 6.5; 448 × 75 | `1312, 28 · 32 × 32` | `1360, 28 · 32 × 32` |

The nested cart/profile icon frames measure **23.99147605895996 × 23.99147605895996**, not exactly 24 × 24.

- Approved header rule: 1 px `#9F8B80`.
- Wireframe header rules: 1 px `#000000` at approximately **24% paint opacity**.

## B1. <figma-node-link node-id="631:195">Builder01</figma-node-link> — Choose the beans

### Frame and form measurements

| Element | Bounds | Padding / gaps / notes |
|---|---|---|
| Entire frame | `0, 0 · 1440 × 1808` | Background `#FFF9EB` |
| Main section | `0, 88 · 1440 × 891` | Horizontal padding 48 |
| Main container | `48, 88 · 1344 × 891` | Horizontal; gap 0 |
| Form column | `48, 88 · 784 × 891` | Padding `56 / 64 / 56 / 64` |
| Preview column | `832, 88 · 560 × 891` | Padding 0 |
| Form inner content | `112, 144 · 656 × 779` | Header-to-content gap 56 |
| Country section | `112, 298 · 656 × 132` | Gap 16 |
| Country label/info row | `112, 298 · 237 × 32` | Label `197 × 28`; gap 8; info target `32 × 32` |
| Country dropdown | `112, 346 · 656 × 56` | Padding 16 all sides; radius 30; border 1 `#27140D` |
| Dropdown value | `129, 364 · 62 × 20` | “Ethiopia” |
| Chevron wrapper | `731, 364 · 20 × 20` | Path `12 × 6`; stroke 1.5 |
| Country helper | `112, 410 · 656 × 18` | 8 below dropdown |
| Lot section | `112, 462 · 656 × 273` | Heading-to-group gap 16 |
| Lot heading | `112, 462 · 176 × 22` | “Available coffee lots” |
| Lot group | `112, 500 · 656 × 235` | Radius 30; border 1 `#9F8B80`; gap 0 |
| Selected first lot | `113, 501 · 654 × 117` | Padding 20; text/radio gap 16 |
| Second lot | `113, 618 · 654 × 116` | Padding 20; text/radio gap 16 |
| Lot text columns | `574 × 76` each | Vertical gap 8 |
| Bean badges | `59 × 20` | Horizontal padding 4; radius 10 |
| Lot radio targets | `24 × 24` | At `723, 521` and `723, 638` |
| Price row | `112, 807 · 656 × 28` | 72 below lot-group bottom |
| Continue button | `112, 867 · 656 × 56` | 32 below price; horizontal padding 28; label/arrow gap 8 |

Additional exact spacing:

- Country-section bottom → lot-section top: **32**.
- Country helper bottom → lot-section top: **34**.
- Continue-button bottom → form-panel bottom: **56**.
- Price label: **180 × 28**.
- Price value: **63 × 28**, right-aligned at x = 705.
- Displayed estimate: **390₴**.

### Preview measurements

| Element | Bounds | Internal layout |
|---|---|---|
| Image area | `832, 88 · 560 × 420` | Top corners 48; bottom corners 0; clipped |
| Visible image rectangle | `832, 88 · 560 × 420` | Image fill mode **FILL** |
| Preview description | `832, 508 · 560 × 336` | Padding `24 / 0 / 24 / 0`; gap 0 |
| Attribute row | `832, 532 · 560 × 130` | Padding `16 / 64 / 16 / 64` |
| Each attribute column | `144 × 98` | x = 896, 1040, 1184; horizontal padding 8; gap 4 |
| Icon badges | `56 × 56` | x = 940, 1084, 1228; y = 548; padding 16 |
| Icon frames | `24 × 24` | y = 564 |
| Attribute labels | `128 × 16` | y = 608 |
| Attribute values | Height 18 | y = 628 |
| Composition section | `832, 662 · 560 × 79` | Horizontal padding 64 |
| Composition inner region | `896, 662 · 432 × 79` | Vertical padding 16; gap 8; top border 1 |
| Composition heading | `896, 679 · 432 × 20` | Placeholder state |
| Composition message | `896, 707 · 432 × 18` | 8 below heading |
| Taste section | `832, 741 · 560 × 79` | Horizontal padding 64 |
| Taste inner region | `896, 741 · 432 × 79` | Vertical padding 16; gap 8; top border 1 |
| Taste heading | `896, 758 · 432 × 20` | Placeholder state |
| Taste message | `896, 786 · 432 × 18` | 8 below heading |

The preview description ends at y = **844**, leaving **135 px** to the panel bottom.

### FAQ and footer placement

| Region | Bounds |
|---|---|
| FAQ section | `0, 979 · 1440 × 501` |
| FAQ rounded panel | `48, 979 · 1344 × 501` |
| FAQ heading block | `112, 1035 · 1216 × 80` |
| FAQ question group | `112, 1147 · 1216 × 269` |
| Footer root | `0, 1480 · 1440 × 328` |
| Dark footer panel | `48, 1480 · 1344 × 282` |
| Footer bottom band | `48, 1762 · 1344 × 48` |

Shared FAQ/footer internals are specified in **B6–B7**.

---

## B2. <figma-node-link node-id="653:1846">Builder02</figma-node-link> — Make it your mix

### Frame and unique controls

| Element | Bounds | Padding / gaps / styling |
|---|---|---|
| Entire frame | `0, 0 · 1440 × 1882` | Background `#FFFFFF` |
| Main section | `0, 88 · 1440 × 965` | Horizontal padding 48 |
| Main container | `48, 88 · 1344 × 965` | Gap 0 |
| Form column | `48, 88 · 784 × 965` | Padding `56 / 64 / 56 / 64` |
| Preview column | `832, 88 · 560 × 965` | Border 1 `#C0C0C0`; radius 48 |
| Upper form content | `112, 144 · 656 × 773` | Major gap 56 |
| Blend-type section | `112, 298 · 656 × 112` | Label-row-to-options gap 16 |
| Blend label/info row | `112, 298 · 165 × 32` | Label `125 × 28`; info target `32 × 32`; gap 8 |
| Blend options row | `112, 346 · 656 × 64` | Gap 16 |
| Single-origin card | `112, 346 · 321 × 64` | Radius 30; white fill; black border 1 |
| Custom-blend card | `449, 346 · 321 × 64` | Radius 30; black fill; black border 2 |
| Single-origin text wrapper | `113, 358 · 319 × 40` | Horizontal padding 24; text gap 4 |
| Custom-blend text wrapper | `451, 358 · 317 × 40` | Horizontal padding 24; text gap 4 |
| Second-lot section heading | `112, 442 · 238 × 22` | 32 below blend-type section |
| Second-lot group | `112, 480 · 656 × 183` | Radius 30; border 1 black |
| Brazil card | `113, 481 · 654 × 91` | Padding 20; bottom border 1 black |
| Colombia card | `113, 572 · 654 × 90` | Padding 20 |
| Lot text columns | `574 × 50` | Gap 8; no separate notes row |
| Lot bean badges | `59 × 20` | Horizontal padding 4; radius 2; `#C0C0C0` |
| Lot radio targets | `24 × 24` | At `723, 501` and `723, 592` |
| Second-lot helper | `112, 671 · 657 × 18` | 8 below lot group |
| Ratio section | `112, 721 · 657 × 96` | 32 below helper bottom |
| Ratio heading row | `112, 721 · 657 × 22` | Label `94 × 22`; value `84 × 20` |
| Ratio track | `112, 759 · 657 × 32` | Radius 20; border 1 `#C0C0C0` |
| Ratio fill | `112, 759 · 404 × 32` | Radius 20; `#C0C0C0` |
| Ratio thumb | `493, 759 · 32 × 32` | White fill; black stroke 2; ellipse |
| Ratio endpoint labels | y = 799; height 18 | Ethiopia x = 112; Brazil x = 732 |
| Price row | `112, 889 · 656 × 28` | 72 below ratio-section bottom |
| Button row | `112, 941 · 656 × 56` | 24 below price; gap 16 |
| Back button | `112, 941 · 321 × 56` | Radius 27; border 1 black |
| Continue button | `449, 941 · 319 × 56` | Radius 27; black fill |

**Measured width discrepancies to preserve/document:**

- The two blend-type cards span **658 px** including their 16 px gap, despite a **656 px** parent row. Their right edge is x = **770**, versus the normal content edge x = **768**.
- Several second-lot/ratio wrappers measure **657 px**, one pixel wider than the normal inner content.
- The ratio is labeled **60% / 40%**. The measured fill width is **404 px**; it is not an exact 60% of the 657 px track.

### Preview and lower sections

| Element | Bounds / measurement |
|---|---|
| Image area | `832, 88 · 560 × 420`; `#C0C0C0` placeholder |
| Description | `832, 508 · 560 × 408`; vertical padding 24 |
| Attribute row | Same geometry as Step 01 |
| Composition section | `832, 662 · 560 × 152` |
| Composition inner region | `896, 662 · 432 × 152`; vertical padding 16; gap 16 |
| Taste placeholder section | `832, 814 · 560 × 78` |
| Taste heading | `896, 830 · 432 × 20` |
| Taste placeholder message | `896, 858 · 432 × 18` |
| Empty space below description | **137** |
| FAQ section | `0, 1053 · 1440 × 501` |
| FAQ heading block | `112, 1109 · 1216 × 80` |
| FAQ question group | `112, 1221 · 1216 × 269` |
| Footer root | `0, 1554 · 1440 × 328` |
| Dark footer panel | `48, 1554 · 1344 × 282` |
| Footer bottom band | `48, 1836 · 1344 × 48` |

Selected state: **Custom blend**, **Brazil**, **60% Ethiopia / 40% Brazil**. Roast remains **Not selected**.

---

## B3. <figma-node-link node-id="653:2071">Builder03</figma-node-link> — Create your roast

| Element | Bounds | Padding / gaps / notes |
|---|---|---|
| Entire frame | `0, 0 · 1440 × 1877` | Background `#FFFFFF` |
| Main section | `0, 88 · 1440 × 960` | Horizontal padding 48 |
| Main container | `48, 88 · 1344 × 960` | Gap 0 |
| Form column | `48, 88 · 784 × 960` | Padding `56 / 64 / 56 / 64` |
| Preview column | `832, 88 · 560 × 960` | Border 1 `#C0C0C0`; radius 48 |
| Form inner content | `112, 144 · 656 × 848` | Major gap 56 |
| Main controls region | `112, 298 · 656 × 694` | Vertical **space-between** |
| Roast section | `112, 298 · 656 × 308` | Label-row-to-options gap 16 |
| Roast label/info row | `112, 298 · 167 × 32` | Label `127 × 28`; info target `32 × 32`; gap 8 |
| Roast-options group | `112, 346 · 656 × 260` | Vertical gap 16 |
| Light card | `112, 346 · 656 × 76` | White; black border 1; radius 25 |
| Medium card | `112, 438 · 656 × 76` | Same card shell; selected radio |
| Dark card | `112, 530 · 656 × 76` | Same card shell |
| Each roast card | — | Padding 16; text/radio gap 8 |
| Card text region | `590 × 42` | Heading 20 high; description 18 high; gap 4 |
| Radio targets | `24 × 24` | x = 727; y = 363, 455, 547 |
| Price/actions wrapper | `112, 892 · 656 × 100` | Recorded gap 16 |
| Price row | `112, 892 · 656 × 28` | **286** below roast-options bottom |
| Button row | `112, 936 · 656 × 56` | **16** below price |
| Back button | `112, 936 · 321 × 56` | Radius 27; border 1 black |
| Continue button | `449, 936 · 319 × 56` | Radius 27; black |
| Image area | `832, 88 · 560 × 420` | Placeholder |
| Preview description | `832, 508 · 560 × 540` | Ends exactly at panel bottom |
| Composition section | `832, 662 · 560 × 152` | Populated |
| Taste section | `832, 814 · 560 × 210` | Populated |
| FAQ section | `0, 1048 · 1440 × 501` | No gap after main |
| FAQ heading block | `112, 1104 · 1216 × 80` | — |
| FAQ question group | `112, 1216 · 1216 × 269` | — |
| Footer root | `0, 1549 · 1440 × 328` | — |
| Dark footer panel | `48, 1549 · 1344 × 282` | — |
| Footer bottom band | `48, 1831 · 1344 × 48` | — |

Roast descriptions:

- Light — **Bright & fruity**
- Medium — **Smooth & balanced**
- Dark — **Bold & intense**

Selected roast: **Medium**. The populated taste profile is detailed in **B8**.

---

## B4. <figma-node-link node-id="653:1565">Builder04</figma-node-link> — Choose your format

### Frame, format, and brewing controls

| Element | Bounds | Padding / gaps / notes |
|---|---|---|
| Entire frame | `0, 0 · 1440 × 1983` | Background `#FFFFFF` |
| Main section | `0, 88 · 1440 × 1066` | Horizontal padding 48 |
| Main container | `48, 88 · 1344 × 1066` | Gap 0 |
| Form column | `48, 88 · 784 × 1066` | Padding `56 / 64 / 56 / 64` |
| Preview column | `832, 88 · 560 × 1066` | Radius 48; border 1 `#C0C0C0` |
| Form inner content | `112, 144 · 656 × 954` | Major gap 56 |
| Controls group | `112, 298 · 656 × 612` | Section gap 32 |
| Coffee-format section | `112, 298 · 656 × 122` | Gap 16 |
| Format label/info row | `112, 298 · 202 × 32` | Label `162 × 28`; info target 32; gap 8 |
| Format options | `112, 346 · 656 × 74` | Gap 16 |
| Whole-bean card | `112, 346 · 320 × 74` | Radius 30; black border 1 |
| Ground-coffee card | `448, 346 · 320 × 74` | Radius 30; black border 1 |
| Format-card padding | — | Outer vertical 16; inner horizontal 24 |
| Format-card inner content | `318 × 40` | Title/radio row 24 high; description 16 high |
| Brewing section | `112, 452 · 656 × 130` | 32 below format section |
| Brewing label/info row | `112, 452 · 231 × 32` | Label `191 × 28`; info target 32 |
| Brewing dropdown | `112, 500 · 656 × 56` | Padding 16; radius 30; border 1 black |
| Dropdown value | `129, 518 · 229 × 20` | “Espresso machine · Fine grind” |
| Brewing helper | `112, 564 · 562 × 18` | 8 below dropdown |

### Package size and actions

| Element | Bounds | Padding / gaps / notes |
|---|---|---|
| Package section | `112, 614 · 656 × 296` | 32 below brewing section |
| Package label/info row | `112, 614 · 193 × 32` | Label `153 × 28`; info target 32 |
| Package options row | `112, 662 · 656 × 248` | Gap 16 |
| Small card | `112, 662 · 208 × 248` | Selected; 250g |
| Medium card | `336, 662 · 208 × 248` | 500g |
| Large card | `560, 662 · 208 × 248` | 1kg |
| Each package card | — | Radius 30; black border 1; vertical padding 16 |
| Package inner content | `206 × 214` | Horizontal padding 24; gap 16 |
| Package image areas | `158 × 158` | x = 137, 361, 585; y = 679; radius 20 |
| Package title/radio rows | `158 × 24` | y = 853 |
| Package metadata | Height 16 | y = 877 |
| Package radio targets | `24 × 24` | x = 271, 495, 719; y = 853 |
| Price row | `112, 982 · 656 × 28` | **72** below package cards |
| Button row | `112, 1042 · 656 × 56` | **32** below price; gap 16 |
| Back button | `112, 1042 · 321 × 56` | Radius 27 |
| Continue button | `449, 1042 · 319 × 56` | Radius 27 |
| Image area | `832, 88 · 560 × 420` | Same size as Steps 01–03 |
| Preview description | `832, 508 · 560 × 540` | Identical internal geometry to Step 03 |
| Empty space below description | **106** | To panel bottom |
| FAQ section | `0, 1154 · 1440 × 501` | — |
| FAQ heading block | `112, 1210 · 1216 × 80` | — |
| FAQ question group | `112, 1322 · 1216 × 269` | — |
| Footer root | `0, 1655 · 1440 × 328` | — |
| Dark footer panel | `48, 1655 · 1344 × 282` | — |
| Footer bottom band | `48, 1937 · 1344 × 48` | — |

Package metadata is displayed as:

- **250g · 0.00₴**
- **500g · 0.00₴**
- **1kg · 0.00₴**

Selected states: **Ground coffee**, **Espresso machine · Fine grind**, **Small size / 250g**.

---

## B5. <figma-node-link node-id="653:1345">Builder05</figma-node-link> — Your mix is ready!

### Frame and blend name

| Element | Bounds | Padding / gaps / notes |
|---|---|---|
| Entire frame | `0, 0 · 1440 × 1516` | Background `#FFFFFF` |
| Main section | `0, 88 · 1440 × 1100` | Horizontal padding 48 |
| Main container | `48, 88 · 1344 × 1100` | Gap 0 |
| Form column | `48, 88 · 784 × 1100` | Configured padding `56 / 64 / 56 / 64` |
| Preview column | `832, 88 · 560 × 1100` | Radius 48; border 1 `#C0C0C0` |
| Form inner content | `112, 144 · 656 × 985` | Ends at y = 1129 |
| Name section | `112, 298 · 656 × 124` | Gap 16 |
| Name heading | `112, 298 · 656 × 28` | “Name your blend” |
| Input wrapper | `112, 342 · 656 × 54` | Wrapper wider than visible field |
| Visible input field | `112, 342 · 654 × 54` | Radius 30; black border 1; padding `16 / 24 / 16 / 24` |
| Input content row | `137, 359 · 604 × 20` | Text “My perfect mix” |
| Name helper | `112, 404 · 430 × 18` | 8 below input |

The visible field is **654 px wide**, not 656 px. Its right edge is x = **766**.

### Order details and price breakdown

| Element | Bounds | Padding / gaps |
|---|---|---|
| Details + breakdown region | `112, 454 · 656 × 487` | Gap 24 |
| Order-details section | `112, 454 · 656 × 237` | Vertical padding 24; gap 24; bottom border 1 `#888888` |
| Order-details heading | `112, 478 · 656 × 28` | — |
| Order-detail rows group | `112, 530 · 656 × 136` | Gap 16 |
| Each detail row | `656 × 22` | Horizontal space-between; configured gap 24 |
| Price-breakdown section | `112, 715 · 656 × 226` | Heading-to-rows gap 24 |
| Breakdown heading | `112, 715 · 656 × 28` | — |
| Breakdown rows group | `112, 767 · 656 × 174` | Gap 16 |
| Each breakdown row | `656 × 22` | Horizontal space-between; configured gap 24 |
| Total/actions region | `112, 1013 · 656 × 116` | Gap 32 |
| Total row | `112, 1013 · 656 × 28` | **72** below breakdown bottom |
| Button row | `112, 1073 · 656 × 56` | **32** below total; gap 16 |
| Back button | `112, 1073 · 321 × 56` | Radius 27; border 1 black |
| Add-to-cart button | `449, 1073 · 319 × 56` | Radius 27; black fill |
| Actual button-bottom → panel-bottom gap | **59** | Configured bottom padding remains 56 |

#### Exact order rows

| y | Label | Value |
|---:|---|---|
| 530 | Coffee format | Ground Coffee |
| 568 | Grind size | Fine |
| 606 | Brewing method | Espresso |
| 644 | Package size | Base size · 250g |

#### Exact price rows

| y | Label | Displayed value |
|---:|---|---|
| 767 | Coffee beans | 240₴ |
| 805 | Roast level | +20 ₴ |
| 843 | Blend type | +30 ₴ |
| 881 | Coffee format | +10 ₴ |
| 919 | Package size | +0 ₴ |
| 1013 | Total Price | **400₴** |

**Content inconsistency:** the listed amounts total **300₴**, while the displayed total is **400₴**. The preceding steps display **390₴**. The intended pricing logic is **UNKNOWN**.

### Preview and footer

| Element | Bounds / measurement |
|---|---|
| Image area | `832, 88 · 560 × 560` |
| Description | `832, 648 · 560 × 540` |
| Attribute row | `832, 672 · 560 × 130` |
| Composition section | `832, 802 · 560 × 152` |
| Taste section | `832, 954 · 560 × 210` |
| Preview description internals | Identical to Steps 03–04; translated down **140** |
| FAQ | **Absent** |
| Footer root | `0, 1188 · 1440 × 328` |
| Dark footer panel | `48, 1188 · 1344 × 282` |
| Footer bottom band | `48, 1470 · 1344 × 48` |

The final-step image is **140 px taller** than the image areas in the first four steps.

---

## B6. FAQ internals — shared by Steps 01–04

Let **Q** be the FAQ section’s y-coordinate:

| Step | Q |
|---|---:|
| 01 | 979 |
| 02 | 1053 |
| 03 | 1048 |
| 04 | 1154 |

| Element | Bounds / setting |
|---|---|
| Section | `0, Q · 1440 × 501`; horizontal padding 48 |
| Rounded panel | `48, Q · 1344 × 501`; radius 48; border 1 |
| Panel padding | `56 / 64 / 64 / 64` |
| Panel heading-to-question-group gap | 32 |
| Heading block | `112, Q+56 · 1216 × 80`; gap 8 |
| Eyebrow | `112, Q+56 · 1216 × 20` |
| FAQ title | `112, Q+84 · 1216 × 52` |
| Question group | `112, Q+168 · 1216 × 269`; radius 30; border 1 |
| Question 1 | `113, Q+169 · 1214 × 67` |
| Question 2 | `113, Q+236 · 1214 × 67` |
| Question 3 | `113, Q+303 · 1214 × 67` |
| Question 4 | `113, Q+370 · 1214 × 66` |
| Question-row padding | 20 on all sides |
| Inner question content | `1174 × 26`; horizontal space-between |
| Chevron wrapper | `20 × 20`; x = 1287 |
| Chevron path | `12 × 6`; stroke 1.5 |
| Separators | Bottom border 1 on first three rows |
| Gap between question rows | 0 |
| Question-group bottom → panel bottom | 64 |

Current styling:

- Approved panel/background: `#FFF9EB`; borders `#9F8B80`.
- Wireframe panel: no own fill, revealing the white surface; outer border `#C0C0C0`.
- Wireframe question-group borders and separators: `#000000`.
- Wireframe FAQ title: **Inter Bold 700, 44/52, `#000000`**.
- Wireframe question text: **Inter Semi Bold 600, 18/26, `#000000`**.
- All four questions are shown **collapsed**.

## B7. Footer internals — shared geometry across all steps

Let **F** be the footer root’s y-coordinate:

| Step | F |
|---|---:|
| 01 | 1480 |
| 02 | 1554 |
| 03 | 1549 |
| 04 | 1655 |
| 05 | 1188 |

| Element | Bounds / setting |
|---|---|
| Footer root | `0, F · 1440 × 328` |
| Dark rounded panel | `48, F · 1344 × 282`; radius 48; inside border 1 |
| Dark-panel padding | `64 / 0 / 64 / 0` |
| Inner horizontal region | `49, F+65 · 1342 × 152` |
| Brand region | `49, F+65 · 672 × 152`; horizontal padding 64 |
| Brand inner region | `113, F+65 · 544 × 152` |
| Wordmark viewport | `113, F+65 · 382 × 120` |
| Tagline | `113, F+193 · 544 × 24` |
| Wordmark → tagline edge gap | 8 |
| Link-groups region | `721, F+65 · 672 × 152`; gap 0 |
| Explore group | `721, F+65 · 224 × 152` |
| Support group | `945, F+65 · 224 × 152` |
| Legal group | `1169, F+65 · 224 × 112` |
| Group-heading height | 24 |
| Heading → links gap | 24 |
| Link height / gap | 24 / 16 |
| First-link y | F+113 |
| Second-link y | F+153 |
| Third-link y, where present | F+193 |
| Bottom-band wrapper | `48, F+282 · 1344 × 48`; padding `2 / 64 / 2 / 64` |
| Bottom-band inner row | `112, F+284 · 1216 × 44` |
| Copyright region | `112, F+296 · 608 × 20` |
| Social region | `720, F+284 · 608 × 44` |
| Instagram target | `1284, F+284 · 44 × 44` |
| Instagram artwork | `24 × 24`, centered |

Footer geometry and styling are identical among Steps 02–05.

- Approved dark panel: `#27140D`; text/artwork `#FFF9EB`; border `#9F8B80`.
- Wireframe dark panels: `#000000`; text/artwork `#FFFFFF`; border `#C0C0C0`.
- Main-to-FAQ and FAQ-to-footer gaps are **0**. Step 05 goes directly from main to footer with a **0** gap.

**Containment discrepancy:** the 48 px bottom-band wrapper extends **2 px beyond** the 328 px footer root in every step. The outer builder frames have clipping enabled.

## B8. Populated preview details — Steps 02–05

### Attribute badges

Shared with the approved geometry:

- Three columns: **144 × 98**.
- Badge circles: **56 × 56**, padding 16, radius 30.
- Icon frames: **24 × 24**.
- Column gap setting: **16**, with horizontal **space-between** alignment.
- Actual column bounds touch at x = 1040 and x = 1184; do not treat the configured gap as an additional visible 16 px separation.
- Wireframe badge fills: `#888888`.
- Preview attribute labels: Inter Regular 400, **12/16**, `#888888`.
- Values: Inter Medium 500, **14/18**, `#000000`.
- Unselected roast value: `#888888`.

### Blend composition

For Steps 02–04, composition starts at y = **662**. For Step 05, add **140** to all y-values below.

| Element | Bounds / setting |
|---|---|
| Outer section | `832, 662 · 560 × 152`; horizontal padding 64 |
| Inner region | `896, 662 · 432 × 152` |
| Inner padding / gap | Vertical 16 / gap 16 |
| Borders | Top and bottom, 1 `#888888` |
| Heading row | `896, 678 · 432 × 24` |
| Heading | Inter Semi Bold 600, **16/24**, black |
| “100%” | Inter Regular 400, **14/24**, `#888888` |
| Bar group | `896, 718 · 432 × 20`; gap 4 |
| First segment | `896, 718 · 261 × 20`; radius 10; `#888888` |
| Second segment | `1161, 718 · 167 × 20`; radius 10; `#C0C0C0` |
| Description group | `896, 754 · 432 × 44`; row gap 4 |
| Lot-name row | Height 20; y = 754 |
| Percentage row | Height 20; y = 778 |
| Lot-name typography | Inter 14/20; first lot Regular 400, second lot Medium 500 |
| Percentage typography | Inter Regular 400, 14/20, `#888888` |

The preview labels are **60% / 40%**. Measured bar segments remain **261 + 4 + 167 = 432 px**; these are not mathematically exact 60/40 segment widths.

### Populated taste profile

Present in Steps 03–05. Step 04 is identical to Step 03. Step 05 is translated down **140 px**.

| Element | Step 03/04 bounds |
|---|---|
| Outer section | `832, 814 · 560 × 210` |
| Inner region | `896, 814 · 432 × 210` |
| Padding / major gap | Vertical 16 / gap 16 |
| Heading | `896, 830 · 432 × 24` |
| Bars group | `896, 870 · 432 × 104`; gap 8 |
| Each taste row | `432 × 20` |
| Row y-values | 870, 898, 926, 954 |
| Each segmented bar | `264 × 10`; x = 1064 |
| Bar y-values | 875, 903, 931, 959 |
| Each segment | `48 × 10`; radius 5 |
| Segment gap | 6 |
| Explanatory note | `896, 990 · 432 × 18` |

| Attribute | Active segments | Inactive segments |
|---|---:|---:|
| Acidity | 3 | 2 |
| Sweetness | 4 | 1 |
| Bitterness | 2 | 3 |
| Body | 3 | 2 |

Current wireframe fills: active `#888888`, inactive `#C0C0C0`.

Typography:

- Heading: Inter Semi Bold 600, **16/24**, black.
- Attribute labels: Inter Regular 400, **14/20**, black.
- Note: Inter Regular 400, **12/18**, `#888888`.

---

# C. Component states and reuse rules

## C1. Observed states

| Component/control | Observed state |
|---|---|
| Origin dropdown | Closed; Ethiopia selected |
| First-step lot group | Ethiopia — Lot A selected; Lot B unselected |
| Blend-type control | Custom blend selected; Single origin unselected |
| Second-lot group | Brazil selected; Colombia unselected |
| Ratio slider | Label 60% / 40%; thumb at measured position |
| Roast cards | Medium selected; Light/Dark unselected |
| Coffee-format cards | Ground coffee selected |
| Brewing dropdown | Closed; Espresso machine · Fine grind |
| Package cards | Small / 250g selected |
| Blend-name input | Filled with “My perfect mix” |
| FAQ items | Collapsed |
| Primary navigation actions | Continue on Steps 01–04; Add to cart on Step 05 |
| Back action | Present on Steps 02–05; absent on Step 01 |

### Radio component detail

The radio controls are actual remote component instances, not merely similarly drawn shapes.

Every inspected radio instance has:

- Variant property **Disabled = True**.
- Variant property **On / Off = True** or **False**, matching the selected/unselected presentation.

Geometry:

- Instance target: **24 × 24**.
- Inner ring: **20 × 20**, inset 2.
- Ring stroke: **2**, inside.
- Selected dot: **10 × 10**, inset 5 from the ring.
- Approved ring: `#9F8B80`; selected dot `#27140D`.
- Wireframe inner ring/dot: black.
- Some unselected instance roots also carry a `#636366` stroke property.

**Important:** the `Disabled=True` variant metadata is real, but it does not establish the intended enabled/disabled behavior of the eventual builder.

## C2. Reuse rules grounded in the designs

1. **Reuse the desktop shell:** 1440 frame, 48 px outer margins, 1344 px main container, 784/560 columns, zero column gap.
2. **Preserve each step’s measured height and vertical structure.** Price/action spacing is not uniform.
3. **Use the approved reference for established visual roles:** cream surface, brown text, taupe borders, pink accent, colored preview badges, Boldonse display typography.
4. **Do not assume approved styling for control types absent from the reference.** Final selected treatments for roast/package/format cards and slider colors are **UNKNOWN**.
5. **Keep the populated preview reusable:** Steps 03–05 have identical description content, typography, and internal geometry. Only Step 05’s vertical placement changes because its image is taller.
6. **Reuse FAQ geometry across the first four steps**, but preserve their different questions.
7. **Reuse footer geometry across all five steps.**
8. **Do not normalize small discrepancies silently:** 321/319 action widths, the 654 px name field, 657 px ratio wrappers, and the overflowing blend-option row are measured source properties.
9. Most UI containers are ordinary frames rather than component instances. Consistent appearance alone does not establish a shared component definition.

---

# D. Differences between steps

## D1. Structural and content differences

| Step | Unique content | Preview progression | Main height | Price → actions edge gap |
|---|---|---|---:|---:|
| 01 | Origin and first coffee lot | Single origin; composition/taste placeholders | 891 | 32 |
| 02 | Blend type, second lot, ratio slider | Populated composition; taste placeholder | 965 | 24 |
| 03 | Roast cards | Medium roast; populated taste profile | 960 | 16 |
| 04 | Format, brewing method, package cards | Same populated preview as Step 03 | 1066 | 32 |
| 05 | Blend name, order details, price breakdown | Same description; 560-high image | 1100 | 32 |

## D2. Heading typography currently present in wireframes

These are measured wireframe values, not approved replacements.

| Heading role | Steps/content | Current typography |
|---|---|---|
| Main title | “Make it your mix”; “Create your roast”; “Choose your format”; “Your mix is ready!” | Inter Bold 700, **40/52**, `#000000` |
| Major form headings | Blend type; Roast level; Coffee format; Brewing method; Package size; Name your blend; Order details; Price breakdown | Inter Semi Bold 600, **24/28**, `#000000` |
| Secondary form headings | Choose a second coffee lot; Blend ratio | Inter Semi Bold 600, **18/22**, `#000000` |
| Option titles | Blend-type, roast, format, package titles | Inter Semi Bold 600, **16/20** |
| FAQ title | Steps 02–04 | Inter Bold 700, **44/52**, `#000000` |
| Populated preview headings | Composition; taste profile | Inter Semi Bold 600, **16/24**, `#000000` |
| Total-price label/value | Step 05 | Inter Bold 700, **24/28**, `#000000` |

Additional wireframe typography:

- Option subtitles: **12/16** for blend/format/package; **14/18** for roast descriptions.
- Order and breakdown rows: **18/22**; labels Regular 400, values Medium 500.
- Name-field value: Inter Semi Bold 600, **16/20**, black.
- Standard helper text: Inter Regular 400, **14/18**, `#888888`.
- Estimated-price labels: Inter Medium 500, **24/28**, black.
- Estimated-price text runs: numbers Semi Bold 600; currency Regular 400; **24/28**, black. The aggregate text-layer fill reports gray, but the actual styled text runs report black.
- Wireframe footer headings/links retain the reference’s sizes and weights, with white instead of cream text.
- No uppercase transformation is applied to the wireframe main or FAQ titles.

## D3. FAQ content differences

| Step | Question subjects, in order |
|---|---|
| 01 | Arabica vs Robusta; origin and flavor; washed vs natural processing; definition of a coffee lot |
| 02 | Single origin vs Custom blend; blend ratio and taste; choosing a second coffee; perfect blend ratio |
| 03 | Light/Medium/Dark roast; darker roast and strength; espresso roast; roasting and taste profile |
| 04 | Whole Bean vs Ground Coffee; brewing method; package size; freshness after opening |
| 05 | No FAQ |

## D4. Layout-sizing differences

All five root frames are **fixed width / hug height**. Main sections and inner main containers are **fill width / hug height**, with **no wrapping**.

| Step | Form column sizing | Preview column sizing |
|---|---|---|
| 01 | Fixed width / Hug height | Fixed width / Fill height |
| 02 | Fixed width / Hug height | Fixed width / Fill height |
| 03 | Fixed width / Fill height | Fixed width / Hug height |
| 04 | Fixed width / Hug height | Fixed width / Fill height |
| 05 | Hug width / Fill height | Fixed width / Fill height |

The final-step form’s measured width is still **784 px**, supported by its fixed **656 px** inner content and padding.

---

# E. Missing, unavailable, and unresolved measurements

| Item | Status |
|---|---|
| Mobile/tablet layouts | **UNKNOWN** — only 1440 px desktop frames were inspected |
| Responsive breakpoints | **UNKNOWN** |
| Maximum site/container width at larger viewports | **UNKNOWN** — current container width is 1344, with no explicit min/max widths on inspected main wrappers |
| Column stacking behavior and order | **UNKNOWN** |
| Mobile margins, padding, typography, footer wrapping | **UNKNOWN** |
| Sticky preview or sticky price/actions behavior | **UNKNOWN** |
| Hover, focus, pressed, loading, error, success states | **UNKNOWN** |
| Open dropdown dimensions and option lists | **UNKNOWN** |
| Expanded FAQ answer content and dimensions | **UNKNOWN** |
| Slider minimum, maximum, step size, keyboard behavior | **UNKNOWN** |
| Ratio-to-thumb/value calculation | **UNKNOWN** — displayed percentages and measured geometry are not exact mathematical matches |
| Final approved slider/card/taste-bar treatments | **UNKNOWN** where those controls do not appear in the approved reference |
| Final imagery for wireframe previews/package cards | **UNKNOWN** — current content is placeholder artwork |
| Font fallback stack | **UNKNOWN** |
| Numeric resolved line height for header’s AUTO setting | **UNKNOWN** — current text boxes measure 19 px high |
| Pricing formula | **UNKNOWN** — breakdown totals 300₴, final total says 400₴, earlier estimates say 390₴ |
| Package naming consistency | Unresolved: “Small size” in selection versus “Base size” in final summary |
| Intended disabled behavior of radios | **UNKNOWN** — every inspected radio uses `Disabled=True` |
| Whether minor width/overflow discrepancies are intentional | **UNKNOWN** |
| Whether the footer’s 2 px wrapper overflow is intentional | **UNKNOWN** |

**Implementation boundary:** the desktop geometry above is measured. Responsive behavior and missing states require explicit decisions; they cannot be recovered accurately from these five desktop frames alone.