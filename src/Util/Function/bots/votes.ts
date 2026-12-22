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

// Bot upvotes and downvotes.

import type { Response } from "express";
import { updateRecord } from "../common/records.ts";

type Direction = "up" | "down";
type Votes = delBot["votes"];

/** Remove every copy of `userId` from `list`, in place. */
function removeAll(list: string[], userId: string) {
    let index = list.indexOf(userId);
    while (index > -1) {
        list.splice(index, 1);
        index = list.indexOf(userId);
    }
}

/**
 * The bot's votes after `userId` votes `direction`. Voting the same way again
 * takes the vote back; voting the other way moves it across.
 */
function votesAfter(bot: delBot, userId: string, direction: Direction): Votes {
    const positive = [...bot.votes.positive];
    const negative = [...bot.votes.negative];
    const [same, other] =
        direction === "up" ? [positive, negative] : [negative, positive];

    if (same.includes(userId) || other.includes(userId)) {
        if (same.includes(userId)) removeAll(same, userId);

        if (other.includes(userId)) {
            removeAll(other, userId);
            same.push(userId);
        }
    } else {
        same.push(userId);
    }

    return { positive, negative };
}

/**
 * Cast the logged-in user's vote on the bot botExists attached, and go back to
 * its page. The audit entry is UPVOTE_BOT or DOWNVOTE_BOT, or REMOVE_... when
 * the user had already voted that way, with the votes before and after.
 */
export async function castVote(
    req: AuthedRequest,
    res: Response,
    direction: Direction
) {
    const bot = req.attached.bot!;
    const votes = votesAfter(bot, req.user.id, direction);
    const word = direction === "up" ? "UPVOTE" : "DOWNVOTE";
    const { positive, negative } = bot.votes;
    const before = direction === "up" ? positive : negative;

    await updateRecord(
        req,
        "bot",
        bot._id,
        { votes },
        {
            // The ID or vanity URL the vote was sent to.
            target: req.params.id,
            type: before.includes(req.user.id)
                ? `REMOVE_${word}_BOT`
                : `${word}_BOT`,
            details: {
                old: { votes: { positive, negative } },
                new: { votes }
            }
        }
    );

    res.redirect(`/bots/${bot._id}`);
}
