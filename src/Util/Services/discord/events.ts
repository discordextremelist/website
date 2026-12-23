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

// Client events that aren't about presence: bans, and startup caching.

import settings from "../../../../settings.json" with { type: "json" };
import type { Guild } from "discord.js";
import { hostname } from "os";
import chunk from "chunk";
import { botCache } from "../cache/caches.ts";
import { bot } from "./client.ts";
import { guilds } from "./guilds.ts";
import { uploadStatuses } from "./statuses.ts";

bot.on("guildBanRemove", async (ban) => {
    if (ban.guild.id === settings.guild.main) {
        await global.redis?.hdel("bans", ban.user.id);
    }
});

/**
 * Fetch the bots `ids` so they're cached, and log how many `server` has and how
 * big `guild`'s member cache is now. Both servers' fetches go to the main one,
 * as they always have.
 */
async function fetchMembers(ids: string[], server: string, guild: Guild) {
    const fetched = await guilds.main.members
        .fetch({ user: ids })
        .catch(console.error);
    if (fetched) {
        console.log(
            `Successfully fetched ${fetched.size} bots in ${server} server!`
        );
        console.log(`Cache size after fetching: ${guild.members.cache.size}`);
    }
}

bot.on("ready", async (client) => {
    console.log(`Discord: Connected as ${client.user.tag} (${client.user.id})`);

    await uploadStatuses();

    const lock = await global.redis.get("fetch_lock");

    if (lock && lock != hostname()) {
        console.log(
            `Skipping discord caching. The instance which holds the lock is: ${lock}`
        );
    } else {
        console.time("Cache: Bot cache");
        const bots = await botCache.getAll();
        const botsToFetch: string[] = [];
        if (bots.length < 1)
            return console.log(
                "Failed to get cached bots, or array is empty (check cache)!"
            );
        console.log("Total bots: ", bots.length);
        console.log(
            `Total cache entries: main=${guilds.main.members.cache.size}, bots=${guilds.bot.members.cache.size}`
        );
        bots.forEach((bot) => {
            if (
                !guilds.main.members.cache.has(bot._id) ||
                !guilds.bot.members.cache.has(bot._id)
            )
                botsToFetch.push(bot._id);
        });
        const beforePrimary = guilds.main.members.cache.size;
        const beforeSecondary = guilds.bot.members.cache.size;
        let chunks = chunk<string>(botsToFetch, 750);
        for (const chunk of chunks) {
            await fetchMembers(chunk, "main", guilds.main);
            await fetchMembers(chunk, "bots", guilds.bot);
        }
        const afterPrimary = guilds.main.members.cache.size;
        const afterSecondary = guilds.bot.members.cache.size;
        console.log(
            `Cache grew by ${afterPrimary - beforePrimary} entries for primary, ${afterSecondary - beforeSecondary} secondary.`
        );
        if (!(await redis.get("chan_update_lock"))) {
            await redis.setex("chan_update_lock", 60 * 60 * 1000, hostname()); // Expire every hour (in-case DEL restarts)
        }
        const member_chan =
            guilds.main.channels.cache.get("618583328458670090"); // Too lazy to put in settings.json
        if (member_chan) {
            await member_chan.edit({
                name: `Member Count: ${afterPrimary}`
            });
            if ((await redis.get("chan_update_lock")) == hostname()) {
                console.log("Updating member channel, every 30 minutes!");
                setInterval(async () => {
                    // If this was rust, use of moved value.
                    await member_chan.edit({
                        name: `Member Count: ${guilds.bot.members.cache.size}`
                    });
                }, 30 * 60000);
            }
        }
        await global.redis.del("fetch_lock");
    }
});
