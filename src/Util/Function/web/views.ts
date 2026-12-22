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

// The site's template engine: Eta, rendering the templates in views/.
// See docs/VIEWS.md.

import path from "path";
import { Eta } from "eta";
import type { Express } from "express";
import settings from "../../../../settings.json" with { type: "json" };

const VIEWS_DIR = path.resolve("views");

const eta = new Eta({
    views: VIEWS_DIR,
    // In development, templates change while the site is running.
    cache: !settings.website.dev,
    // Errors name the template and line they came from.
    debug: settings.website.dev,
    autoTrim: false,
    // Eta prints null and undefined as words. A missing value should be blank.
    autoFilter: true,
    filterFunction: (value) => String(value ?? "")
});

/** Render the template `name`, a path from views/ without its extension. */
export const renderView = (name: string, data: object) =>
    eta.render(name, data);

/** Make res.render use Eta. */
export function useViews(app: Express) {
    app.engine("eta", (file, data, done) => {
        try {
            done(null, renderView(path.relative(VIEWS_DIR, file), data));
        } catch (error) {
            done(error);
        }
    });
    app.set("views", VIEWS_DIR);
    app.set("view engine", "eta");
}
