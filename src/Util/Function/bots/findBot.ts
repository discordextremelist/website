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

/**
 * The bot whose ID is `id`, or else the one whose vanity URL is, from the
 * database.
 *
 * The ID always wins. Don't combine the two in one $or query: that returns
 * whichever bot is stored first, so a bot whose vanity URL is another bot's ID
 * could be found in its place, and its owner would pass that bot's permission
 * checks.
 */
export async function findBot(id: string) {
    const bots = global.db.collection<delBot>("bots");
    return (
        (await bots.findOne({ _id: id })) ??
        (await bots.findOne({ vanityUrl: id }))
    );
}
