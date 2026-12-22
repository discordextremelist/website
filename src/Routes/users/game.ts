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

import { AuthedPathRoute, PathRoute } from "../route.ts";
import type { Request, Response } from "express";
import { variables } from "../../Util/Middleware/variables.ts";
import * as permission from "../../Util/Middleware/permissions.ts";
import { userCache } from "../../Util/Services/cache/caches.ts";
import { recordAudit } from "../../Util/Function/staff/recordAudit.ts";
import { jsonMessage } from "../../Util/Function/web/responses.ts";
import { renderPage } from "../../Util/Function/web/views.ts";

export class GetSnake extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/game/snake", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.snake");

        renderPage(res, "users/snake", {
            title: res.__("common.nav.me.playSnake"),
            subtitle: res.__("common.nav.me.playSnake.subtitle")
        });
    }
}

export class GetSnakeLeaderboard extends PathRoute<"get"> {
    constructor() {
        super("get", "/game/snake/leaderboard", [variables]);
    }

    async handle(req: Request, res: Response) {
        res.locals.premidPageInfo = res.__("premid.snake.lb");

        const users = await userCache.getAll();

        renderPage(res, "users/leaderboard", {
            title: res.__("common.nav.me.snakeLB"),
            subtitle: res.__("common.nav.me.snakeLB.subtitle", "25"),
            users: users
                .sort((a, b) => b.game.snakes.maxScore - a.game.snakes.maxScore)
                .splice(0, 25)
        });
    }
}

export class GetProfileSnakes extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/profile/game/snakes", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const user: delUser | null = await global.db
            .collection<delUser>("users")
            .findOne({ _id: req.user.id });

        res.status(200).json({
            error: false,
            status: 200,
            // The variables middleware has already loaded this record.
            result: user!.game.snakes.maxScore
        });
    }
}

export class PostProfileSnakes extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/profile/game/snakes", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        if (req.body.score <= req.user.db.game.snakes.maxScore)
            return jsonMessage(
                res,
                202,
                "Posted score is lower or equal to the user's current high score - no changes were made"
            );

        await global.db
            .collection("users")
            .updateOne(
                { _id: req.user.id },
                { $inc: { "game.snakes.maxScore": 1 } }
            );

        const { maxScore } = req.user.db.game.snakes;
        const game = (score: number) => ({
            game: { snakes: { maxScore: score } }
        });

        await recordAudit({
            type: "GAME_HIGHSCORE_UPDATE",
            executor: req.user.id,
            target: req.user.id,
            reason: req.body.reason,
            details: { old: game(maxScore), new: game(maxScore + 1) }
        });

        await userCache.update(req.user.id);

        jsonMessage(res, 200, "Updated high score");
    }
}
