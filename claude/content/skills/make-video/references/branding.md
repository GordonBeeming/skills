# Branding

The video's look is `src/data/theme.json`, written by `scripts/theme.mjs`, which reads the
`brand-guidelines` skill's assets. Nothing brand-specific lives in this skill.

## Resolution

`brand-guidelines/references/routing.md` decides, in order: an explicit ask, the path or repo the
brief belongs to, then personal. The lockup rule from `references/logos.md` is applied by `theme.mjs`:

| Brand | Lockup | Marks |
|---|---|---|
| personal | none | no logo anywhere; the lower third carries the name and tagline |
| ssw | single | SSW |
| asf, fortress, tina | dual | the customer's mark, a hairline, then SSW's |

## theme.json

```json
{
  "brand": "ssw", "name": "SSW", "tagline": "Enterprise Software Development", "link": "ssw.com.au",
  "bg": "#FAFAFA", "bgAlt": "#F5F5F5", "text": "#333333", "muted": "#797979",
  "accent": "#CC4141", "accent2": "#9E3232", "ui": "#EFECEC",
  "fontDisplay": "Inter", "fontBody": "Inter", "fontMono": "IBM Plex Mono",
  "fontDisplayFallback": "-apple-system, 'Helvetica Neue', Helvetica, Arial, sans-serif",
  "fontBodyFallback": "...", "fontMonoFallback": "...",
  "lockup": "single", "logo": "brand/logo.png", "secondLogo": null,
  "logoHeight": 1, "secondLogoHeight": 1
}
```

Colours come from the brand's `infographic-tokens.css` light block (`--ig-bg`, `--ig-text`,
`--ig-primary` and so on); name, tagline and link from `brand-facts.json`, verbatim. Fonts are
Google Fonts family names loaded at render time by `src/brand/Fonts.tsx`; a family Google does not
serve (ASF's Ballinger) is skipped and the fallback stack carries the frame. Light is the only
video theme; dark is not offered.

## Custom brand

`--brand custom` asks one batch, and the answers become `~/Developer/artifacts/_brands/<slug>.json`:

| Field | Question | Required |
|---|---|---|
| `name` | Brand name as it should read on screen | yes |
| `primary` | Primary colour, hex | yes |
| `text` | Text colour on a light surface, hex | yes |
| `secondary` | Second accent, hex | no (defaults to primary) |
| `font` | Google Fonts family for display and body | no (Inter) |
| `logo` | Path to a logo file for a light surface (PNG or SVG) | no (no lockup) |
| `withSsw` | Is this SSW work for the brand (adds SSW's mark, dual lockup)? | no (false) |
| `tagline`, `link` | Lower third and outro text | no |

`new-project.sh --custom <that file>` is then the same as a named brand. A logo is always a real
file the brand owns; never a drawn or generated stand-in.
