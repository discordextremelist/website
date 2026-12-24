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

// Presence statuses, cached in Redis under "statuses".

import { type PresenceStatus, PresenceUpdateStatus } from "discord.js";
import settings from "../../../../settings.json" with { type: "json" };
import { bot } from "./client.ts";
import { postMetric } from "./metrics.ts";

const prefix = "statuses";

/** Cache a member's status. Having none, or no presence, is offline. */
const setStatus = (id: string, status?: PresenceStatus | null) =>
    global.redis?.hmset(prefix, id, status || PresenceUpdateStatus.Offline);

bot.on("presenceUpdate", async (_oldPresence, newPresence) => {
    if (newPresence.member)
        await setStatus(newPresence.member.id, newPresence.status);
});

bot.on("guildMemberAdd", async (member) => {
    await setStatus(member.id, member.presence?.status);

    if (member.guild.id === settings.guild.main) await postMetric();
});

bot.on("guildMemberRemove", async (member) => {
    if (member.guild.id === settings.guild.main) {
        await setStatus(member.id);
        await postMetric();
    }
});

export async function getStatus(id: string) {
    const status = (await global.redis?.hget(
        prefix,
        id
    )) as PresenceUpdateStatus;
    return status || PresenceUpdateStatus.Offline;
}

export async function uploadStatuses() {
    await bot.guilds.fetch();

    bot.guilds.cache.forEach(async (g) => {
        await g.members.fetch({ withPresences: true });
    });

    await Promise.all(
        bot.guilds.cache.map(
            async (g) =>
                await global.redis?.hmset(
                    prefix,
                    new Map(
                        g.members.cache.map((m) => [
                            m.id,
                            m.presence?.status || PresenceUpdateStatus.Offline
                        ])
                    )
                )
        )
    );
}
