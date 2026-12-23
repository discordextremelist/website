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

// The documents and audit entries written when a server listing is
// submitted, edited or synced.

import type { APIInvite } from "discord.js";
import { guildIcon } from "../../Services/discord/cdn.ts";

/** The server an invite is for. */
export type InviteGuild = NonNullable<APIInvite["guild"]>;

/**
 * What a sync $sets from Discord (the server page's sync button and
 * AutoSync), which is also the SYNC_SERVER entry's `new` copy.
 */
export const syncedServerFields = (invite: APIInvite, guild: InviteGuild) =>
    ({
        name: guild.name,
        counts: {
            online: invite.approximate_presence_count!,
            members: invite.approximate_member_count!
        },
        icon: guildIcon(guild.id, guild.icon)
    }) satisfies Partial<delServer>;

/** The SYNC_SERVER entry's `old` copy of the server. */
export const syncedServerAuditBefore = (server: delServer) =>
    ({
        name: server.name,
        counts: {
            online: server.counts.online,
            members: server.counts.members
        },
        icon: {
            hash: server.icon.hash,
            url: server.icon.url
        }
    }) satisfies Partial<delServer>;

/** What an edit $sets, which is also the EDIT_SERVER entry's `new` copy. */
export function editedServerFields(
    req: AuthedRequest,
    invite: APIInvite,
    guild: InviteGuild,
    tags: string[],
    reviewRequired: boolean
) {
    const body = req.body;
    return {
        ...syncedServerFields(invite, guild),
        shortDesc: body.shortDescription,
        longDesc: body.longDescription,
        inviteCode: body.invite,
        previewChannel: body.previewChannel,
        tags,
        links: {
            invite: `https://discord.gg/${body.invite}`,
            website: body.website,
            donation: body.donationUrl
        },
        status: { reviewRequired }
    } satisfies Partial<delServer>;
}

/** The EDIT_SERVER entry's `old` copy of the server. */
export const editedServerAuditBefore = (server: delServer) =>
    ({
        ...syncedServerAuditBefore(server),
        shortDesc: server.shortDesc,
        longDesc: server.longDesc,
        inviteCode: server.inviteCode,
        previewChannel: server.previewChannel,
        tags: server.tags,
        links: {
            invite: server.links.invite,
            website: server.links.website,
            donation: server.links.donation
        },
        status: {
            reviewRequired: server.status.reviewRequired
        }
    }) satisfies Partial<delServer>;

/**
 * The document a submitted server is stored as, which is also the
 * SUBMIT_SERVER entry's `new` copy.
 */
export const submittedServer = (
    req: AuthedRequest,
    invite: APIInvite,
    guild: InviteGuild,
    tags: string[],
    reviewRequired: boolean
) =>
    ({
        _id: guild.id,
        ...editedServerFields(req, invite, guild, tags, reviewRequired),
        owner: {
            id: req.user.id
        }
    }) satisfies delServer;
