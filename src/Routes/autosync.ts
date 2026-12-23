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

import express, { type Response } from "express";
import * as discord from "../Util/Services/discord/index.ts";
import {
    caches,
    type ListingKind,
    userCache
} from "../Util/Services/cache/caches.ts";
import { OAuth2Scopes, Routes } from "discord.js";
import type {
    APITemplate,
    APIApplicationCommand,
    APIApplication
} from "discord.js";
import settings from "../../settings.json" with { type: "json" };
import { logListingEvent } from "../Util/Function/listings/websiteLog.ts";
import {
    fetchSlashCommands,
    fetchUserFlags
} from "../Util/Function/bots/botListing.ts";
import { syncedBotFields } from "../Util/Function/bots/botRecords.ts";
import { syncedServerFields } from "../Util/Function/servers/serverRecords.ts";
import { syncedTemplateFields } from "../Util/Function/templates/templateRecords.ts";
import { deleteRecord, saveRecord } from "../Util/Function/common/records.ts";
import { messageListingOwner } from "../Util/Function/listings/ownerMessage.ts";

const router = express.Router();

/** Who AutoSync is in the audit log and the website log. */
const AUTOSYNC = "AutoSync";

/**
 * Sync one cached `kind` record with Discord, going through them in ID order,
 * one each time, and then starting again. `field` is where Redis keeps the
 * next one's ID.
 */
async function syncNext<T extends { _id: string }>(
    res: Response,
    kind: ListingKind,
    field: string,
    sync: (record: T, id: string) => Promise<void>
) {
    const { name } = caches[kind];
    const next = await global.redis?.hget("autosync", field);

    const ids = (await global.redis?.hkeys(name)).sort();
    if (!ids) return res.sendStatus(503);

    const id = next || ids[0];

    const record = await global.db
        .collection<{ _id: string }>(name)
        .findOne({ _id: id });
    if (record) await sync(record as T, id);

    const index = ids.indexOf(id);
    await global.redis?.hset(
        "autosync",
        field,
        ids[index === ids.length - 1 ? 0 : index + 1]
    );

    res.sendStatus(200);
}

/**
 * Delete a server or template that Discord no longer has, and tell the website
 * log and `ownerId`. Each is given its own wording of the reason.
 */
async function removeGone(
    kind: "server" | "template",
    listing: { _id: string; name: string },
    ownerId: string,
    entry: { reason: string; reasonType: number },
    logReason: string,
    ownerReason: string
) {
    await deleteRecord(AUTOSYNC, kind, listing._id, {
        type: kind === "server" ? "REMOVE_SERVER" : "REMOVE_TEMPLATE",
        ...entry
    });

    await logListingEvent(`${AUTOSYNC} System`, kind, "removed", listing, {
        reason: logReason
    });

    await messageListingOwner(ownerId, kind, "removed", listing, {
        reason: ownerReason
    });

    await discord.postWebMetric(kind);
}

async function syncBot(bot: delBot, id: string) {
    try {
        const app = (await discord.bot.rest.get(
            `/applications/${bot.clientID || id}/rpc`
        )) as APIApplication;
        let commands: APIApplicationCommand[] = bot.commands || [];

        if (bot.scopes?.slashCommands) {
            // If the owner can't be found at all, only the command refresh is
            // skipped; the rest still syncs.
            const owner = await userCache.find(bot.owner.id);

            if (
                owner?.auth?.scopes?.includes(
                    OAuth2Scopes.ApplicationsCommandsUpdate
                )
            )
                // Refresh errors are ignored here: there's no one to show
                // them to.
                commands = await fetchSlashCommands(
                    owner,
                    true,
                    app.id,
                    commands
                );
        }

        const userFlags = await fetchUserFlags(bot.scopes?.bot, id);

        await saveRecord("bot", id, {
            ...syncedBotFields(app, commands),
            userFlags
        });

        if (app.bot_public === false) throw "Bot is not public";
    } catch (e) {
        if (!bot.status.archived && !bot.status.siteBot)
            await discord.channels.alerts.send(
                `${settings.emoji.warn} failed to autosync bot **${bot.name}** \`(${id})\`: ${e}\n<${settings.website.url}/bots/${id}>`
            );
    }
}

async function syncServer(server: delServer, id: string) {
    try {
        const invite = await discord.fetchInvite(server.inviteCode);
        // A group-DM invite has no guild. Throwing takes the same path as
        // the TypeError reading invite.guild.id used to: the server is
        // removed as having an invalid invite.
        if (!invite.guild) throw new Error("Invite isn't for a server");
        if (invite.guild.id !== server._id) throw 3350001; // Invite points to a different server
        if (invite.expires_at) throw 3350002; // This invite is set to expire

        await saveRecord(
            "server",
            id,
            syncedServerFields(invite, invite.guild)
        );
    } catch (e) {
        if (
            e != 3350001 &&
            e != 3350002 &&
            (e as { code?: unknown }).code != 10006
        ) {
            // https://discord.com/developers/docs/topics/opcodes-and-status-codes#json
            const reason =
                "Failed to autosync server, assuming the invite is invalid, for another server, or can expire.";

            await removeGone(
                "server",
                server,
                server.owner.id,
                { reason, reasonType: 5 },
                reason,
                "Our AutoSync system has determined this server has either been deleted, or the invite provided to us has expired. If your server is still active, please repost it with a permanent invite!"
            );
        }
    }
}

async function syncTemplate(stored: delTemplate, id: string) {
    try {
        const template = (await discord.bot.rest.get(
            Routes.template(id)
        )) as APITemplate;

        await saveRecord("template", id, syncedTemplateFields(template));
    } catch (e) {
        if ((e as { code?: unknown }).code == 10057)
            // https://discord.com/developers/docs/topics/opcodes-and-status-codes#json
            // may as well reduce the load on web mods - AJ
            await removeGone(
                "template",
                stored,
                stored.creator.id,
                { reason: "Unknown server template (10057)", reasonType: 4 },
                "Failed to autosync template, assuming the template is invalid.",
                "Our AutoSync system has determined this template has been deleted from discord."
            );
    }
}

router.get("/bots", async (_req, res) => {
    await syncNext(res, "bot", "nextBot", syncBot);
});

router.get("/servers", async (_req, res) => {
    await syncNext(res, "server", "nextServer", syncServer);
});

router.get("/templates", async (_req, res) => {
    await syncNext(res, "template", "nextTemplate", syncTemplate);
});

export default router;
