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
    templateExists,
    templateExistsJson
} from "../../../Util/Middleware/checks.ts";
import { sanitizeMinimalHtmlEscaped } from "../../../Util/Function/web/sanitize.ts";
import { logListingEvent } from "../../../Util/Function/listings/websiteLog.ts";
import { communityTags } from "../../../Util/Function/listings/listing.ts";
import {
    templateListingErrors,
    withTemplate
} from "../../../Util/Function/templates/templateListing.ts";
import { jsonError, jsonOk } from "../../../Util/Function/web/responses.ts";
import {
    editedTemplateAuditBefore,
    editedTemplateFields
} from "../../../Util/Function/templates/templateRecords.ts";
import { updateRecord } from "../../../Util/Function/common/records.ts";

export class GetEditTemplate extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/:id/edit", [
            variables,
            permission.auth,
            templateExists,
            permission.ownerOrAssistant(
                "template",
                "common.error.template.perms.edit"
            )
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const template: delTemplate | undefined = req.attached.template!;

        res.locals.premidPageInfo = res.__(
            "premid.templates.edit",
            template.name
        );

        const clean = sanitizeMinimalHtmlEscaped(template.longDesc);

        res.render("templates/serverTemplates/edit", {
            title: res.__("page.templates.edit.title"),
            subtitle: res.__("page.templates.edit.subtitle", template.name),
            req,
            template,
            longDesc: clean
        });
    }
}

export class PostEditTemplate extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/:id/edit", [
            variables,
            permission.auth,
            templateExistsJson,
            permission.ownerOrAssistant(
                "template",
                "common.error.template.perms.edit",
                { json: true }
            )
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        const dbTemplate = req.attached.template!;

        res.locals.premidPageInfo = res.__(
            "premid.templates.edit",
            dbTemplate.name
        );

        const errors = templateListingErrors(req.body, res);
        if (errors.length > 0) return jsonError(res, 400, errors);

        const linkToServerPage = req.body.ltsp === "on";
        const tags = communityTags(req.body);

        await withTemplate(req, res, async (template) => {
            const fields = editedTemplateFields(
                req,
                template,
                dbTemplate,
                tags,
                linkToServerPage
            );

            await updateRecord(
                req,
                "template",
                req.params.id,
                fields,
                {
                    type: "EDIT_TEMPLATE",
                    details: {
                        new: { ...fields, fromGuild: dbTemplate.fromGuild },
                        old: editedTemplateAuditBefore(
                            template,
                            dbTemplate,
                            linkToServerPage
                        )
                    }
                },
                {
                    beforeAudit: () =>
                        logListingEvent(req, "template", "edited", {
                            _id: template.code,
                            name: template.name
                        })
                }
            );

            return jsonOk(res, { id: template.code });
        });
    }
}
