import { AuthedPathRoute } from "../../route.ts";
import { variables } from "../../../Util/Middleware/variables.ts";
import * as permission from "../../../Util/Middleware/permissions.ts";
import e from "express";
import { botExists } from "../../../Util/Middleware/checks.ts";
import { castVote } from "../../../Util/Function/bots/votes.ts";

export class GetUpvote extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/upvote", [variables, permission.auth, botExists]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await castVote(req, res, "up");
    }
}

export class GetDownvote extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/downvote", [variables, permission.auth, botExists]);
    }

    async handle(req: AuthedRequest, res: e.Response, next: e.NextFunction) {
        await castVote(req, res, "down");
    }
}
