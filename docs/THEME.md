# Themes

DEL has three themes. A user's choice is saved as a number in
`preferences.theme`, and any page can be seen in another theme by adding
`?theme=black`, `?theme=dark` or `?theme=light` to its URL.

| Type | Theme           | Primary   | Page      | Text      |
| ---- | --------------- | --------- | --------- | --------- |
| `0`  | Black (default) | `#0e0e0e` | `#000000` | `#ffffff` |
| `1`  | Dark            | `#23272a` | `#2c2f33` | `#ffffff` |
| `2`  | Light           | `#ececec` | `#ffffff` | `#000000` |

## How they work

Every page loads one stylesheet, `del.css`, and sets the theme on `<html>` with
`data-deltheme`. `data-theme` says whether the theme is `light` or `dark`. The
themes only differ in their custom properties.

- `assets/Sass/themes/_palettes.scss` is the only place a theme's colours are
  set. To change a theme, change it there.
- `assets/Sass/components/_colours.scss` has the colours all the themes share.
- `assets/Sass/_bulma.scss` sets up Bulma.
- `listing.scss` and `docs.scss` are for the listing and documentation pages
  only.

After changing any Sass, run `pnpm css-compile` and commit the compiled CSS. A
check on each pull request makes sure they match.

## Colours to use in styles

| Custom property               | What it is                                      |
| ----------------------------- | ----------------------------------------------- |
| `--delovr-primary-colour`     | The navbar, heroes, footer and cards            |
| `--delovr-page-colour`        | The page background                             |
| `--delovr-recessed-colour`    | Something set into the primary colour           |
| `--delovr-text-colour`        | Text                                            |
| `--delovr-subtitle-colour`    | Subtitles                                       |
| `--delovr-accent`             | The visitor's accent colour                     |
| `--delovr-accent-invert`      | Text on the accent                              |
| `--delovr-accent-hover`       | The accent, slightly darker                     |
| `--delovr-page-accent`        | The accent, or the bot's own colour on its page |
| `--delovr-page-accent-invert` | Text on the page's accent                       |

Bulma's own custom properties start with `--del-`, such as `--del-info`. Users'
custom CSS can use any of these, so don't rename them.
