# Pages and scripts

DEL's pages are [Eta](https://eta.js.org) templates in `views`, and the scripts
that run on them are TypeScript in `assets/Scripts`.

| Folder             | What's in it                                                   |
| ------------------ | -------------------------------------------------------------- |
| `views/layouts`    | The parts around a page: its `<head>`, navbar and footer       |
| `views/pages`      | One template for each page                                     |
| `views/components` | Anything used more than once, such as cards, buttons and forms |
| `assets/Scripts`   | The browser scripts, compiled to `assets/Public/js`            |

## Rendering a page

Routes call `renderPage` from `src/Util/Function/web/views.ts`:

```ts
renderPage(res, "bots/view", { title, subtitle, bot });
```

`views/types.ts` lists what each page, component and layout takes. A new
template needs an entry there. TypeScript then checks that everything using the
template passes the right things, and `pnpm views-check` checks the templates
themselves. That includes message keys, so a misspelt one is an error.

`renderComponent` gives the HTML of one component. Search uses it for its
cards.

## Writing a template

What a template was given is on `it`:

```html
<% const { bot } = it; %>
<h1><%= bot.name %></h1>
<%~ component("button", { href: bot.links.invite, label: it.__("common.invite.full") }) %>
```

- `<%= %>` escapes HTML. Use it for anything a user wrote.
- `<%~ %>` doesn't. It's for components, and for HTML that has already been
  sanitised.
- `component(name, props)` gives a component's HTML. A component only gets the
  props passed to it, and the globals.
- `layout(name, props)` puts the page in a layout.
- `capture(() => { %> … <% })` gives the HTML in between, to pass to a
  component.

The globals are in `src/Util/Function/web/viewGlobals.ts`. They include `__` for
messages, `req`, `linkPrefix`, and `attributes`, which writes an element's
attributes and leaves out any that are false or missing.

One template covers left-to-right and right-to-left languages. Where the order
of something has to change, use `it.rtl`.

Users' custom CSS relies on the classes and IDs on the page, so be careful
about renaming them.

## Browser scripts

`site.ts` runs on every page. A page adds its own in its call to `layout`:

```html
<% layout("/layouts/base", { scripts: ["search"], pageData: { search: { query } } }); %>
```

Scripts can't use template tags. Anything they need from the server goes in
`pageData`, which has its types in `assets/Scripts/lib/pageDataTypes.d.ts`.

Some things only need an attribute:

| Attribute           | What it does                                          |
| ------------------- | ----------------------------------------------------- |
| `data-modal="name"` | Opens the modal with that name                        |
| `data-close-modal`  | Closes the modal it's in                              |
| `data-copy="text"`  | Copies the text                                       |
| `data-fallback`     | Shows the default avatar if the image doesn't load    |
| `data-popup`        | Opens the link in a small window                      |

After changing a script, run `pnpm js-compile` and commit the compiled
JavaScript. A check on each pull request makes sure they match.
