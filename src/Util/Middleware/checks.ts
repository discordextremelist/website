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

import type { Request, Response } from "express";
import { caches } from "../Services/cache/caches.ts";
import { findBot } from "../Function/bots/findBot.ts";
import type { MessageKey } from "../Function/common/types.ts";
import { jsonError, renderStatus } from "../Function/web/responses.ts";

/**
 * Load the bot named by :id, which can be its ID or its vanity URL, and attach
 * it to req.attached. :id becomes the bot's own ID, so the handler can only
 * change the bot that the permission checks were made on.
 */
export const botExists = async (
    req: Request,
    res: Response,
    next: () => void
) => {
    // TODO: Use redis cache
    // TODO: For the aforementioned to work, I need to confirm all update operations call botCache.update
    const bot = await findBot(req.params.id);

    if (!bot)
        return renderStatus(req, res, 404, res.__("common.error.bot.404"));
    if (bot.status.blacklist)
        return renderStatus(
            req,
            res,
            403,
            // @ts-ignore
            res.__("common.error.bot.blacklist")
        );
    req.params.id = bot._id;
    req.attached.bot = bot;
    next();
};

/**
 * Build a middleware that loads the `kind` of record named by :id, answers 404
 * if it does not exist, and otherwise attaches it to req.attached for the route
 * handler. The 404 is the standard error page, or a
 * JSON error for a listing form's POST (`json: true`).
 *
 * Put it after auth and rank checks, so a request is authorised before the
 * lookup happens, and before ownerOrAssistant, which reads what it attached.
 */
const exists =
    (
        kind: "server" | "template" | "user",
        notFound: MessageKey,
        { json = false }: { json?: boolean } = {}
    ) =>
    async (req: Request, res: Response, next: () => void) => {
        const doc = await global.db
            .collection(caches[kind].name)
            .findOne({ _id: req.params.id });
        if (!doc) {
            if (json) return jsonError(res, 404, [res.__(notFound)]);
            return renderStatus(req, res, 404, res.__(notFound));
        }
        req.attached = { ...req.attached, [kind]: doc };
        next();
    };

export const serverExists = exists("server", "common.error.server.404");

/** serverExists for the edit form's POST, which expects a JSON error. */
export const serverExistsJson = exists("server", "common.error.server.404", {
    json: true
});

export const templateExists = exists("template", "common.error.template.404");

/** templateExists for the edit form's POST, which expects a JSON error. */
export const templateExistsJson = exists(
    "template",
    "common.error.template.404",
    { json: true }
);

export const userExists = exists("user", "common.error.user.404");

/**
 * Read `@me` in :id as the logged-in user's own ID, as the user pages always
 * have. Put it after auth and before userExists.
 */
export const resolveMe = (req: Request, _res: Response, next: () => void) => {
    // auth runs first, so req.user is set.
    if (req.params.id === "@me") req.params.id = req.user!.id;
    next();
};
