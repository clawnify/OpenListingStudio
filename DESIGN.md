# OpenListingStudio — design notes

Listing Studio follows the Clawnify app design system, which the app builder supplies on every build: its tokens, type scale, components, 40px toolbar and sidebar. This file keeps only the decisions that are specific to this app. Anything it does not mention follows the design system, so an improvement there reaches this app on its next build.

The tokens live in `src/client/styles.css` (light and dark), the shared parts in `src/client/ui.tsx`. A component never carries a raw hex: the one place colours are typed as values is a brand kit, because those colours are the seller's data, not the interface.

## Colour

- **Accent: coral**, the design system's default. It marks the app's glyph in the sidebar's brand row and nothing else in the chrome.
- The primary button is ink, one per screen: Add product, Launch listing, Regenerate, Upload photo.

## Photos and renders

Most of this app is pictures, so it has one rule of its own for them:

- **A tile whose photo fills it draws its edge above the photo** (`.media-edge` in `styles.css`). An inset ring on the tile itself would sit underneath the image. Product photos, mood-board pins, rendered assets, the result strip and the before / after slider all use it.
- **The chosen tile thickens that edge to ink** (`data-selected="true"`): the product's `main` photo, the result shown on the canvas.
- Labels on a photo (role, cutout, before / after) are small white labels at 90% opacity so the photo shows through.
- A transparent cutout sits on a checkerboard of `sunken` and `surface`, so its alpha is visible.

## The Image tools page

It is an editor, so the canvas behind the image is the sunken tone (the design system's document-canvas exception), the tools rail is white on the right, and the page fills the height under its toolbar instead of scrolling.

## Listing copy

- Every field with a marketplace limit shows its counter in the label row (`142 / 200`), in `danger` once it passes the limit.
- Copy buttons are icon-only with a tooltip and stay beside the field they copy.

## Sample data

When the library is empty, the Products table shows sample rows in `muted` with a `sample` chip, under a warning-tint "Just a preview" notice, and the empty state's action adds the first real product.
