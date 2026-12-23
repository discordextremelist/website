import type { Request, Response } from "express";

export type Nullable<T> = T | null;

/** A translation key `res.__` accepts. */
export type MessageKey = Parameters<Response["__"]>[0];

export type BotTags =
    | "slashcommands"
    | "fun"
    | "social"
    | "economy"
    | "utility"
    | "moderation"
    | "multipurpose"
    | "music";

export type BotQueryTagFilterParams = {
    icon: string;
    title: MessageKey;
    subtitle: (res: Response) => string;
    filter: (bot: delBot, req: Request) => boolean;
};
