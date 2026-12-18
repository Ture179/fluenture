# 0004. Visual design and UI stack

- Status: Accepted
- Date: 2026-12-18

## Context

Epic E1 is the first one with screens. Before building them we explored three visual directions with mockups (bright and playful, dark "music app", calm and minimal) and iterated on the chosen one: the home screen, a multi-page lesson intro and a multiple-choice exercise, in light and dark mode.

Goals from the product owner:

- Look like a professional product, not like generated UI: no emojis, no rainbow of colors, not every element in a box.
- Friendly and motivating, without game mechanics that the spec rules out (no XP, lives or leagues).
- Work offline (spec section 12) and be accessible (keyboard, screen reader, contrast).

## Decision

### Visual language

- **Typeface: Nunito** (rounded, friendly, legible), weights 600 to 900. Self-hosted through `@fontsource-variable/nunito`, never loaded from a CDN, so it works offline and leaks no requests.
- **Primary color:** blue `#2558E8` (light) / `#2F62F0` (dark) for primary actions and progress.
- **One color per area**, used as that area's identity everywhere (home tile, lesson header, highlighted keywords). Initial set: Expressions violet `#5B3DF5`, Verb tenses orange `#C2410C`. Areas without content are neutral grey and marked "Próximamente".
- **One accent per screen:** besides the primary action, a screen only uses its area color. Correct and incorrect feedback use green and orange, and only in feedback.
- **Chunky, pressable controls:** buttons, tiles and option cards have a thicker bottom border in a darker shade, so they read as pressable. Corner radius 16 to 24 px.
- **Few boxes:** content is grouped by spacing, small uppercase section labels and thin dividers. A bordered card is used only for lists of examples, tables and options.
- **Icons:** own inline stroke SVG icons (2 to 2.4 px stroke, round caps). No emoji anywhere in the UI or content.
- **Mascot:** an original character, a speech bubble with a face, used sparingly (home "continue" card, empty states).
- **Light and dark mode** from the start, following the system setting with a manual override. Dark palette: background `#12141A`, surface `#171A21`, borders `#2A2E39`. Colors were chosen so text meets WCAG AA (4.5:1) in both modes.

### Screen patterns

- **Home:** greeting, "continue where you left off" card in the primary color, grid of area tiles with icon and section count, bottom navigation (Inicio, Repaso, Progreso, Perfil).
- **Lesson intro:** full-width header in the area color, straight bottom edge with a soft shadow, step indicator ("2 de 4"). Pages and content are defined in ADR 0005.
- **Practice:** no area header. Close button, progress bar with "N/12", prompt, options, "Comprobar", and a feedback panel with the one-sentence reason and a "Tengo una duda" action (the spec's "Ask Claude").

### UI stack

- **Tailwind CSS v4** with the Vite plugin. Design tokens (colors, radii, font) are defined once as CSS variables in the Tailwind theme, with a dark-mode variant driven by a class on the root element.
- **TanStack Router** for navigation, with file-based routes and type-safe links and params: a link to a route that does not exist does not compile.
- Components are written in-house on top of Tailwind. No component library for now.

## Alternatives considered

- **Dark "music app" direction or calm minimal direction:** liked parts of the first (colored area tiles, now part of this design); the second felt too much like a generic tool.
- **CSS Modules with hand-written tokens:** zero dependencies, but slower to build consistent screens and less common in the industry.
- **A component library (MUI, Chakra, shadcn/ui):** faster at first, but pushes a generic look against the goal of a distinctive design.
- **React Router:** the most common choice, but route params and links are not type-checked end to end, which matters with strict TypeScript.
- **Loading fonts from Google Fonts:** simpler, but breaks offline use and sends a request to a third party on every visit.

## Consequences

- E1 story 1 sets up Tailwind, tokens, fonts, dark mode, base components and routing before any screen.
- Adding an area means picking its color, checked for contrast in both modes.
- Accessibility checks (axe, contrast) arrive with the E2E tooling; until then contrast is checked when choosing colors.
