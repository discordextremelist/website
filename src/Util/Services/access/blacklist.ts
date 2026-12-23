import { findBot } from "../../Function/bots/findBot.ts";

export async function blacklistCheck(id: string): Promise<boolean> {
    const botExists = await findBot(id);
    console.log(botExists);
    if (!botExists) return false;
    return botExists.status.blacklist ?? false;
}

export async function blacklistUpdate(id: string, blacklisted: boolean) {
    const botExists = await findBot(id);
    if (!botExists) return;
    await global.db.collection<delBot>("bots").updateOne(
        { _id: botExists._id },
        {
            $set: {
                "status.modHidden": blacklisted,
                "status.blacklist": blacklisted
            }
        }
    );
}
