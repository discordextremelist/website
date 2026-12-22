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

import moment from "moment";

/**
 * What starting a new week changes on a staff member's record: this week's
 * counts become last week's, and go back to zero. For servers it's the
 * all-time counts that go back to zero.
 */
function newWeek({ staffTracking }: delUser) {
    const { handledBots, handledServers } = staffTracking;
    const fields: Record<string, number> = {};

    for (const count of [
        "total",
        "approved",
        "unapprove",
        "declined",
        "remove",
        "modHidden"
    ] as const) {
        const path = "staffTracking.handledBots";
        fields[`${path}.thisWeek.${count}`] = 0;
        fields[`${path}.prevWeek.${count}`] = handledBots.thisWeek[count];
    }

    for (const count of ["declined", "approved"] as const) {
        const path = "staffTracking.handledServers";
        fields[`${path}.allTime.${count}`] = 0;
        fields[`${path}.prevWeek.${count}`] = handledServers.thisWeek[count];
    }

    return fields;
}

export async function botStatsUpdate() {
    const botStats: botStats | null = await global.db
        .collection<botStats>("webOptions")
        .findOne({ _id: "botStats" });

    if (!botStats) {
        return await global.db.collection<any>("webOptions").insertOne({
            _id: "botStats",
            lastUpdate: Date.now()
        });
    }

    const date = moment().diff(moment(botStats.lastUpdate), "days");
    if (date >= 7) {
        const users: delUser[] = await global.db
            .collection<delUser>("users")
            .find({ "rank.mod": true })
            .toArray();
        for (const user of users) {
            if (user.rank.mod === true) {
                await global.db
                    .collection("users")
                    .updateOne({ _id: user._id }, { $set: newWeek(user) });
            }
        }

        await global.db.collection("webOptions").updateOne(
            { _id: "botStats" },
            {
                $set: {
                    lastUpdate: Date.now()
                }
            }
        );
    }
}
