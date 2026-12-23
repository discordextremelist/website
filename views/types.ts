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

// What each template is given. pnpm views-check checks every template, every
// component() and layout() call and every renderPage() call against this. See
// docs/VIEWS.md.

import type { GuildMember, PresenceStatus } from "discord.js";
import type { PageData } from "../assets/Scripts/lib/pageDataTypes.d.ts";
import type { MessageKey } from "../src/Util/Function/common/types.ts";
import type { staffReasons } from "../src/Util/Function/staff/staffReasons.ts";

export type Label = MessageKey;

/** Get a translation, in the visitor's language or in `locale`. */
export type Translate = {
    (key: MessageKey, ...args: unknown[]): string;
    (options: { phrase: MessageKey; locale: string }): string;
};

/** What the variables middleware and i18n put in res.locals. */
export type PageLocals = {
    __: Translate;
    /** The visitor's language as a URL prefix, such as "/en-NZ". */
    linkPrefix: string;
    defaultLang: string;
    baseURL: string;
    dev: boolean;
    announcement: announcement & { default: string[] };
    del: { version: string; node: string };
    requestedAt: number;
    premidPageInfo: string;
    hideLogin: boolean;
    htmlDir: "ltr" | "rtl";
    socialMedia: Record<"twitter" | "github" | "patreon", string>;
    discordServer: string;
    mobile: boolean;
    phone: boolean;
    tablet: boolean;
    preferredTheme: string;
    monacoTheme: string;
};

/** HTML that's already safe to print, usually from capture() or component(). */
type Html = string;

type Attributes = Record<string, string | number | boolean | null | undefined>;

// --- Layouts ---------------------------------------------------------------

export type Layouts = {
    "/layouts/base": {
        /** The description search engines and link previews show. */
        subtitle?: string;
        /** What page this is, for search engines: names and paths, in order. */
        breadcrumbs?: [name: string, path: string][];
        /** The listing or user the page is about, for link previews. */
        about?: {
            /** Without an extension. */
            image: string;
            /** Only for listings. */
            path?: string;
            author?: string;
        };
        /** A bot whose own colours the page takes. */
        accentBot?: Pick<delBot, "theme">;
        /** More for the <head>: stylesheets, or scripts from elsewhere. */
        head?: Html;
        /** The page's own scripts, from assets/Scripts. */
        scripts?: string[];
        pageData?: Partial<PageData>;
    };
    /** For error pages that can't count on the rest of the site working. */
    "/layouts/bare": Record<string, never>;
};

// --- Components ------------------------------------------------------------

export type Button = {
    label: string;
    /** Such as "is-danger". */
    className: string;
    /** Font Awesome classes. */
    icon?: string;
    /** A button without one is a <button>. */
    href?: string;
    /** Opens in a new tab. */
    external?: boolean;
    /** Puts the icon after the text in right-to-left languages. */
    mirrored?: boolean;
    attrs?: Attributes;
};

type MaybeButton = Button | "" | false | null | undefined;

export type MenuItem = {
    label: string;
    icon: string;
    className?: string;
    href?: string;
    external?: boolean;
    /** Copies this when clicked, instead of being a link. */
    copy?: string;
    attrs?: Attributes;
};

/** What a form field's label can have after its text. */
type LabelNote = { text: string; colour?: string };

type Field = {
    label?: string;
    note?: LabelNote;
    /** A paragraph between the label and the input. */
    details?: Html;
    detailsId?: string;
    labelId?: string;
};

type Tags = Record<string, { name: string; label: MessageKey; colour: string }>;

/** A server or template on its own page. */
type ManagedListing = {
    id: string;
    ownerId: string;
    path: string;
    /** It can be approved or declined. */
    inReview?: boolean;
};

type Card = { search?: boolean; profile?: boolean };

export type Components = {
    /** `icon` is its Font Awesome classes, as it is everywhere here. */
    icon: { icon: string; className?: string; title?: string };
    badge: { title: string; icon: string; large?: boolean };
    hero: {
        icon: string;
        title: string;
        subtitle?: string;
        subtitleHTML?: Html;
        /** Under the subtitle. */
        extra?: Html;
    };
    button: Button;
    /** Leaves out any that are false or missing. */
    buttons: { buttons: MaybeButton[]; className?: string; attrs?: Attributes };
    dropdown: { label: string; icon: string; className: string; items: Html };
    menuItem: MenuItem;
    /** A name and value. */
    tag: {
        name: string;
        colour: string;
        value?: string | number;
        html?: Html;
        id?: string;
    };
    /** An icon and label, linking to `href` if it has one. */
    labelTag: { label: string; icon: string; className: string; href?: string };
    /** A server's or template's tags. */
    communityTags: { tags: string[] };
    userLink: { id: string; name?: string };
    pagination: {
        path: string;
        page: unknown;
        pages: number;
        pageParam: string;
    };
    tabs: {
        tabs: { label: string; icon: string; body: Html; className?: string }[];
    };
    modal: {
        /** Opened by anything with this name as its data-modal. */
        name: string;
        id?: string;
        title: string;
        titleClass?: string;
        icon?: string;
        headClass?: string;
        bodyClass?: string;
        body: Html;
        footer?: Html;
        /** Shows an X in the corner. */
        closable?: boolean;
        /** Makes the body and footer a form that posts here. */
        action?: string;
    };
    message: { colour: string; title?: string; text: string };

    "nav/index": { title?: string };
    "nav/link": {
        label: string;
        icon: string;
        href: string;
        external?: boolean;
        id?: string;
        className?: string;
        labelClass?: string;
    };
    "nav/menu": {
        id: string;
        label: string;
        labelId?: string;
        icon: string;
        body: Html;
    };
    "nav/languages": Record<string, never>;
    footer: Record<string, never>;

    "form/errors": Record<string, never>;
    "form/heading": { text: string };
    "form/label": Field;
    "form/input": Field & {
        name: string;
        icon: string;
        type?: string;
        value?: string | null;
        placeholder?: string;
        id?: string;
        attrs?: Attributes;
        after?: Html;
    };
    /** A code's input, after the start of the link it's from. */
    "form/code": Field & {
        id: string;
        name: string;
        prefix: string;
        value?: string;
        placeholder: string;
        after?: Html;
    };
    "form/tick": {
        id: string;
        /** Its ID, unless given. */
        name?: string;
        label: string;
        /** One of the site's colours, as in is-link. */
        colour: string;
        textColour?: string;
        checked?: boolean;
        type?: "checkbox" | "radio";
        value?: string;
    };
    "form/tags": { tags: Tags; selected?: string[] };
    "form/communityTags": { tags: Tags; selected?: string[] };
    "form/switch": {
        id: string;
        name: string;
        label: string;
        colour: string;
        textColour?: string;
        details?: string;
        detailsColour?: string;
        /** Puts the details under the switch. */
        detailsAfter?: boolean;
        checked?: boolean;
    };
    "form/select": Field & {
        name: string;
        options: Html;
        id?: string;
        icon?: string;
        required?: boolean;
    };
    /** A code editor that fills in a hidden field. */
    "form/editor": Field & {
        name: string;
        id: string;
        /** The ID of the field the editor fills in. */
        fieldId: string;
        language?: "markdown" | "css";
        value?: string;
        short?: boolean;
        after?: Html;
    };
    "form/longDescription": {
        label: string;
        details?: Html;
        value?: string;
        /** For listings that can't use as much HTML. */
        basic?: boolean;
        optional?: boolean;
    };
    "form/widgetbotInvite": { href?: string; className?: string };
    "form/actions": { buttons: MaybeButton[] };
    /** The form for submitting or editing a listing. Its script sends it. */
    "form/listing": {
        /** Where it's posted to. */
        action: string;
        /** Where its cancel button goes. */
        cancelURL: string;
        /** Where saved listings' pages are, such as "/bots". */
        listings: string;
        /** The listing being edited, if there is one. */
        listing?: string;
        body: Html;
    };
    "form/plain": {
        body: Html;
        id?: string;
        /** Its save button's text. */
        submit?: string;
        /** After the save button. */
        buttons: MaybeButton[];
        /** Above the form. */
        before?: Html;
        /** Warns someone leaving with unsaved changes. */
        guard?: boolean;
    };

    "cards/listing": {
        /** The card's kind, as in is-bot-card. */
        kind: "bot" | "server" | "template" | "user";
        name: string;
        description: string;
        image: string;
        /** Its image's alt text. */
        alt: string;
        imageClass?: string;
        badges?: Html;
        half?: boolean;
        /** What's above the buttons. */
        extra?: Html;
        buttons: MaybeButton[];
    };
    "cards/bot": Card & {
        bot: featuredBot | delBot | delQueueBot;
        queue?: "review" | "invite";
    };
    "cards/server": Card & {
        server: featuredServer | delServer;
        queue?: boolean;
    };
    "cards/template": Card & { template: featuredTemplate | delTemplate };
    "cards/user": Card & { user: delUser };
    "cards/member": { member: AboutMember };
    cards: { cards: Html[] };

    /** A page of cards of listings, with links to the others. */
    "listing/list": Paginated & {
        listings: "bots" | "servers" | "templates";
        cards: Html[];
    };
    "listing/hero": {
        avatar: Components["listing/avatar"];
        body: Html;
        className?: string;
        banner?: string;
        centred?: boolean;
        after?: Html;
    };
    "listing/avatar": {
        image: string;
        alt: string;
        title?: string;
        status?: string;
        draggable?: boolean;
    };
    "listing/name": {
        id: string;
        name: string;
        badges?: Html;
        subtitle?: string;
        subtitleHTML?: Html;
    };
    "listing/row": { kind: "buttons" | "tags"; body: Html };
    "listing/manage": ManagedListing;
    "listing/staffMenu": ManagedListing;
    "listing/ownerButtons": { path: string; editPath?: string };
    "listing/deleteButton": Record<string, never>;
    "listing/reportButton": Record<string, never>;
    "listing/report": { name: string; url: string; bot?: boolean };
    "listing/deleteModal": {
        warning: string;
        buttons: Button[];
        cancelClass?: string;
    };

    "bots/badges": {
        bot: Pick<delBot, "labels"> & {
            status: delBot["status"] & { pendingTicket?: boolean };
        };
        /** For the bot's own page. */
        large?: boolean;
    };
    "bots/votes": { bot: delBot; votes: number };
    "bots/staffMenu": { bot: delBot; scopes: string };
    "bots/actionModal": {
        name: string;
        title: string;
        warning: string;
        action: string;
        field: string;
        placeholder: string;
        icon: string;
        colour: string;
    };
    "bots/command": { command: Command };

    "templates/channel": { channel: delTemplate["channels"][number] };
    "templates/role": { role: delTemplate["roles"][number] };
    "templates/settings": { template: delTemplate };
    "templates/column": {
        id: string;
        arrowId: string;
        title: string;
        body: Html;
    };

    "staff/punishment": {
        punishment: staffStrike | staffWarning;
        className: string;
    };
    "staff/handledBots": {
        user: delUser;
        range: "thisWeek" | "prevWeek" | "allTime";
    };
    "staff/stats": {
        title: string;
        stats: { name: string; value?: string | number; html?: Html }[];
    };
    "staff/memberCard": { user: delUser };
    "staff/log": { log: auditLog };

    "users/deleteModal": {
        title: string;
        warning: string;
        action: string;
        username: string;
        placeholder: string;
        help?: string;
        submit: string;
    };

    snake: Record<string, never>;
    "head/editor": { sanitizer?: boolean };
    "head/listing": { toasts: boolean };
    "docs/route": {
        method: "get" | "post";
        path: string;
        title: string;
        locked?: boolean;
        /** The gists with an example of each. */
        requestBody?: string;
        response: string;
    };
    "docs/library": {
        title: string;
        author: string;
        links: [label: string, url: string][];
        install?: string;
        gist: string;
        /** Where to read more, if it's a wrapper for the whole API. */
        wrapper?: { label: string; url: string };
    };
    "docs/gist": { id: string };
    "docs/apiVersion": { name: string; available: boolean };
};

/** A bot's command, or one of its subcommands. */
export type Command = {
    name: string;
    description: string;
    options?: (Omit<Command, "options"> & {
        type: number;
        required?: boolean;
        options?: Command["options"];
    })[];
};

export type AboutMember = Pick<
    GuildMember,
    "id" | "rank" | "avatar" | "username" | "discriminator"
>;

// --- Pages -----------------------------------------------------------------

type Titled = { title: string; subtitle: string };
/** A page only logged-in visitors reach. */
type Authed = { req: AuthedRequest };
type Paginated = Pick<Components["pagination"], "page" | "pages" | "pageParam">;

export type Pages = {
    home: {
        title: string;
        bots: featuredBot[] | null;
        servers: featuredServer[] | null;
        templates: featuredTemplate[] | null;
    };
    about: Titled &
        Record<"staff" | "donators" | "contributors", AboutMember[]>;
    legal: Titled & { icon: string; text: string };
    login: Titled;
    search: Titled & { search: string };
    widgetbot: Titled;
    docs: Titled;
    status: Titled & { status: number; type: "Error" | "Success" };
    error: { error: { message: string; status?: number; stack?: string } };
    banned: Record<string, never>;

    /** Its subtitle can have HTML in it. */
    "bots/list": Titled & Paginated & { icon: string; bots: delBot[] };
    "bots/view": Titled & {
        bot: delBot;
        botOwner: delUser | null | undefined;
        botStatus: PresenceStatus;
        showStatus: boolean;
        editors: delUser[];
        longDesc: Html;
        votes: number;
        privacyIsURL: boolean;
        scopes: string;
    };
    "bots/form": Titled &
        Authed & {
            mode: "submit" | "edit" | "resubmit";
            /** The bot being edited or resubmitted. */
            bot?: delBot;
            /** Points out that archived bots can be resubmitted. */
            showResubmitNote?: boolean;
            libraries: library[];
            languages: Iterable<string>;
        };

    "servers/list": Titled & Paginated & { servers: delServer[] };
    "servers/view": Titled & {
        server: delServer;
        serverOwner: delUser | null | undefined;
        longDesc: Html;
    };
    "servers/form": Titled & Authed & { server?: delServer };

    "templates/list": Titled & Paginated & { templates: delTemplate[] };
    "templates/view": Titled & {
        template: delTemplate;
        templateOwner: delUser | null | undefined;
        creatorHasProfile: boolean;
        longDesc: Html;
    };
    "templates/form": Titled & Authed & { template?: delTemplate };

    "users/profile": Titled & {
        userProfile: delUser;
        userStatus: PresenceStatus;
        userProfileIsBanned: boolean;
        serversOwner: delServer[];
        templatesOwner: delTemplate[];
    } & Record<
            "botsOwner" | "botsEditor" | "archivedBots" | "hiddenBots",
            delBot[]
        >;
    "users/edit": Titled & Authed & { userProfile: delUser; css: string };
    "users/preferences": Titled & Authed & { css: string };
    "users/data": Titled & Authed & { dataRequestTimeout: boolean };
    "users/snake": Titled & Authed;
    "users/leaderboard": Titled & { users: delUser[] };
    "users/rank": Titled & Authed & { targetUser: delUser };

    "staff/home": Titled &
        Authed & {
            siteStats: Record<
                | "botCount"
                | "serverCount"
                | "templateCount"
                | "userCount"
                | "unapprovedBots",
                number
            >;
        };
    "staff/queue": Titled &
        Authed & {
            bots?: (delBot | delQueueBot)[];
            queue?: "review" | "invite";
            servers?: delServer[];
        };
    "staff/manager": Titled &
        Authed &
        Record<"admin" | "assistant" | "mod", delUser[]>;
    "staff/audit": Titled &
        Authed &
        Paginated & { type: string; types: string[]; logs: auditLog[] };
    "staff/announce": Titled & Authed & { notification?: string };
    "staff/purge": Titled & Authed & { usersPurged: number };
    "staff/reason": Titled &
        Authed & {
            icon: string;
            reasons: ReturnType<typeof staffReasons>;
            placeholder: string;
            cancelURL: string;
        };
    "staff/member": Titled &
        Authed & {
            user: delUser;
            form: "warn" | "strike" | "away" | "standing";
        };
};
