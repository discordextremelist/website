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

import { ListingCache } from "./listingCache.ts";

/**
 * Bots differ from the other caches in two ways: get() returns undefined for
 * a bot that isn't cached, and older documents stored the ID as `id`, which is
 * copied to `_id` when reading from the cache and when uploading to it.
 */
class BotCache extends ListingCache<delBot, undefined> {
    constructor() {
        super("bots");
    }

    override async get(id: string): Promise<delBot | undefined> {
        const bot = await global.redis?.hget(this.name, id);
        if (!bot) return;

        const parsedBot = JSON.parse(bot);
        if (parsedBot.id) parsedBot._id = parsedBot.id;

        return parsedBot;
    }

    protected override async load(): Promise<delBot[]> {
        const botsDB = await super.load();

        for (const bot of botsDB) {
            // Older documents stored the ID as `id`.
            const legacyId = (bot as delBot & { id?: string }).id;
            if (legacyId) bot._id = legacyId;
        }

        return botsDB;
    }
}

export const botCache = new BotCache();
export const serverCache = new ListingCache<delServer>("servers");
export const templateCache = new ListingCache<delTemplate>("templates");
export const userCache = new ListingCache<delUser>("users");

/** Every cache, by the kind of record it holds. */
export const caches = {
    bot: botCache,
    server: serverCache,
    template: templateCache,
    user: userCache
};

/** The kinds of record the site keeps. */
export type RecordKind = keyof typeof caches;

/** The kinds of record that are listings. */
export type ListingKind = Exclude<RecordKind, "user">;
