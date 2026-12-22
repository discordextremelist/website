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

import express from "express";
import type { Request, Response } from "express";

import chunk from "chunk";
import path from "path";
import * as ejs from "ejs";
import settings from "../../settings.json" with { type: "json" };

import {
    botCache,
    userCache,
    serverCache,
    templateCache
} from "../Util/Services/cache/caches.ts";
import { isListed } from "../Util/Function/listings/listing.ts";
import { variables } from "../Util/Middleware/variables.ts";
import type { ParsedQs } from "qs";
import { jsonErrorMessage } from "../Util/Function/web/responses.ts";

const renderPath = path.join(process.cwd(), "views/partials");

const router = express.Router();

router.get("/", variables, (req: Request, res: Response) => {
    res.locals.premidPageInfo = res.__("premid.search");

    let search: string | string[] | ParsedQs | ParsedQs[];
    search = typeof req.query.q === "string" ? req.query.q : "";

    return res.render("templates/search", {
        title: res.__("common.search"),
        subtitle: res.__("common.search.subtitle"),
        req,
        search
    });
});

router.post("/", variables, async (req: Request, res: Response) => {
    let { query, only }: { query: string; only: string[] } = req.body;
    if (!query || typeof query !== "string" || typeof only !== "object")
        return jsonErrorMessage(res, 400, "Missing body parameter");
    const originalQuery = query;
    query = query.toLowerCase();
    let isStaff = false;
    if (!!only && only.includes("users")) {
        if (req.user && req.user.id) {
            // The variables middleware has already loaded this record.
            if (!req.user.db.rank.mod)
                return jsonErrorMessage(res, 403, "Forbidden");
            isStaff = true;
        } else {
            return jsonErrorMessage(res, 403, "Forbidden");
        }
    }
    const wanted = <T>(kind: string, cache: { getAll(): Promise<T[]> }) =>
        only.length < 1 || only.includes(kind) ? cache.getAll() : [];
    const [users, bots, servers, templates] = await Promise.all([
        isStaff ? userCache.getAll() : [],
        wanted("bots", botCache),
        wanted("servers", serverCache),
        wanted("templates", templateCache)
    ]);

    const matches = (id: string, name: string) =>
        id === query || name.toLowerCase().includes(query);
    const renderCard = (card: string, locals: Record<string, unknown>) =>
        ejs.renderFile(`${renderPath}/cards/${card}.ejs`, {
            req,
            linkPrefix: res.locals.linkPrefix,
            search: true,
            baseURL: settings.website.url,
            __: res.locals.__,
            ...locals
        });

    const results = chunk(
        await Promise.all([
            ...users
                .filter((user) => matches(user._id, user.fullUsername))
                .map((user) => renderCard("userCard", { user })),
            ...bots
                .filter(
                    (bot) =>
                        matches(bot._id, bot.name) &&
                        isListed(bot) &&
                        !bot.status.siteBot
                )
                .map((bot) =>
                    renderCard("botCard", {
                        bot,
                        queue: false,
                        verificationApp: false,
                        profile: false
                    })
                ),
            ...servers
                .filter((server) => matches(server._id, server.name))
                .map((server) =>
                    renderCard("serverCard", { server, profile: false })
                ),
            ...templates
                .filter((template) => matches(template._id, template.name))
                .map((template) =>
                    renderCard("templateCard", { template, profile: false })
                )
        ]),
        18
    );
    return res.json({
        error: false,
        status: 200,
        data: {
            query: originalQuery,
            pages: results
        }
    });
});

export default router;
