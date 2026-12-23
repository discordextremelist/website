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

/**
 * The languages the site is in: each one's code, its name's translation key,
 * and what hreflang calls it. The language menu has a divider before the
 * first one that isn't English.
 */
export const LANGUAGES = [
    {
        code: "en-NZ",
        name: "common.nav.language.en-NZ",
        hreflang: ["en-nz"]
    },
    {
        code: "en-GB",
        name: "common.nav.language.en-UK",
        hreflang: ["en-gb"]
    },
    {
        code: "en-US",
        name: "common.nav.language.en-US",
        hreflang: ["en-us", "en"]
    },
    {
        code: "fr-FR",
        name: "common.nav.language.fr",
        hreflang: ["fr-fr", "fr"]
    },
    {
        code: "de-DE",
        name: "common.nav.language.de",
        hreflang: ["de-de", "de"]
    },
    {
        code: "he-IL",
        name: "common.nav.language.he",
        hreflang: ["he-il", "he"]
    },
    {
        code: "hu-HU",
        name: "common.nav.language.hu",
        hreflang: ["hu-hu", "hu"]
    },
    {
        code: "it-IT",
        name: "common.nav.language.it",
        hreflang: ["it-IT", "it"]
    },
    {
        code: "pt-PT",
        name: "common.nav.language.pt",
        hreflang: ["pt-pt", "pt"]
    },
    {
        code: "es-ES",
        name: "common.nav.language.es-ES",
        hreflang: ["es-es", "es"]
    },
    {
        code: "sv-SE",
        name: "common.nav.language.sv-SE",
        hreflang: ["sv-SE", "sv"]
    },
    {
        code: "nl-NL",
        name: "common.nav.language.nl-NL",
        hreflang: ["nl-NL", "nl"]
    },
    {
        code: "tr-TR",
        name: "common.nav.language.tr-TR",
        hreflang: ["tr-tr", "tr"]
    }
] as const;

/** The URL of the page `req` asked for, in the language `code`. */
export const inLanguage = (
    req: { originalUrl: string; locale: string },
    code: string
) => req.originalUrl.replace(req.locale, code);
