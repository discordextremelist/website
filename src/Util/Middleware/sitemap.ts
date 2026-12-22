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

import type { Request, Response } from "express";

import settings from "../../../settings.json" with { type: "json" };

import {
    botCache,
    serverCache,
    templateCache,
    userCache
} from "../Services/cache/caches.ts";
import { isListed } from "../Function/listings/listing.ts";
import { encode } from "html-entities";

const base = settings.website.url;

/** Each page's hreflang links: the language code and the locale it opens. */
const HREFLANGS = [
    ["en", "en-US"],
    ["en-us", "en-US"],
    ["en-gb", "en-GB"],
    ["en-nz", "en-NZ"],
    ["de", "de-DE"],
    ["de-de", "de-DE"],
    ["fr", "fr-FR"],
    ["fr-fr", "fr-FR"],
    ["pt", "pt-PT"],
    ["pt-pt", "pt-PT"],
    ["es", "es-ES"],
    ["es-es", "es-ES"],
    ["he", "he-IL"],
    ["he-il", "he-IL"],
    ["hu", "hu-HU"],
    ["hu-hu", "hu-HU"],
    ["tr", "tr-TR"],
    ["tr-tr", "tr-TR"],
    ["sv", "sv-SE"],
    ["sv-SE", "sv-SE"],
    ["it", "it-IT"],
    ["it-IT", "it-IT"]
];

const url = (path: string, lang: string) => {
    path = encode(path, { level: "xml" });
    const links = HREFLANGS.map(
        ([code, locale]) =>
            `<xhtml:link rel="alternate" hreflang=${`"${code}"`.padEnd(8)}href="${base}/${locale}${path}/"/>`
    );
    return `<url>
        <loc>${base}/${lang}${path}</loc>
        ${links.join("\n        ")}
    </url>`;
};

/** The pages that aren't about a listing or user. */
const PAGES = [
    "",
    "/bots",
    "/servers",
    "/templates",
    "/search",
    "/widgetbot",
    "/docs",
    "/about",
    "/terms",
    "/privacy",
    "/cookies",
    "/guidelines",
    "/auth/login"
];

export const sitemapGenerator = async (req: Request, res: Response) => {
    const lang = req.params.lang;
    const bots = await botCache.getAll();
    const servers = await serverCache.getAll();
    const templates = await templateCache.getAll();
    const users = await userCache.getAll();
    const urls = (paths: string[]) =>
        paths.map((path) => url(path, lang)).join("\n    ");

    res.set("Content-Type", "text/xml");

    res.send(
        `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="https://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml"> 
    ${urls(PAGES)}
    ${urls(bots.filter(isListed).map((b) => `/bots/${b.vanityUrl || b._id}`))}
    ${urls(servers.map((s) => `/servers/${s._id}`))}
    ${urls(templates.map((t) => `/templates/${t._id}`))}
    ${urls(users.map((u) => `/users/${u._id}`))}
</urlset>`
    );
};

export const sitemapIndex = async (_req: Request, res: Response) => {
    res.set("Content-Type", "text/xml");

    res.send(
        `<?xml version="1.0" encoding="UTF-8"?>
<sitemapindex xmlns="https://www.sitemaps.org/schemas/sitemap/0.9">
    ${settings.website.locales.all
        .map(
            (l) =>
                `<sitemap>
        <loc>${base}/${l}/sitemap.xml</loc>
    </sitemap>`
        )
        .join("\n     ")}
</sitemapindex>`
    );
};
