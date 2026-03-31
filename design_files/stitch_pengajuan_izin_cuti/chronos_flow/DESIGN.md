# Design System Strategy: The Architectural Calm

## 1. Overview & Creative North Star
**Creative North Star: "The Disciplined Sanctuary"**
Most attendance systems feel like rigid spreadsheets—cold, punitive, and cluttered. This design system rejects the "punch-clock" aesthetic in favor of an editorial, high-end workspace. We move beyond "standard" UI by treating time-tracking as a premium experience. The system breaks the "template" look through **intentional asymmetry** (e.g., large display typography offset against tight utility data) and **tonal depth** that replaces dated 1px borders with sophisticated surface layering.

The goal is to foster "Trust through Transparency." By using expansive white space and a "Mobile-First Editorial" layout, we make the act of "checking in" feel like a moment of professional focus rather than a chore.

---

## 2. Colors & Surface Philosophy
The palette is rooted in deep, authoritative blues and expansive, clean neutrals.

### The "No-Line" Rule
**Strict Mandate:** Designers are prohibited from using 1px solid borders to section off content. Boundaries must be defined through background color shifts.
*   *Implementation:* A card (`surface_container_lowest`) should sit on a section background (`surface_container_low`). The contrast between these two tokens is the divider.

### Surface Hierarchy & Nesting
Treat the UI as a series of physical layers—like stacked sheets of fine paper.
*   **Base Level:** `surface` (#f7f9fb) for the main application background.
*   **Secondary Level:** `surface_container_low` (#f2f4f6) for grouping related content blocks.
*   **Action Level:** `surface_container_lowest` (#ffffff) for primary interactive cards (e.g., Today's Attendance card).

### The "Glass & Gradient" Rule
To escape the "flat" look, use Glassmorphism for floating navigation bars or modal overlays.
*   **Backdrop Blur:** Use a 20px–30px blur on `surface` colors at 80% opacity.
*   **Signature Textures:** For high-impact areas like "Success" screens or "Check-in" buttons, apply a subtle linear gradient from `primary` (#0040a1) to `primary_container` (#0056d2). This provides a "soul" to the UI that flat hex codes lack.

---

## 3. Typography: The Editorial Voice
We utilize two distinct families to balance authority with utility.

*   **Display & Headlines (Manrope):** Used for large-scale "Moment" typography. The geometric nature of Manrope feels modern and architectural. Use `display-lg` for daily hours worked and `headline-sm` for section headers.
*   **Body & Labels (Inter):** The workhorse. Inter provides maximum readability at small scales for attendance logs and form labels. Use `label-md` for status indicators to ensure clarity.

**Hierarchy Tip:** Pair a `display-md` (Manrope) for a "Total Hours" count with a `label-sm` (Inter, All Caps, tracked out +5%) for the sub-label to create a high-end, data-viz feel.

---

## 4. Elevation & Depth
Depth in this system is achieved through **Tonal Layering** rather than traditional drop shadows.

*   **The Layering Principle:** Place a `surface_container_highest` element behind a `surface_container_lowest` element to create immediate visual priority without a single shadow.
*   **Ambient Shadows:** If an element *must* float (e.g., a Bottom Sheet), use a shadow with a 40px blur at 4% opacity, tinted with the `on_surface` (#191c1e) color. It should feel like a soft glow, not a dark smudge.
*   **The "Ghost Border":** If accessibility requires a stroke (e.g., in high-contrast modes), use `outline_variant` (#c3c6d6) at 20% opacity. Never use 100% opaque borders.

---

## 5. Components & Attendance Patterns

### Status Indicators (The "Status Jewel")
Instead of heavy, colored blocks, use "Jewel" indicators.
*   **Present:** `on_secondary_fixed_variant` text on a soft green background (custom token outside primary blue).
*   **Late/Error:** `on_error_container` text on `error_container`.
*   **Pending/Leave:** `on_tertiary_fixed_variant` text on `tertiary_fixed`.
*   *Design Note:* Use a `full` roundedness for these chips to soften the "Alert" feel.

### Form Elements (Leave Requests)
*   **Input Fields:** No borders. Use `surface_container_high` as the background fill. Use `title-sm` for the input text to make it feel substantial.
*   **Active State:** Instead of a border, use a 2px bottom-accent of `primary` (#0040a1).

### Buttons
*   **Primary:** `primary` fill with `on_primary` text. Use `xl` (0.75rem) roundedness for a modern, friendly feel.
*   **Tertiary:** Transparent background with `primary` text. These are for low-priority actions like "Cancel" or "View History."

### Cards & Lists
*   **The "Invisible List":** Forbid the use of divider lines. Separate list items using `8` (2rem) vertical spacing. Use a subtle background shift (`surface_container_low`) on hover/tap states only.

### Contextual Components
*   **The Time-Ring:** A custom circular progress component using `primary` and `secondary_container` to show "Time Elapsed" in a shift.
*   **Floating Action Bar:** A bottom-docked navigation bar using Glassmorphism (`surface` @ 85% opacity + 24px blur) to keep the focus on content while scrolling.

---

## 6. Do’s and Don’ts

### Do:
*   **Do** use `20` (5rem) or `24` (6rem) spacing at the top of screens to allow headlines to "breathe."
*   **Do** use `surface_bright` to highlight the "active" day in a calendar view.
*   **Do** lean into asymmetry. A large "Good Morning" headline should feel heavy on the left, balanced by a small status chip on the right.

### Don’t:
*   **Don't** use pure black (#000000) for text. Always use `on_surface` (#191c1e) to maintain a premium, ink-on-paper feel.
*   **Don't** use standard Material Design elevation shadows. Stick to the Tonal Layering rule.
*   **Don't** use icons without purpose. Every icon should be accompanied by a `label-sm` to ensure the app is "trustworthy" and reduces cognitive load for the user.