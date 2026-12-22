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

// The DEL servers and channels, and member lookups in them.

import type * as Discord from "discord.js";
import settings from "../../../../settings.json" with { type: "json" };
import { bot } from "./client.ts";

// There is a chance this will fail on recent bot restart if it didn't cache the channel yet.
// Using .fetch() will by default cache the channel on success, and then from there it shouldn't need to again
// (So on a cold cache these return the fetch's promise, cast to the type the
// caller expects: ISSUES I-23.)
const cached = <T>(
    manager: {
        cache: { get(id: string): unknown };
        fetch(id: string): Promise<unknown>;
    },
    id: string
) =>
    (manager.cache.get(id) ??
        (async () => {
            await manager.fetch(id);
        })()) as T;

const cachedChannel = (id: string) =>
    cached<Discord.TextChannel>(bot.channels, id);
const cachedGuild = (id: string) => cached<Discord.Guild>(bot.guilds, id);

export const channels = {
    get logs() {
        return cachedChannel(settings.channels.webLog);
    },
    get alerts() {
        return cachedChannel(settings.channels.alerts);
    }
};

export const guilds = {
    get main() {
        return cachedGuild(settings.guild.main);
    },
    get testing() {
        return cachedGuild(settings.guild.staff);
    },
    get bot() {
        return cachedGuild(settings.guild.bot);
    }
};

export async function getMember(id: string) {
    if (guilds.main) {
        const mainMember = await guilds.main.members.fetch(id).catch(() => {});
        if (mainMember) return mainMember;
        return await guilds.bot.members.fetch(id).catch(() => {});
    } else return undefined;
}

/**
 * DM a member of the DEL servers, if they're in one. The send isn't waited
 * for, and a failure (closed DMs, say) is logged.
 */
export async function messageMember(id: string, content: string) {
    const member = await getMember(id);
    if (member)
        member.send(content).catch((e) => {
            console.error(e);
        });
}

/** Kick `member`, if there is one. A failure is logged. */
export async function kick(member: Discord.GuildMember | void, reason: string) {
    await member?.kick(reason).catch((e) => {
        console.error(e);
    });
}

/** Kick the bot `id` from the DEL servers. Does nothing in development. */
export async function kickFromMain(id: string, reason: string) {
    const member = await getMember(id);
    if (!settings.website.dev) await kick(member, reason);
}

export async function getTestingGuildMember(id: string) {
    if (guilds.testing) {
        return guilds.testing.members.fetch(id).catch(() => {});
    } else return undefined;
}
