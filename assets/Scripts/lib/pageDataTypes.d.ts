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
 * What pages pass to their scripts, by the part of the page it's for. The
 * views check what they pass against this, and so do the scripts that read it.
 */
export type PageData = {
    /** On every page. */
    site: {
        version: string;
        node: string;
        responseTime: number;
        lightTheme: boolean;
        licenceTitle: string;
    };
    home: { seizureWarning: string };
    search: { url: string; query: string; noResults: string };
    editor: { theme: string };
    botForm: {
        /** The bot being edited, if there is one. */
        bot?: string;
        /** The names of the fields for its tags. */
        tags: string[];
        messages: Record<
            | "id"
            | "idDetails"
            | "clientID"
            | "clientIDDetails"
            | "invalidID"
            | "idTooLong"
            | "conflict"
            | "notPublic"
            | "noBot"
            | "invalidClientID"
            | "clientIDTooLong",
            string
        >;
    };
    /** On the server and template forms, only when submitting a new one. */
    inviteForm: {
        kind: "server" | "template";
        messages: Record<
            "invalid" | "tooLong" | "isLink" | "conflict",
            string
        > & { expires?: string };
    };
    /** A WidgetBot chat in the page's corner. */
    crate: {
        server: string;
        channel: string;
        shard?: string;
        /** More of the crate's options, as JSON. */
        options?: string;
        notification?: Record<string, string | number>;
    };
    server: { inviteCode: string; locale: string };
    template: { id: string; locale: string; uses: string };
};
