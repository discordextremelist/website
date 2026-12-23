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

// The premade reasons staff can pick from when they act on a listing.

import type { ListingKind } from "../../Services/cache/caches.ts";
import type { MessageKey } from "../common/types.ts";

type StaffReason = {
    /** The button's ID. */
    id: string;
    /** What the audit log stores as the entry's reasonType. */
    type: number;
    label: MessageKey;
    /** What picking it fills the reason field with. */
    text?: string;
    adminOnly?: boolean;
};

const discordTerms = (type: number): StaffReason => ({
    id: "discordTosViolation",
    type,
    label: "page.remove.premadeReasons.discord.tos",
    text: "Violating Discord's Terms of Use."
});

const delTerms = (type: number): StaffReason => ({
    id: "tosViolation",
    type,
    label: "page.remove.premadeReasons.del.tos",
    text: "Violating our Terms of Use."
});

const inappropriateName = (type: number): StaffReason => ({
    id: "innapAvatarName",
    type,
    label: "page.remove.premadeReasons.inappropriate",
    text: "This server contains an inappropriate avatar and/or name!"
});

const other: StaffReason = {
    id: "other",
    type: 0,
    label: "page.remove.premadeReasons.other"
};

/** The reasons for each kind of listing, in the order the form shows them. */
const STAFF_REASONS: Record<ListingKind, StaffReason[]> = {
    bot: [
        {
            id: "isClone",
            type: 1,
            label: "page.remove.premadeReasons.clone",
            text: "This bot is a clone of BOT_NAME, we don't accept clones!"
        },
        {
            id: "fixRefusal",
            type: 2,
            label: "page.remove.premadeReasons.fixRefusal",
            text: "The bot owner has refused to fix any issues we have pointed out."
        },
        {
            id: "fixNoResponse",
            type: 3,
            label: "page.remove.premadeReasons.fixNoResponse",
            text: "The bot owner did not respond within 48 hours or has ceased contact with us."
        },
        {
            id: "notFixed",
            type: 4,
            label: "page.remove.premadeReasons.notFixed",
            text: "Issues preventing the bot from being approved were not fixed within the allocated 48 hours."
        },
        {
            id: "errOnInvite",
            type: 5,
            label: "page.remove.premadeReasons.errorWhilstInviting",
            text: "Bot is deleted or an UNKNOWN_ERROR when inviting."
        },
        {
            id: "tokenLeak",
            type: 6,
            label: "page.remove.premadeReasons.tokenLeak",
            text: "Victim of it's token being leaked."
        },
        {
            id: "massDM",
            type: 7,
            label: "page.remove.premadeReasons.massDM",
            text: "Sending Mass DMs."
        },
        discordTerms(8),
        delTerms(9),
        {
            id: "cantContactOwner",
            type: 10,
            label: "page.remove.premadeReasons.cantContactOwner",
            text: "The bot owner is not in the DEL server so we could not contact them."
        },
        {
            id: "invalidPrivacyPolicy",
            type: 11,
            label: "page.remove.premadeReasons.invalidPrivacyPolicy",
            text: "The provided privacy policy is invalid."
        },
        {
            id: "discontinued",
            type: 14,
            label: "page.remove.premadeReasons.discontinued",
            text: "Bot owner has discontinued the bot."
        },
        {
            id: "invalidDesc",
            type: 12,
            label: "page.remove.premadeReasons.invalidDesc",
            text: "The bot description is invalid and/or does not meet our requirements, please improve it."
        },
        {
            id: "offline",
            type: 13,
            label: "page.remove.premadeReasons.offline",
            text: "Bot has been offline for a prolonged period of time."
        },
        {
            id: "serverLimit",
            type: 16,
            label: "page.remove.premadeReasons.serverLimit",
            text: "This bot has reached Discord's limit of 100 servers without Discord verification. Please resubmit once it is verified by Discord."
        },
        {
            id: "shitBot",
            type: 15,
            label: "page.remove.premadeReasons.shitBot",
            text: "This bot is just actual shit.",
            adminOnly: true
        },
        other
    ],
    server: [
        inappropriateName(1),
        discordTerms(2),
        delTerms(3),
        {
            id: "notLGBT",
            type: 4,
            label: "page.remove.premadeReasons.notLGBT",
            text: "This server does not appear to be an LGBT server, so we do not accept it to our LGBT server site."
        },
        {
            id: "invalidInvite",
            type: 5,
            label: "page.remove.premadeReasons.invalidInvite",
            text: "The server's invite has expired."
        },
        other
    ],
    template: [
        inappropriateName(1),
        discordTerms(2),
        delTerms(3),
        {
            id: "templateDeleted",
            type: 4,
            label: "page.remove.premadeReasons.templateDeleted",
            text: "The template has been deleted from Discord."
        },
        other
    ]
};

/** The reasons a staff member can pick for `kind`. */
export const staffReasons = (kind: ListingKind, admin: boolean) =>
    STAFF_REASONS[kind].filter((reason) => admin || !reason.adminOnly);
