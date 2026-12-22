import { byIdOrVanity } from "../../Function/bots/findBot.ts";

export async function blacklistUpdate(id: string, blacklisted: boolean) {
    await global.db.collection<delBot>("bots").updateOne(byIdOrVanity(id), {
        $set: {
            "status.modHidden": blacklisted,
            "status.blacklist": blacklisted
        }
    });
}
