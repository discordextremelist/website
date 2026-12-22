/*
Discord Extreme List - Discord's unbiased list.

Copyright (C) 2020-2025 Carolina Mitchell, John Burke, Advaith Jagathesan

This program is free software: you can redistribute it and/or modify
it under the terms of the GNU Affero General Public License as published
by the Free Software Foundation, either version 3 of the License, or
(at your option) any later version.

This program is distributed in the hope that it will be useful,
but WITHOUT ANY WARRANTY; without even the implied warranty of
MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
GNU Affero General Public License for more details.

You should have received a copy of the GNU Affero General Public License
along with this program.  If not, see <https://www.gnu.org/licenses/>.
*/

// Renders the templates in views/ with Eta. See docs/VIEWS.md.

import path from "path";
import { Eta } from "eta";
import type { Response } from "express";
import settings from "../../../../settings.json" with { type: "json" };
import type { Components, Pages } from "../../../../views/types.ts";
import { viewGlobals } from "./viewGlobals.ts";

const eta = new Eta({
    views: path.resolve("views"),
    // In development, templates change while the site is running.
    cache: !settings.website.dev,
    // Errors name the template and line they came from.
    debug: settings.website.dev,
    autoTrim: false,
    // Eta prints null and undefined as words. A missing value should be blank.
    autoFilter: true,
    filterFunction: (value) => String(value ?? ""),
    // Eta's include() also passes on everything the calling template was
    // given. component() only passes the globals and the props it's called with.
    functionHeader:
        "const component = (name, props) => this.render(`/components/${name}`, { ...it.globals, globals: it.globals, ...props }, options);"
});

/** Render `template` with `props` and the globals every template has. */
function render(res: Response, template: string, props: object) {
    const globals = viewGlobals(res);
    return eta.render(template, { ...globals, globals, ...props });
}

/** The HTML of the component views/components/`name`. */
export const renderComponent = <Name extends keyof Components>(
    res: Response,
    name: Name,
    props: Components[Name]
): string => render(res, `/components/${name}`, props);

/** Answer with the page views/pages/`name`. */
export function renderPage<Name extends keyof Pages>(
    res: Response,
    name: Name,
    props: Omit<Pages[Name], "req">
) {
    let html: string;
    try {
        html = render(res, `/pages/${name}`, props);
    } catch (error) {
        // As res.render does, so an async handler's error is still answered.
        return res.req.next!(error);
    }
    res.send(html);
}
