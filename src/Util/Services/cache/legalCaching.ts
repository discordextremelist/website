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

import { readFileSync } from "node:fs";
import path from "node:path";
import { renderMarkdown } from "../../Function/web/markdown.ts";

import settings from "../../../../settings.json" with { type: "json" };

const legalMarkdown = ["terms", "privacy"];
const prefix = "legalMarkdown";

export async function getFile(file: string) {
    return await global.redis?.hget(prefix, file);
}

/** Cache the markdown at `file`, a path from the project's root, as HTML. */
async function cacheFile(name: string, file: string) {
    const markdown = readFileSync(path.join(process.cwd(), file)).toString();
    await global.redis?.hmset(prefix, name, renderMarkdown(markdown));
}

export async function updateCache() {
    for (const item of legalMarkdown)
        await cacheFile(item, `assets/Markdown/${item}.md`);

    for (const locale of settings.website.locales.all)
        await cacheFile(
            "guidelines-" + locale,
            `node_modules/del-i18n/website/files/${locale}/guidelines.md`
        );
}
