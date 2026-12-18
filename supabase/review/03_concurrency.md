# Booking acceptance tests — isolated databases only

Local tests use the enum/constraint fixture in `fixture.cjs` and random IDs. They never accept a connection string. From the project root on Windows (native runner requires `%TEMP%\opencode`):

```powershell
npm exec --yes --ignore-scripts --package=@electric-sql/pglite@0.3.14 -- node supabase/review/test-local.cjs
npm exec --yes --ignore-scripts --package=@embedded-postgres/windows-x64@17.12.0-beta.19 --package=pg@8 -- node supabase/review/test-local.cjs --native
```

The first test is single-session. The second starts an isolated loopback PostgreSQL 17 cluster, checks `pg_blocking_pids` before releasing the winner and checks the loser's pending status. Synthetic JWT subjects exercise database roles; they do not exercise GoTrue/PostgREST or prove the hosted policy set matches.

## Locking and rollback

Decisions lock the owned request, then room, then property. Registration locks the room then property. Edits lock the owned tenancy then old/new room UUIDs in sorted order. The write on each room forces stale repeatable-read writers to abort. Room edits validate the final set of active/reserved rows under the same lock. No client tenancy DML is needed. AFTER ROW guards see the entire statement; sorting each pair does **not** globally sort arbitrary batches. Privileged batch jobs must prelock all affected tenancy IDs and then all source/destination rooms in UUID order. On `40P01` or `40001` roll back the **whole** transaction, refetch status and retry only an uncommitted operation. Never blindly retry after an unknown commit result.

Use a disposable staging copy with the approved drafts. Use independent authenticated sessions, not the service role. Bind test UUIDs, matching price and Manila dates. Two distinct renters submit for the same private room (capacity 3, published, clear, verified owner):

```sql
select public.boardpoint_submit_request(:'room', (now() at time zone 'Asia/Manila')::date+5, :rent, 2, 'test');
```

Confirm two pending requests, two owner notices, zero tenancies. Keep each owner connection open independently:

```sql
-- A
begin;
select public.boardpoint_decide_request(:'a','approve');
-- Wait until B blocks. Then commit A.
```
```sql
-- B
begin;
set local lock_timeout='30s';
select public.boardpoint_decide_request(:'b','approve');
-- Conflict after A commits. Roll back B.
```

Expect A approved, one reserved tenancy with party 2, zero bills, one decision notice for A; B pending with no decision notice. Repeat with A rolling back: B must succeed. Repeat under repeatable read and serializable. Also race approval against withdrawal, registration, a capacity reduction and a private conversion. No outcome may leave an invalid final state. Force a notification or first-bill insert failure in the fixture and verify no partial status, bill or tenancy persists.

## Authenticated application checks

1. Sign in as two renters, an unrelated owner, verified owner, unverified landlord and active super admin. Check publication, Dapitan search, hidden detail links and the availability RPC. Flagged/correction-requested listings follow existing non-hidden visibility. A landlord cannot self-clear moderation or edit reviewer fields. Test verification submission, document cleanup, resubmission, admin review and confirmed-account recovery.
2. Confirm the incomplete pending request remains unchanged and cannot be approved, even via RPC. Withdraw as that renter, then submit fresh terms. Open the owner notification by UUID; verify the correct property/room and terms. Decline a different request. Verify individual and bulk reads across refresh, unread badges, renter links and legacy inbox access. Test unrelated-user reads/marks and direct inserts, status rewrites and forged sender/content updates; expect denied or zero affected rows.
3. Use direct reservations to test inclusive adjacent dates (1–4, 5–9), last-day collisions, single-day and open-ended stays. For shared and bed spaces reserve one on each disjoint interval and another across both: peak two, not three. Test party sizes, duplicate renter overlap, maintenance, reassignment, shortening, extension, release, quantity changes and room edits at capacity. A partly filled shared room stays discoverable. Verify pending requests never reduce capacity.
4. Record move-in. Check exactly one `due` bill, correct tenancy/property/room, deposit default zero and period clipped to the lease. Repeating activation must fail. Move out and check history, monthly counts, and rebooking. Test payment submission receipt, confirmation, balances and reversals. Verify favorites and maintenance history with actual account RLS.
