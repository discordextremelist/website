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

import { PresenceUpdateStatus, UserFlags } from "discord.js";
import { isListed } from "../../Function/listings/listing.ts";
import { shuffleArray } from "../../Function/common/array.ts";

/**
 * `Full` narrowed to `Stripped`'s fields, with the rest still present but
 * optional, so the update functions can `delete` them before caching.
 */
type Strippable<Full, Stripped> = Stripped & {
    [K in Exclude<keyof Full, keyof Stripped>]?: Full[K];
};

type strippableBot = Strippable<delBot, featuredBot> & {
    links: Strippable<delBot["links"], featuredBot["links"]>;
};
type strippableServer = Strippable<delServer, featuredServer> & {
    links: Strippable<delServer["links"], featuredServer["links"]>;
};
type strippableTemplate = Strippable<delTemplate, featuredTemplate> & {
    links: Strippable<delTemplate["links"], featuredTemplate["links"]>;
};

/** A cached featured list, or null until it has been filled after startup. */
async function readFeatured<T>(key: string): Promise<T[] | null> {
    const cached = await global.redis?.get(key);
    return cached === null ? null : JSON.parse(cached);
}

export const getFeaturedBots = () => readFeatured<featuredBot>("featured_bots");
export const getFeaturedSFWBots = () =>
    readFeatured<featuredBot>("featured_sfw_bots");
export const getFeaturedServers = () =>
    readFeatured<featuredServer>("featured_servers");
export const getFeaturedTemplates = () =>
    readFeatured<featuredTemplate>("featured_templates");

/** Every document in `collection`. */
const allFrom = <T>(collection: string) =>
    global.db.collection(collection).find().toArray() as unknown as Promise<
        T[]
    >;

/** Delete `fields` from `record`. */
function drop<T extends object>(record: T, fields: (keyof T)[]) {
    for (const field of fields) delete record[field];
}

/**
 * Pick up to six of `records` at random for the home page, and cache them under
 * `key` without the fields `strip` deletes.
 */
async function feature<T>(
    key: string,
    records: T[],
    strip: (record: T) => void
) {
    const featured = shuffleArray(records).slice(0, 6);
    featured.forEach(strip);

    await global.redis?.set(key, JSON.stringify(featured));
}

/** Drop the fields a featured bot is cached without. */
function stripBot(bot: strippableBot) {
    drop(bot, [
        "clientID",
        "prefix",
        "library",
        "tags",
        "serverCount",
        "shardCount",
        "token",
        "longDesc",
        "modNotes",
        "editors",
        "owner",
        "votes",
        "social",
        "theme",
        "widgetbot"
    ]);
    drop(bot.links, [
        "support",
        "website",
        "donation",
        "repo",
        "privacyPolicy"
    ]);
}

/**
 * Feature listed bots under `key`: approved and visible, and online, or with
 * nothing to be online with
 * (no bot scope, unknown flags, or HTTP interactions). `sfwOnly` leaves out
 * bots labelled NSFW.
 *
 * `userFlags && UserFlags.BotHTTPInteractions` is true for any bot with
 * flags; the `&` it should be is ISSUES I-15.
 */
async function refreshFeaturedBots(key: string, sfwOnly: boolean) {
    const statuses = (await global.redis?.hgetall("statuses")) as Record<
        string,
        PresenceUpdateStatus
    >;
    const bots = (await allFrom<delBot>("bots")).filter(
        (bot) =>
            isListed(bot) &&
            !bot.status.siteBot &&
            (!sfwOnly || !bot.labels?.nsfw) &&
            ((statuses[bot._id] &&
                statuses[bot._id] !== PresenceUpdateStatus.Offline) ||
                !bot.scopes?.bot ||
                bot.userFlags === undefined ||
                (bot.userFlags && UserFlags.BotHTTPInteractions))
    );

    await feature<strippableBot>(key, bots, stripBot);
}

export const updateFeaturedBots = () =>
    refreshFeaturedBots("featured_bots", false);
export const updateFeaturedSFWBots = () =>
    refreshFeaturedBots("featured_sfw_bots", true);

export async function updateFeaturedServers() {
    const servers = (await allFrom<delServer>("servers")).filter(
        ({ status }) => status && !status.reviewRequired
    );

    await feature<strippableServer>("featured_servers", servers, (server) => {
        drop(server, [
            "inviteCode",
            "longDesc",
            "previewChannel",
            "owner",
            "status"
        ]);
        drop(server.links, ["website", "donation"]);
    });
}

export async function updateFeaturedTemplates() {
    await feature<strippableTemplate>(
        "featured_templates",
        await allFrom<delTemplate>("templates"),
        (template) => {
            drop(template, [
                "region",
                "locale",
                "afkTimeout",
                "verificationLevel",
                "defaultMessageNotifications",
                "explicitContent",
                "roles",
                "channels",
                "usageCount",
                "longDesc",
                "tags",
                "fromGuild",
                "owner"
            ]);
            drop(template.links, ["linkToServerPage"]);
        }
    );
}
