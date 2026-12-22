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

import { AuthedPathRoute } from "../../route.ts";
import type { Response } from "express";
import * as permission from "../../../Util/Middleware/permissions.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import {
    serverExists,
    serverExistsJson
} from "../../../Util/Middleware/checks.ts";
import { sanitizeMinimalHtmlEscaped } from "../../../Util/Function/web/sanitize.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import {
    reviewRequired,
    serverListingErrors,
    tagHandler,
    withServerInvite
} from "../../../Util/Function/servers/serverListing.ts";
import { jsonError, jsonOk } from "../../../Util/Function/web/responses.ts";
import {
    editedServerAuditBefore,
    editedServerFields
} from "../../../Util/Function/servers/serverRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class GetEditServer extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/edit", [
            variables,
            permission.auth,
            serverExists,
            permission.ownerOrAssistant(
                "server",
                "common.error.server.perms.edit"
            )
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const server: delServer | undefined = req.attached.server!;

        res.locals.premidPageInfo = res.__("premid.servers.edit", server.name);

        const clean = sanitizeMinimalHtmlEscaped(server.longDesc);

        res.render("templates/servers/edit", {
            title: res.__("page.servers.edit.title"),
            subtitle: res.__("page.servers.edit.subtitle", server.name),
            req,
            server,
            longDesc: clean
        });
    }
}

export class PostEditServer extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/edit", [
            variables,
            permission.auth,
            serverExistsJson,
            permission.ownerOrAssistant(
                "server",
                "common.error.server.perms.edit",
                { json: true }
            )
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const server = req.attached.server!;

        res.locals.premidPageInfo = res.__("premid.servers.edit", server.name);

        const errors = await serverListingErrors(req.body, res, 32);
        const tags = tagHandler(req, server);

        if (errors.length > 0) return jsonError(res, 400, errors);

        withServerInvite(
            req,
            res,
            (guild) => {
                const other = guild.id !== server._id;
                if (other)
                    jsonError(res, 400, [
                        res.__("common.error.server.arr.invite.sameServer")
                    ]);
                return other;
            },
            async (invite, guild) => {
                const fields = editedServerFields(
                    req,
                    invite,
                    guild,
                    tags,
                    reviewRequired
                );

                await updateRecord(
                    req,
                    "server",
                    req.params.id,
                    fields,
                    {
                        type: "EDIT_SERVER",
                        details: {
                            new: fields,
                            old: editedServerAuditBefore(server)
                        }
                    },
                    {
                        beforeAudit: () =>
                            logListingEvent(req, "server", "edited", {
                                _id: guild.id,
                                name: guild.name
                            })
                    }
                );

                return jsonOk(res, { id: guild.id });
            }
        );
    }
}
