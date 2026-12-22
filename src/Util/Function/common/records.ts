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

// Changing and deleting stored records. Each change goes to the database, the
// audit log and the cache, always in that order.

import { caches, type RecordKind } from "../../Services/cache/caches.ts";
import { type AuditEntry, recordAudit } from "../staff/recordAudit.ts";
import { recordStaffAction, type StaffAction } from "../staff/staffActions.ts";

/**
 * The audit entry for a change, without who made it. Its target is the record
 * unless it names another.
 */
type ChangeEntry = Omit<AuditEntry, "executor">;

/** Who made a change: the logged-in user, or a system such as "AutoSync". */
type Actor = AuthedRequest | string;

const auditChange = (by: Actor, id: string, entry: ChangeEntry) =>
    recordAudit({
        target: id,
        ...entry,
        executor: typeof by === "string" ? by : by.user.id
    });

/** $set `fields` on the record `id`, without auditing it or caching it. */
const setFields = (
    kind: RecordKind,
    id: string,
    fields: Record<string, unknown>
) =>
    global.db
        .collection(caches[kind].name)
        .updateOne({ _id: id }, { $set: fields });

/** Save what a sync got from Discord. Unlike updateRecord, it's not audited. */
export async function saveSync(
    kind: RecordKind,
    id: string,
    fields: Record<string, unknown>
) {
    await setFields(kind, id, fields);
    await caches[kind].update(id);
}

/**
 * $set `fields` on the record `id`, add `entry` to the audit log, and refresh
 * the cached copy. `staffAction` also counts the change on the staff member's
 * record (see recordStaffAction).
 */
export async function updateRecord(
    by: AuthedRequest,
    kind: RecordKind,
    id: string,
    fields: Record<string, unknown>,
    entry: ChangeEntry,
    { staffAction }: { staffAction?: StaffAction } = {}
) {
    await setFields(kind, id, fields);
    if (staffAction && kind !== "user")
        await recordStaffAction(by.user.id, kind, staffAction);

    await auditChange(by, id, entry);
    await caches[kind].update(id);
}

/**
 * Delete the record `id` from the database and the cache, and add `entry` to
 * the audit log.
 */
export async function deleteRecord(
    by: Actor,
    kind: RecordKind,
    id: string,
    entry: ChangeEntry
) {
    const cache = caches[kind];

    await global.db.collection(cache.name).deleteOne({ _id: id });
    await auditChange(by, id, entry);
    await cache.delete(id);
}
