import { byIdOrVanity, findBot } from "../../Function/bots/findBot.ts";

export async function blacklistCheck(id: string): Promise<boolean> {
    const botExists = await findBot(id);
    console.log(botExists);
    if (!botExists) return false;
    return botExists.status.blacklist ?? false;
}

export async function blacklistUpdate(id: string, blacklisted: boolean) {
    if (!(await findBot(id))) return;
    await global.db.collection<delBot>("bots").updateOne(byIdOrVanity(id), {
        $set: {
            "status.modHidden": blacklisted,
            "status.blacklist": blacklisted
        }
    });
}
