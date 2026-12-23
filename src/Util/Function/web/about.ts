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

// The members the About page credits. Reads the gateway member cache
// (website#375 plans to replace that).

import type { GuildMember, GuildMemberManager } from "discord.js";
import settings from "../../../../settings.json" with { type: "json" };
import * as discord from "../../Services/discord/index.ts";

type NamedMember = { nick?: string | null; user: { username: string } };

const nickSorter = (a: NamedMember, b: NamedMember) =>
    (a.nick || a.user.username).localeCompare(b.nick || b.user.username);

/**
 * The three lists, and the roles that put a member in each: the role's name,
 * its ID and its place in the list. A member is in the first list they have a
 * role for, under the first of its roles they have.
 */
const { roles } = settings;
const GROUPS = {
    staff: [
        ["admin", roles.admin, 3],
        ["assistant", roles.assistant, 2],
        ["mod", roles.mod, 1]
    ],
    donators: [
        ["booster", roles.booster, 2],
        ["donator", roles.donator, 1]
    ],
    contributors: [
        ["translator", roles.translators, 1],
        ["tester", roles.testers, 2]
    ]
} satisfies Record<string, [string, string, number][]>;

type Group = keyof typeof GROUPS;

/**
 * The staff, donators and contributors the About page credits, from the main
 * DEL server's member cache, each list sorted by rank and then name.
 */
export function aboutPageMembers() {
    let members = discord.guilds.main.members as GuildMemberManager;
    if (!members) throw new Error("Fetching members failed!");
    const lists: Record<Group, GuildMember[]> = {
        staff: [],
        donators: [],
        contributors: []
    };

    for (const member of members.cache.filter((m) => !m.user.bot).values())
        for (const group of Object.keys(GROUPS) as Group[]) {
            const role = GROUPS[group].find(([, id]) =>
                member.roles.cache.has(id)
            );
            if (!role) continue;

            [member.rank, , member.order] = role;

            // The user fields the page shows.
            const { avatar, username, discriminator } = member.user;
            Object.assign(member, { avatar, username, discriminator });

            lists[group].push(member);
            break;
        }

    // Every member in these lists had order set above.
    const byRank = (a: GuildMember, b: GuildMember) => a.order! - b.order!;
    return {
        staff: lists.staff.sort(nickSorter).sort((a, b) => byRank(b, a)),
        donators: lists.donators.sort(nickSorter).sort((a, b) => byRank(b, a)),
        contributors: lists.contributors.sort(nickSorter).sort(byRank)
    };
}
