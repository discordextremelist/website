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

import { AuthedPathRoute } from "../route.ts";
import type { Response } from "express";
import * as permission from "../../Util/Middleware/permissions.ts";
import { variables } from "../../Util/Middleware/variables.ts";
import { addListing } from "../../Util/Function/listings/addListing.ts";
import { communityTags } from "../../Util/Function/listings/listing.ts";
import {
    templateListingErrors,
    withTemplate
} from "../../Util/Function/templates/templateListing.ts";
import { jsonError } from "../../Util/Function/web/responses.ts";
import { submittedTemplate } from "../../Util/Function/templates/templateRecords.ts";
import { renderPage } from "../../Util/Function/web/views.ts";

export class GetSubmitTemplate extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/submit", [variables, permission.auth]);
    }

    handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.templates.submit");

        renderPage(res, "templates/form", {
            title: res.__("common.nav.me.submitTemplate"),
            subtitle: res.__("common.nav.me.submitTemplate.subtitle")
        });
    }
}

export class PostSubmitTemplate extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/submit", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.templates.submit");

        // Someone submitting a listed template only hears about that.
        const listed = await global.db
            .collection<delTemplate>("templates")
            .findOne({ _id: req.body.code });
        if (listed)
            return jsonError(res, 409, [
                res.__("common.error.template.conflict")
            ]);

        const errors = templateListingErrors(req.body, res);
        if (errors.length > 0) return jsonError(res, 400, errors);

        const tags = communityTags(req.body);

        await withTemplate(req, res, (template) =>
            addListing(
                req,
                res,
                "template",
                submittedTemplate(req, template, tags)
            )
        );
    }
}
