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
import { variables } from "../../Util/Middleware/variables.ts";
import * as permission from "../../Util/Middleware/permissions.ts";
import { getForeground } from "../../Util/Function/common/format.ts";
import { themes } from "../../../@types/enums.ts";
import entities from "html-entities";
import { DEFAULT_PREFERENCES } from "../../Util/Function/users/userRecords.ts";
import {
    saveRecord,
    updateRecord
} from "../../Util/Function/common/records.ts";

export class GetPreferences extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/account/preferences", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        res.locals.premidPageInfo = res.__("premid.preferences");

        res.render("templates/users/accountPreferences", {
            title: res.__("common.nav.me.preferences"),
            subtitle: res.__("common.nav.me.preferences.subtitle"),
            customGlobalCssDB: entities.decode(
                req.user.db.preferences.customGlobalCss
            ),
            req
        });
    }
}

export class PostPreferences extends AuthedPathRoute<"post"> {
    constructor() {
        super("post", "/account/preferences", [variables, permission.auth]);
    }

    async handle(req: AuthedRequest, res: Response) {
        // Refer to docs/THEME.md in the root directory of this project.
        const theme =
            req.body.theme === "dark" || req.body.theme === "light"
                ? themes[req.body.theme as "dark" | "light"]
                : themes.black;

        const preferences = {
            customGlobalCss: req.body.customCss,
            defaultColour: req.body.iconColour,
            defaultForegroundColour: getForeground(req.body.iconColour),
            enableGames: req.body.noGames !== "on",
            experiments: req.body.experiments === "on",
            theme,
            hideNSFW: req.body.hideNSFW === "on"
        };

        await updateRecord(
            req,
            "user",
            req.user.id,
            { preferences },
            {
                type: "MODIFY_PREFERENCES",
                reason: req.body.reason,
                details: {
                    // The old theme has always been recorded as the new one.
                    old: {
                        preferences: { ...req.user.db.preferences, theme }
                    },
                    new: { preferences }
                }
            }
        );

        res.redirect("/users/@me");
    }
}

export class ResetPreferences extends AuthedPathRoute<"get"> {
    constructor() {
        super("get", "/account/preferences/reset", [
            variables,
            permission.auth
        ]);
    }

    async handle(req: AuthedRequest, res: Response) {
        await saveRecord("user", req.user.id, {
            preferences: DEFAULT_PREFERENCES
        });

        res.redirect("/users/@me");
    }
}
