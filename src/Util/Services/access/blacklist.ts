import { findBot } from "../../Function/bots/findBot.ts";

export async function blacklistCheck(id: string): Promise<boolean> {
    const botExists = await findBot(id);
    console.log(botExists);
    if (!botExists) return false;
    return botExists.status.blacklist ?? false;
}

export async function blacklistUpdate(id: string, blacklisted: boolean) {
    const bot = await findBot(id);
    if (!bot) return;
    await global.db.collection<delBot>("bots").updateOne(
        { _id: bot._id },
        {
            $set: {
                "status.modHidden": blacklisted,
                "status.blacklist": blacklisted
            }
        }
    );
}
