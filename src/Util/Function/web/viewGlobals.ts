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

// What every template can use, as well as the props it's given.

import { encode } from "html-entities";
import type { Request, Response } from "express";
import settings from "../../../../settings.json" with { type: "json" };
import type { PageLocals } from "../../../../views/types.ts";
import { parseDate } from "../common/format.ts";
import { parseAudit } from "../staff/audit.ts";
import { STANDINGS } from "../staff/staff.ts";
import { parseScopes } from "../listings/listing.ts";
import { BOT_TAGS, COMMUNITY_TAGS, SERVER_TAGS } from "../listings/tags.ts";
import { accentStyle } from "./accent.ts";
import { asset } from "./assets.ts";
import { inLanguage, LANGUAGES } from "./languages.ts";

type Attribute = string | number | boolean | null | undefined;
type Image = { hash: string | null; url: string };

const DEFAULT_IMAGE = `${settings.website.url}/img/defaultavatar`;

/**
 * HTML attributes, each with a space before it. An attribute that's true is
 * just its name, and one that's false or missing is left out.
 */
export const attributes = (values: Record<string, Attribute>): string =>
    Object.entries(values)
        .filter(([, value]) => value !== false && value != null)
        .map(([name, value]) =>
            value === true ? ` ${name}` : ` ${name}="${encode(String(value))}"`
        )
        .join("");

/** A server's, template's or user's image, without a file extension. */
const imageURL = (image: Image) => (image.hash ? image.url : DEFAULT_IMAGE);

/** A bot's app icon, or else its avatar, without a file extension. */
const botImageURL = (bot: Pick<delBot, "icon" | "avatar">) =>
    bot.icon?.url || bot.avatar?.url || DEFAULT_IMAGE;

/** JSON that can go in a <script> tag. */
const json = (value: unknown) =>
    JSON.stringify(value).replaceAll("<", "\\u003c");

/** `text` as the listing cards show it: at most 64 characters. */
const truncate = (text: string) =>
    text.length >= 64 ? text.slice(0, 64) + "\u2026" : text;

const { guild, channels, widgetbotv3 } = settings;

export function viewGlobals(res: Response) {
    const locals = res.locals as PageLocals;
    const req: Request = res.req;

    return {
        ...locals,
        req,
        rtl: locals.htmlDir === "rtl",

        accentStyle,
        asset,
        attributes,
        botImageURL,
        imageURL,
        inLanguage,
        json,
        parseAudit,
        parseScopes,
        truncate,
        formatDate: (date: number) => parseDate(locals.__, req.locale, date),

        BOT_TAGS,
        COMMUNITY_TAGS,
        LANGUAGES,
        SERVER_TAGS,
        STANDINGS,
        /** DEL's own servers, and the channels in them the views link to. */
        guild,
        channels,
        widgetbotv3
    };
}

export type ViewGlobals = ReturnType<typeof viewGlobals>;
