# Owner test plan — isolated staging database only

Run only after schema review and approval. Use two independent authenticated
connections with autocommit off (not two tabs sharing a transaction). Bind the
psql variables below to **test** accounts and rows. Keep the property approved,
published, the room manually available, and use dates relative to the same day.
Inspect results with an authorized test administrator. Do not use production IDs.

1. In two renter sessions submit to the same private room, each with the same
   `:rent`, one occupant and overlapping dates. Capture the returned UUIDs as
   `:a` and `:b`. Check two landlord inbox rows and no new tenancy.

```sql
select public.boardpoint_submit_request(:'room', current_date+5, :rent, 1, 'period test', current_date+15);
```

2. In owner connection A run the first block, leave it open. Start B's block.
   B must wait. Commit A. B must fail with a conflict (or serialization failure;
   retry B in a fresh transaction to confirm the conflict), then roll back B.

```sql
-- A
begin;
select public.boardpoint_decide_request(:'a','approve');
-- wait for B to block, then: commit;
```

```sql
-- B
begin;
set local lock_timeout = '30s';
select public.boardpoint_decide_request(:'b','approve');
-- after conflict: rollback;
```

```sql
select q.id,q.status,t.id,t.occupant_count from public.rental_requests q
left join public.tenancies t on t.rental_request_id=q.id where q.id in (:'a',:'b');
select id,renter_id,is_read from public.renter_notifications where id like 'request-'||:'a'||'-%'
or id like 'request-'||:'b'||'-%';
```

Expected: A approved with one tenancy, B pending without a tenancy. Only A's
renter has a decision notice. Repeating A fails with no new rows. Repeat with
fresh requests and **roll back** A instead: B should succeed. An unrelated room
must remain bookable while A holds the lock.

3. Repeat on shared capacity 3, parties 2+1 (both succeed), then 2+2 (only
   one succeeds). Repeat on a private room with capacity 3: one party of 2 is
   valid, a second overlapping party of 1 is not. Test `[5,10)` and `[10,15)`
   in one room, plus `[5,15)` in a shared room of capacity 2: peak 2, not 3.
4. Race A against each B operation below. With one slot left, B must wait and
   reject overflow after A commits. Repeat in reverse. Ending, releasing or
   moving a lease must release only that lease's quantity; rollbacks release none.

```sql
begin;
-- choose ONE per run; bind a lease owned by the same verified landlord
update public.rooms set max_capacity=1 where id=:'room';
update public.rooms set room_type='private_room' where id=:'room';
update public.tenancies set room_id=:'room' where id=:'other_tenancy';
update public.tenancies set lease_end=null where id=:'earlier_tenancy';
update public.tenancies set occupant_count=3 where id=:'earlier_tenancy';
update public.tenancies set status='ended' where id=:'earlier_tenancy';
select public.boardpoint_register_tenant(:'property',:'room',:'email',:rent,'test',true,current_date+5,null,null);
rollback;
```

5. As another landlord, renter and anonymous client, verify denial of decisions,
   name disclosure, direct request status changes, forged notifications and
   cross-property tenancy changes. Race withdrawal and decline against acceptance:
   exactly one terminal result. Simulate an inbox constraint failure and verify
   request, decision, tenancy and notification roll back together. Verify RLS and
   grants again, including column grants and previously deployed definer RPCs.
