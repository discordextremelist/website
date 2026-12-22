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

import * as crypto from "crypto";
import { ObjectId } from "mongodb";

/** A new admin token for the user `id`. */
function newAdminToken(id: string) {
    return "DELadminKey_" + crypto.randomBytes(16).toString("hex") + `-${id}`;
}

/**
 * Give the admin `id` a new token, with the fields in `extra`. `newId` makes
 * the _id for an admin who has no token yet.
 */
async function saveNewToken(
    id: string,
    extra: { validUntil?: number } = {},
    newId: () => unknown = () => id
) {
    const tokens = global.db.collection<any>("adminTokens");
    const current = await tokens.findOne({ _id: id });
    const fields = {
        token: newAdminToken(id),
        lastUpdate: Date.now(),
        ...extra
    };

    return current
        ? await tokens.updateOne({ _id: id }, { $set: fields })
        : await tokens.insertOne({ _id: newId(), ...fields });
}

export async function tokenResetAll() {
    const users: delUser[] = await global.db
        .collection<delUser>("users")
        .find()
        .toArray();

    const tokenRefreshing = await global.db
        .collection<any>("webOptions")
        .findOne({ _id: "tokenRefreshing" });

    const refresh = {
        lastUpdate: Date.now(),
        validUntil: Date.now() + 300000
    };

    if (!tokenRefreshing)
        return await global.db
            .collection<any>("webOptions")
            .insertOne({ _id: "tokenRefreshing", ...refresh });

    if (tokenRefreshing.validUntil <= Date.now()) {
        await global.db
            .collection("webOptions")
            .updateOne({ _id: "tokenRefreshing" }, { $set: refresh });

        for (const user of users) {
            if (user.rank.admin === true) {
                await saveNewToken(user._id, {
                    validUntil: refresh.validUntil
                });
            } else {
                // Handle demotions
                const token = await global.db
                    .collection("adminTokens")
                    .findOne({ _id: user._id });
                if (token) {
                    await global.db
                        .collection("adminTokens")
                        .deleteOne({ _id: token._id });
                }
            }
        }
    }
}

export const tokenReset = (id: string) =>
    saveNewToken(id, {}, () => new ObjectId(id));

export async function verifyToken(id: string, token: string) {
    const adminToken = await global.db
        .collection<any>("adminTokens")
        .findOne({ _id: id });
    if (!adminToken) return false;
    return adminToken.token === token && adminToken._id === id;
}
