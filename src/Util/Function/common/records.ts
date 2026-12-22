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

// Changing and deleting stored records: in the database, the cache and, for
// changes people make, the audit log.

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

/**
 * $set `fields` on the record `id`, and refresh the cached copy unless
 * `refreshCache` is off. Not audited: syncs that run by themselves use this.
 */
export async function saveRecord(
    kind: RecordKind,
    id: string,
    fields: Record<string, unknown>,
    { refreshCache = true } = {}
) {
    const cache = caches[kind];

    await global.db
        .collection(cache.name)
        .updateOne({ _id: id }, { $set: fields });
    if (refreshCache) await cache.update(id);
}

/** Delete the record `id` and its cached copy. Not audited. */
export async function dropRecord(kind: RecordKind, id: string) {
    const cache = caches[kind];

    await global.db.collection(cache.name).deleteOne({ _id: id });
    await cache.delete(id);
}

/**
 * saveRecord, plus `entry` in the audit log before the cache is refreshed.
 * `staffAction` also counts the change on the staff member's record (see
 * recordStaffAction). `beforeAudit` runs once the change is saved; if it fails,
 * the change is neither audited nor put in the cache.
 */
export async function updateRecord(
    by: AuthedRequest,
    kind: RecordKind,
    id: string,
    fields: Record<string, unknown>,
    entry: ChangeEntry,
    {
        staffAction,
        beforeAudit,
        refreshCache = true
    }: {
        staffAction?: StaffAction;
        beforeAudit?: () => Promise<unknown>;
        refreshCache?: boolean;
    } = {}
) {
    await saveRecord(kind, id, fields, { refreshCache: false });

    if (staffAction && kind !== "user")
        await recordStaffAction(by.user.id, kind, staffAction);

    await beforeAudit?.();
    await auditChange(by, id, entry);
    if (refreshCache) await caches[kind].update(id);
}

/** Delete the record `id` and its cached copy, with `entry` in the audit log. */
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
