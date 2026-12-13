# ShopBD design system

Quiet, product-first, built to age well. The products and prices carry the page;
the interface stays out of the way. No gradients, glows, glass blur, emoji in UI,
sparkle icons, or "AI-style" hero copy.

## Principles
- One accent. Brand orange (`primary`) is for the single main action on a screen
  and for sale prices. Everything else is ink on neutral.
- Hairlines over shadows. Cards are white with a 1px `line` border. Shadows only on
  floating layers (menus, drawers, dialogs): `shadow-pop`.
- Real hierarchy through type size and weight, not color.
- Numbers are tabular (`tabular-nums`). Prices use `৳` and `toLocaleString('en-IN')`.
- Motion is short (150–200ms), ease-out, and respects `prefers-reduced-motion`.
- Every list has loading (skeleton), empty and error states.
- Touch targets ≥ 44px on mobile. Focus rings always visible (`ring-2 ring-ink/15`).

## Tokens (see src/index.css `@theme`)
| token | use |
|---|---|
| `canvas` #F4F5F8 | page background |
| `surface` #FFFFFF | cards, header |
| `subtle` #F2F4F7 | image wells, hover rows, inputs |
| `line` #E6E8EE | borders, dividers |
| `ink` #0E1024 | primary text, dark buttons |
| `ink-2` #475467 | secondary text |
| `ink-3` #5F6779 | tertiary text, placeholders |
| `primary` #FD5204 | main CTA, sale price |
| `primary-dark` #DB4500 | CTA hover |

Neutrals are cool greys (slate family) everywhere: never mix in warm greys.
Cards: white, 1px `line` border, `shadow-card`; on hover `shadow-lift` and lift 2px.
Repeated buttons on cards are soft (`primary-soft` / `primary-ink`) and turn solid on hover; one solid dark or orange button per view.
| `primary-soft` #FFF2EB | tinted backgrounds |
| `primary-ink` #BF3B00 | sale prices, small orange text and badges (AA contrast) |
| `success` #157F3D, `warning` #B45309, `danger` #C2261F, `info` #1D4ED8 | status (with `-soft` tints) |

Radius: `rounded-lg` (8px) for small controls, `rounded-xl` (12px) for buttons
and inputs, `rounded-2xl` (16px) for cards and panels.

Type: Geist Variable for everything. Display 40–56px/600/-0.03em; H1 32px; H2 24px;
H3 18px; body 15px/1.6; small 13px; micro 12px.

Layout: `container-x` = max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8. Section
spacing `py-12 sm:py-16`.

## Components (src/components/ui)
Button (primary | dark | outline | ghost | soft | danger; sm | md | lg | icon),
Input, Textarea, Label, Field, Select (native, styled), Badge (neutral | primary |
success | warning | danger | info), Card, Skeleton, Dialog, Sheet (side drawer),
Switch, Tabs, Tooltip, EmptyState, Price, Stars.

## Admin
Same tokens, denser: 14px base, 36px controls, sidebar 248px on `surface` with a
`line` border, content on `canvas`. Charts: ink for the main series, primary for the
highlighted one, `line` for grid. No pie charts for more than 5 slices.
