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

// Stylesheet links that change when the file does, so browsers can keep the
// file for good.

import { createHash } from "crypto";
import { readFileSync } from "fs";
import path from "path";
import type { Request, Response } from "express";
import settings from "../../../../settings.json" with { type: "json" };

export const PUBLIC_DIR = path.resolve("assets/Public");

const hashes = new Map<string, string>();

/** A short hash of a public file's contents, such as "/css/del.css". */
function hashOf(url: string): string {
    // In development the files change while the site is running.
    const known = !settings.website.dev && hashes.get(url);
    if (known) return known;

    const hash = createHash("sha256")
        .update(readFileSync(path.join(PUBLIC_DIR, url)))
        .digest("hex")
        .slice(0, 12);
    hashes.set(url, hash);
    return hash;
}

/** The URL views link to a public file by: the file's own, plus its hash. */
export const asset = (url: string) => `${url}?v=${hashOf(url)}`;

/**
 * For express.static: lets browsers keep a file for a year when it was asked
 * for by its asset() URL. A request with an old hash, or none, is checked for
 * changes as usual.
 */
export function cacheAssets(res: Response, file: string) {
    const version = (res.req as Request).query.v;
    if (!version) return;

    const url = "/" + path.relative(PUBLIC_DIR, file).split(path.sep).join("/");
    if (version === hashOf(url))
        res.setHeader("Cache-Control", "public, max-age=31536000, immutable");
}
