# GL Anomaly Detection – Front-End Theme Design Specification

## Purpose of this file

This file defines the **visual theme, UI styling language, aesthetic direction, and interaction feel** for the GL Anomaly Detection application.

This is **not** the build specification and **not** the technical architecture document.

This file exists to make sure Codex implements the **correct visual design theme** and does not improvise a different style.

The project theme should be:

> **Corporate, modern, intelligent, premium, lightly futuristic, clean, data-rich, and visually polished — with a luminous, airy interface that blends finance professionalism with subtle anomaly-detection-inspired visual effects.**

The key inspiration is:

- **halfway between a clean corporate finance dashboard and a soft futuristic AI analytics interface**
- **not dark mode**
- **not cartoonish**
- **not gaming/crypto style**
- **not neon overload**
- **not generic plain SaaS**
- **not heavy glassmorphism**

The theme must feel like:

> “A serious CFO/FD control platform with advanced intelligence underneath.”

---

# 1. Core visual direction

## 1.1 Overall mood

The interface should feel:

- light
- premium
- intelligent
- elegant
- calm
- high-trust
- slightly futuristic
- data-centric
- polished
- executive-friendly

It should give the impression of:

- control
- precision
- review discipline
- analytical depth
- signal detection
- modern finance technology

## 1.2 Thematic balance

The visual style should sit **between** these two extremes:

### Too plain
- generic admin dashboard
- flat white cards with no character
- basic accounting software look

### Too extreme
- very dark cyberpunk interface
- sci-fi holograms
- cartoonish AI graphics
- heavy neon glow and clutter

## 1.3 Correct balance

The correct visual balance is:

- mostly light UI
- strong white / pale grey foundations
- clean corporate layout
- restrained futuristic accents
- subtle luminous gradients
- soft sparkly / particle / wave effects
- elegant, airy, high-end dashboard feel

---

# 2. Master theme statement

Codex should implement the UI as:

> A light, premium, finance-control dashboard with soft ambient gradient lighting, subtle particle-wave backgrounds, smooth anomaly-themed spark textures, and refined blue-purple-cyan colour accents layered onto a clean corporate layout.

The interface must look:

- trustworthy enough for a CFO
- efficient enough for a controller
- modern enough to feel AI-enabled
- polished enough to feel like a real commercial product

---

# 3. Primary style inspiration

## 3.1 Theme inspiration summary

The visual references suggest several recurring motifs that should be incorporated in a **lighter** and **more professional** way:

- flowing waveforms
- anomaly/signal lines
- spark-like data particles
- gradient glows
- softly luminous backgrounds
- delicate mesh/wave overlays
- high-tech analytics atmosphere
- premium monitoring dashboard feel

These motifs should be used as **background atmosphere and accent styling**, not as dominant decorative illustrations.

## 3.2 Translation of those references into this product

The final app should use:

- **soft wave/particle background textures** in header or page background areas
- **subtle glows and gradients** around KPI cards and active panels
- **clean, corporate containers** for all functional UI
- **refined chart styling** using cool multi-tone gradients
- **carefully controlled accent lighting** for selected elements only

The product should not literally copy the uploaded references.
It should be a **lighter, more restrained, more premium interpretation** of them.

---

# 4. Colour system

## 4.1 Overall palette direction

The palette must be light and refined, with cool modern accents.

### Foundation colours
Use these types of colours:

- off-white
- pale mist grey
- very light cool grey
- soft silver-white
- icy blue-grey

### Accent family
Use accents in the following family:

- electric blue
- cobalt blue
- soft indigo
- violet
- lavender
- cyan / aqua
- occasional mint green

### Warm warning colours
Only for alerts, statuses and badges:

- coral red
- amber
- soft orange
- green

These should be controlled and professional.

## 4.2 Suggested theme tokens

The exact values can vary slightly, but Codex should stay close to the following direction.

### Backgrounds
- `bg-app`: `#F6F8FC`
- `bg-surface`: `#FFFFFF`
- `bg-surface-soft`: `#FBFCFE`
- `bg-panel`: `#F9FBFF`
- `bg-muted`: `#EEF3FA`

### Text
- `text-primary`: `#162033`
- `text-secondary`: `#5B677D`
- `text-muted`: `#8B95A7`
- `text-link`: `#2F63FF`

### Borders
- `border-light`: `#E7ECF4`
- `border-medium`: `#D9E2EF`
- `border-focus`: `#84A9FF`

### Core accents
- `accent-blue`: `#3B6CFF`
- `accent-indigo`: `#5B6CFF`
- `accent-cyan`: `#3FD3E8`
- `accent-purple`: `#A35CFF`
- `accent-lilac`: `#C78DFF`
- `accent-mint`: `#5ED7B7`

### Gradients
Use controlled premium gradients such as:
- blue → indigo
- indigo → purple
- cyan → blue
- cyan → lilac
- blue → violet

Examples:
- `linear-gradient(135deg, #4A7BFF 0%, #7B5CFF 100%)`
- `linear-gradient(135deg, #54D9E8 0%, #628CFF 100%)`
- `linear-gradient(135deg, #8ED8FF 0%, #D39BFF 100%)`

### Status colours
#### Risk / severity
- High: `#FF6B6B` or `#FF7A73`
- Medium: `#FFB85C`
- Low: `#71D7A5`

#### Success / reviewed states
- Success green: `#31C48D`
- Soft green background: `#EAFBF4`

#### Warning / tax / policy
- Amber accent: `#F5B84E`
- Warning background: `#FFF6E7`

---

# 5. Background style and special effects

## 5.1 This is the most important part of the theme

The user explicitly prefers:

- the background
- the sparkliness
- the colouring

Therefore Codex must give special attention to the **ambient visual layer** behind the dashboard.

## 5.2 Background treatment

The app background should be mostly light, but not flat.

It should include:

- very soft luminous gradient wash
- faint wave/mesh patterns
- subtle particle/spark textures
- airy anomaly/signal-inspired motion cues

These should be **subtle** and **non-intrusive**.

## 5.3 Where to use the background effects

Use these mainly in:

- the main page background
- top-right / top-center hero area behind dashboard controls
- some KPI card backgrounds as internal accents
- selected chart panels or summary modules

Do **not** apply these heavily behind dense tables or form inputs.

## 5.4 Visual behaviour of these effects

Effects should look like:

- softly glowing point clouds
- gentle signal waves
- delicate luminous lines
- fine particle arcs
- anomaly/data-energy textures

But they should remain:

- pale
- elegant
- semi-transparent
- low contrast
- highly controlled

## 5.5 Forbidden background styles

Do **not** use:

- black or nearly black full-page backgrounds
- strong cyberpunk neon
- dense starfields
- noisy abstract art
- cheesy “AI brain” illustrations
- giant robots or generic AI icons
- fake holograms
- overpowering lens flares

---

# 6. Layout style

## 6.1 Core layout model

The layout should follow a clean enterprise SaaS structure:

- left vertical sidebar
- top control row / toolbar
- main dashboard grid
- large content panels
- bottom or right-side detail area depending on page

## 6.2 General spacing

Spacing should feel premium and breathable.

Use:

- generous padding
- medium-large gutters
- plenty of white space
- clear visual hierarchy

Avoid cramped layouts.

## 6.3 Card styling

All functional content should sit inside refined cards/panels.

Card characteristics:

- white or near-white background
- subtle border
- soft shadow
- rounded corners
- occasional soft gradient glow accent

Suggested feel:

- border radius: medium to large, around 16px–20px for major cards
- shadow: soft, shallow, not heavy
- border: light cool grey

Example card visual tone:

- `background: rgba(255,255,255,0.92)`
- `backdrop blur`: optional but very subtle only
- `box-shadow`: soft ambient shadow, not floating-glass drama

---

# 7. Sidebar design

## 7.1 Sidebar personality

The sidebar should feel:

- solid
- elegant
- lightly premium
- clear and functional

It should not be too dark.

## 7.2 Sidebar background

Use:

- pale neutral background
- off-white / very pale grey / very pale blue-grey

Example direction:

- `#F7F9FD` or `#F8FAFE`

## 7.3 Sidebar items

Sidebar items should use:

- icon on left
- label text
- active state clearly highlighted

### Active sidebar item
Should include:

- strong blue or blue-purple background or outline treatment
- subtle glow or luminous edge
- white or dark text depending on treatment
- clearly “selected” appearance

### Inactive sidebar items
Should be:

- muted
- elegant
- soft hover state

## 7.4 Sidebar footer

The sidebar may include:

- system status card
- user avatar / initials
- role label
- optional collapse control

The status card can use a soft surface with green dot indicators.

---

# 8. Top bar / controls

## 8.1 Top control area

The top area should contain:

- period selector
- entity selector
- filters button
- notifications icon
- last updated info
- user profile summary

## 8.2 Styling

These controls should look polished and premium.

Use:

- white control pills / select boxes
- subtle borders
- rounded corners
- mild shadow
- blue focus states

The top bar should float visually over the light animated/particle background.

---

# 9. KPI cards

## 9.1 Purpose

The KPI cards are one of the main places where the futuristic-light theme should show through.

## 9.2 Card structure

Each KPI card should include:

- title
- large primary number
- comparison/change text
- decorative icon
- subtle internal sparkline or wave graphic

## 9.3 Visual style

Each KPI card should have:

- clean white base
- subtle coloured gradient accent
- faint internal particle/signal texture
- soft glow around icon or upper corner

## 9.4 Example colour associations

- Open Exceptions → violet / purple accent
- Value at Risk → blue / cyan accent
- Reviewed This Period → mint / aqua accent
- Detection Quality → pink-lilac / violet accent

These should still feel coordinated.

## 9.5 KPI graphics

Sparklines should not be plain dull grey lines.
Use soft luminous line styling with gradient colour and subtle dots/glow.

---

# 10. Charts and data visualisation style

## 10.1 General chart feel

Charts should feel polished, modern and slightly luminous.

They should be:

- clean
- easy to read
- corporate
- not gaudy
- visually refined

## 10.2 Line charts

Use:

- smooth lines
- blue/purple/cyan gradients or multiple coordinated line colours
- soft point emphasis
- pale gridlines
- readable axis labels
- elegant tooltips

Optional:
- very soft area fill
- subtle glow on active series

## 10.3 Donut / category charts

Use a premium multi-colour palette from the accent system:

- blue
- cyan
- teal
- violet
- lavender
- soft orange if needed

The donut should feel clean and executive-ready.

## 10.4 Bar charts / entity comparison

Use horizontal bars with:

- blue-to-purple gradients
- clean label spacing
- pale track backgrounds
- slightly rounded ends

## 10.5 Chart backgrounds

Charts sit on white cards.
The surrounding page may show faint wave/spark effects, but the chart plotting area itself should remain clear and readable.

---

# 11. Tables

## 11.1 General table feel

Tables are highly important because this is a finance-control app.

Tables must be:

- highly readable
- structured
- calm
- dense enough for finance use
- visually consistent with the premium theme

## 11.2 Table design

Use:

- white table background
- very subtle row dividers
- soft hover states
- clear column headers
- sufficient padding
- compact but not cramped rows

## 11.3 Selected row styling

Selected rows may have:

- a pale tinted background
- a thin accent border on the left
- a subtle glow or highlight treatment

This is particularly important in the review queue.

## 11.4 Row badges

Use soft pill badges for:

- risk
- category
- status

The badges should be colourful but restrained.

---

# 12. Review queue page

## 12.1 Role of this page

This is one of the most important product pages.
It must feel like a premium triage console.

## 12.2 Layout

Recommended structure:

- filters row
- search
- queue table or list
- selected anomaly detail shown to the right or below

## 12.3 Visual feel

This area should feel slightly more “operational” and “precision control”, but still within the overall light futuristic theme.

## 12.4 Selected anomaly detail panel

The detail panel should have:

- clear title
- risk badge
- anomaly ID
- explanation section
- transaction details
- outcome/action/reason controls
- primary CTA button

This panel can carry a slightly stronger accent border or glow, especially on the primary action button.

---

# 13. Exception detail / decision panel

## 13.1 Panel importance

The detail panel is where the finance reviewer performs accountable review.
It must feel clear, serious and high-trust.

## 13.2 Visual treatment

Use:

- crisp white surface
- subtle accent top border or outline
- clean input controls
- large clear decision CTA
- refined blue-purple gradient button for submit

## 13.3 Tabs

Tabs such as:

- Overview
- Impact Analysis
- Supporting Data
- Audit Trail

should be clean, elegant and slightly premium.

The active tab may use:

- a blue underline
- blue text
- soft glow accent

---

# 14. Forms and controls

## 14.1 Inputs

Inputs should be modern but restrained.

Use:

- white background
- subtle border
- generous radius
- soft shadow on focus
- blue focus ring

## 14.2 Dropdowns

Dropdowns should feel like polished enterprise controls, not browser defaults.

## 14.3 Textareas

Reason textareas should feel calm and well-spaced.

## 14.4 Checkboxes / radio / toggles

These should use the accent blue / purple family.

---

# 15. Buttons

## 15.1 Primary button

Primary buttons should feel premium and confident.

Use:

- blue-to-purple gradient
- slight glow
- white text
- smooth hover
- rounded corners

Example use:
- Submit Decision
- Save Review
- Confirm Ingestion

## 15.2 Secondary button

Use:

- white or pale surface
- blue border / grey border
- dark text

## 15.3 Tertiary button / link action

Use:

- subtle text links
- blue text
- optional arrow icon

## 15.4 Danger / escalation button

Should be controlled and not alarming.
Use a soft red or coral outline / fill.

---

# 16. Upload / validation pages

## 16.1 Tone

These pages should feel clean, controlled and trustworthy.

## 16.2 Upload dropzone

The upload area may include:

- pale panel
- dashed border
- subtle gradient hint
- upload icon
- short guidance text

## 16.3 Validation report

Validation panels should be neat and highly readable.

Use:

- green for passed checks
- amber for warnings
- red for blocking errors
- icon-based summary row
- downloadable error report action

The page should still sit within the same light futuristic environment.

---

# 17. Analytical review page

## 17.1 Role

This page must feel like a premium financial analysis workspace.

## 17.2 Layout

Show:

- page filters
- summary comparison cards
- trend chart or movement summary
- full posting table
- manual flag action

## 17.3 Visual style

This page should retain the same background atmosphere but be slightly cleaner and more data-focused than the dashboard.

## 17.4 Manual flag interaction

The manual anomaly flagging control should be visually clear but not intrusive.

---

# 18. Rule management page

## 18.1 Tone

This page should feel like a professional control-rules console.

## 18.2 Design

Use:

- card-based layout or table-based layout
- clear categories
- status toggles
- severity chips
- parameter editing surfaces

The page should feel operational and precise.

---

# 19. Dashboard page composition

## 19.1 Recommended dashboard flow

From top to bottom:

1. top toolbar / filters
2. KPI card row
3. chart and category row
4. review queue summary and detail zone
5. support/status cards if needed

## 19.2 Visual hierarchy

The most important information should be:

- clear at a glance
- supported by colour
- not visually noisy

The page should feel sophisticated and layered without feeling busy.

---

# 20. Typography

## 20.1 Typography personality

Use clean, modern, highly legible typography.

It should feel:

- corporate
- contemporary
- calm
- premium

## 20.2 Font style

Use a modern sans-serif such as:

- Inter
- Manrope
- IBM Plex Sans
- or a similar high-quality UI font

Preferred direction:
- Inter or Manrope

## 20.3 Typographic hierarchy

### Headings
- dark navy
- strong but not bulky
- crisp and confident

### Body text
- neutral dark grey-blue
- highly readable

### Labels / metadata
- smaller and muted
- still clear

---

# 21. Icons

## 21.1 Icon style

Use a modern thin-to-medium line icon set.

Icons should feel:

- neat
- minimal
- professional
- slightly premium

Examples of style direction:

- Lucide
- Heroicons
- Phosphor (clean weights only)

## 21.2 Icon usage

Icons may be used in:

- sidebar
- KPI cards
- buttons
- statuses
- validation indicators
- filters and controls

Do not overuse icons.

---

# 22. Motion and interaction

## 22.1 Motion style

Motion should be subtle and polished.

Use:

- soft hover transitions
- slight elevation changes
- gentle fade-ins
- smooth focus states
- subtle glowing transitions on active elements

## 22.2 Background animation

Optional and only if very subtle.

If motion is used in the ambient background, it should be extremely restrained.
No distracting looping animation.

---

# 23. Branding feel

## 23.1 Product brand tone

The brand should feel like:

- intelligent finance technology
- executive analytics
- trusted control software
- anomaly intelligence platform

## 23.2 Logo style direction

If a simple internal placeholder logo is needed, it should be:

- abstract
- finance-tech oriented
- signal/wave/shield-inspired
- clean and premium

Not cartoonish.

---

# 24. What Codex must get exactly right

These are **non-negotiable theme requirements**.

## 24.1 Must have

- light overall UI
- subtle futuristic background energy
- soft sparkly / particle / waveform atmosphere
- premium blue / cyan / purple colour language
- white high-trust functional surfaces
- clear corporate structure
- polished charts and cards
- elegant blue-purple gradient primary actions
- clean finance-grade tables
- premium, calm visual hierarchy

## 24.2 Must avoid

- dark mode dashboard
- excessive neon
- generic plain admin theme
- cartoon AI illustrations
- cheesy sci-fi visuals
- crypto-trader style clutter
- harsh glassmorphism
- overdecorated forms
- heavily saturated rainbow UI

---

# 25. Design “do” and “don’t” summary

## DO

- use soft luminous gradients
- use subtle signal-wave background textures
- use pale glowing card accents
- use refined blues, purples and cyans
- keep dense data readable
- make the interface look premium and corporate
- create visual sophistication through restraint
- let the background atmosphere give the futuristic feeling

## DON’T

- make the interface dark
- make everything glow
- overuse purple everywhere
- use childish or cartoon AI imagery
- sacrifice readability for style
- turn charts into decorative art
- clutter the page with effects
- make the product feel like a consumer AI toy

---

# 26. Page-by-page implementation intent

## Dashboard
Most expressive page for the ambient theme.
Should showcase the soft particle-wave background and coloured KPI cards.

## Exceptions / Review Queue
More operational, slightly calmer, but still aligned with the theme.

## Review Detail
Crisp, focused, high-accountability panel with premium CTA treatment.

## Analytical Review
Cleaner, more finance-analysis-focused, but still with the same visual DNA.

## Upload / Validation
Very clean and controlled; light use of theme accents.

## Rule Management
Precise and structured, with restrained theme treatment.

## Reports & Exports
Clean utility view with minimal decoration.

---

# 27. Final implementation instruction to Codex

Codex should implement this design as:

> A premium light-theme finance-control product interface with subtle futuristic AI-analytics atmosphere, featuring a pale luminous background, delicate wave/particle spark textures, refined blue-cyan-purple accent colouring, white executive-grade content surfaces, and highly readable enterprise controls.

The visual identity should be:

- more atmospheric than a normal finance dashboard
- lighter and more corporate than the darker anomaly/AI reference examples
- elegant, premium and polished
- distinctive because of its background energy, sparkliness and colouring

If Codex has to choose between:

- plain corporate vs themed premium,

it should choose **themed premium**, while keeping readability and professionalism intact.

If Codex has to choose between:

- futuristic atmosphere vs dense usability,

it must preserve **usability first**, with the futuristic quality expressed mainly through background, colour, charts, glow accents and card styling.

