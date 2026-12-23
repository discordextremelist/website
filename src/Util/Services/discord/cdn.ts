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

// Images on Discord's CDN, as the site stores them: the hash and the URL.

const image = <Hash>(folder: string, id: string, hash: Hash) => ({
    hash,
    url: `https://cdn.discordapp.com/${folder}/${id}/${hash}`
});

/** An application's icon. */
export const appIcon = <Hash>(id: string, hash: Hash) =>
    image("app-icons", id, hash);

/** A server's icon. */
export const guildIcon = <Hash>(id: string, hash: Hash) =>
    image("icons", id, hash);

/** A user's avatar. */
export const userAvatar = <Hash>(id: string, hash: Hash) =>
    image("avatars", id, hash);
