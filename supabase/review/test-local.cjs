// In-memory PostgreSQL contract test only. No network, project URL or credentials.
// npm exec --yes --ignore-scripts --package=@electric-sql/pglite@0.3.14 -- node supabase/review/test-local.cjs
const { readFileSync } = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { PGlite } = require(require.resolve('@electric-sql/pglite', {
  paths: process.env.PATH.split(path.delimiter).map(bin => path.dirname(bin)),
}));
const sql = name => readFileSync(path.join(__dirname, name), 'utf8');

async function test() {
  const db = new PGlite();
  const query = async (text, parameters) => (await db.query(text, parameters)).rows;
  const scalar = async (text, parameters) => Object.values((await query(text, parameters))[0])[0];
  const as = id => scalar("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  const [owner, other, a, b, c, property, privateRoom, shared] = Array.from({ length: 8 }, () => randomUUID());
  try {
    // Synthetic schema for the documented hosted contract. This does not establish
    // which metadata, policies or grants are installed on a Supabase project.
    await db.exec(`create role authenticated; create role anon; create schema auth;
      create function auth.uid() returns uuid language sql as $$select current_setting('request.jwt.claim.sub',true)::uuid$$;
      create table auth.users(id uuid primary key,email text,email_confirmed_at timestamptz);
      create table profiles(id uuid primary key,role text,account_status text default 'active',full_name text);
      create table landlord_verification_applications(landlord_id uuid,status text,submitted_at timestamptz default now());
      create function public.is_admin() returns boolean language sql as $$select false$$;
      create function public.is_verified_landlord() returns boolean language sql as $$select exists(select from public.landlord_verification_applications where landlord_id=auth.uid() and status='approved')$$;
      create table properties(id uuid primary key,landlord_id uuid,name text,listing_status text,moderation_status text,created_at timestamptz default now());
      create function public.owns_property(uuid) returns boolean language sql as $$select exists(select from public.properties where id=$1 and landlord_id=auth.uid())$$;
      create table rooms(id uuid primary key,property_id uuid,label text,room_type text,max_capacity int,availability text,monthly_rent numeric,updated_at timestamptz);
      create table rental_requests(id uuid primary key default gen_random_uuid(),room_id uuid,renter_id uuid,message text,status text,submitted_at timestamptz,decided_at timestamptz);
      create table tenancies(id uuid primary key default gen_random_uuid(),landlord_id uuid,property_id uuid,room_id uuid,renter_id uuid,monthly_rent numeric,status text,lease_start date,lease_end date,security_deposit numeric,notes text,rental_request_id uuid);
      create table rent_bills(tenancy_id uuid,property_id uuid,amount numeric,due_date date,billing_period_start date,billing_period_end date,status text);
      create table renter_notifications(id text,renter_id uuid,category text,day text,timestamp_label text,title text,description text,status_label text,is_read boolean,created_at timestamptz,primary key(renter_id,id));
      alter table renter_notifications enable row level security;
      create policy self on renter_notifications for all to authenticated using(renter_id=auth.uid()) with check(renter_id=auth.uid());
      grant usage on schema auth to authenticated;
      grant select,insert,update,delete on renter_notifications,rental_requests to authenticated;`);
    await db.exec(sql('01_preflight.sql'));
    await db.exec(sql('02_booking.sql'));
    for (const id of [owner, other, a, b, c]) {
      const landlord = [owner,other].includes(id);
      await query('insert into profiles(id,role,full_name) values($1,$2,$3)',[id,landlord?'landlord':'renter',id]);
      if (landlord) await query("insert into landlord_verification_applications values($1,'approved')",[id]);
    }
    await query("insert into auth.users values ($1,'local@example.invalid',now())",[c]);
    await db.exec('begin');
    await require('./test-listings.cjs')(db,owner,other,a);
    await db.exec('rollback');
    await query("insert into properties values ($1,$2,'Test','published','approved')", [property,owner]);
    for (const id of [privateRoom,shared]) await query("insert into rooms values ($1,$2,'Room',$3,3,'available',2500)",[id,property,id===shared?'shared_room':'private_room']);
    const submit = async (who,room,n,start=5,end=15) => {
      await as(who);
      return scalar("select boardpoint_submit_request($1,current_date+$2::int,2500,$3,'test',current_date+$4::int)",[room,start,n,end]);
    };
    const decide = async (who,id,action='approve') => {
      await as(who);
      return scalar('select boardpoint_decide_request($1,$2)',[id,action]);
    };
    await db.exec('set role authenticated');
    const first = await submit(a, privateRoom, 2);
    await assert.rejects(submit(a, privateRoom, 2), /unique/);
    const second = await submit(b, privateRoom, 1);
    await as(other);
    assert.equal((await query('select * from boardpoint_request_names()')).length,0);
    assert.equal((await query('select * from renter_notifications')).length,0);
    await assert.rejects(decide(other,first), /unavailable/);
    await assert.rejects(decide(a,first), /Verified/);
    await assert.rejects(query("update rental_requests set status='approved'"),/permission denied/);
    await as(owner);
    assert.equal((await query('select * from boardpoint_request_names()')).length,2);
    const notice = `request-${first}-submitted`;
    assert.equal(await scalar('select is_read from renter_notifications where id=$1',[notice]),false);
    await query('update renter_notifications set is_read=true where id=$1',[notice]);
    assert.equal(await scalar('select is_read from renter_notifications where id=$1',[notice]),true);
    const accepted = await decide(owner,first);
    assert.equal(accepted.request_id,first);
    await assert.rejects(decide(owner,first),/decided/);
    await assert.rejects(decide(owner,second),/no longer available/);
    assert.equal((await decide(owner,second,'decline')).status,'rejected');
    await as(a);
    assert.equal(await scalar('select id from renter_notifications'),`request-${first}-approved`);
    await as(b);
    assert.equal(await scalar('select id from renter_notifications'),`request-${second}-rejected`);
    const third = await submit(b,privateRoom,1,15,20);
    await decide(owner,third);
    await db.exec('reset role');
    await assert.rejects(query('update rooms set max_capacity=1 where id=$1',[privateRoom]),/capacity/);
    await assert.rejects(query('update tenancies set lease_end=null where id=$1',[accepted.tenancy_id]),/capacity/);
    const s1=await submit(a,shared,2,5,10), s2=await submit(b,shared,2,10,15), s3=await submit(c,shared,1);
    await decide(owner,s1); await decide(owner,s2); await decide(owner,s3);
    await assert.rejects(submit(a,shared,1),/capacity/);
    await as(owner);
    await assert.rejects(query("update rooms set room_type='private_room' where id=$1",[shared]),/capacity/);
    await assert.rejects(query('update tenancies set room_id=$1 where id=$2',[shared,accepted.tenancy_id]),/capacity/);
    const direct = () => scalar("select boardpoint_register_tenant($1,$2,'local@example.invalid',2500,null,true,current_date+5,null,null)",[property,privateRoom]);
    await assert.rejects(direct(),/capacity/);
    await query("update tenancies set status='ended' where room_id=$1",[privateRoom]);
    await direct();
    assert.equal(await scalar('select count(*)::int from rent_bills'),1);
    await db.exec("alter table renter_notifications add constraint simulate_failure check (id not like '%-submitted') not valid");
    await assert.rejects(submit(b,shared,1,25,30),/simulate_failure/);
    assert.equal(await scalar("select count(*)::int from rental_requests where status='pending'"),0);
    console.log('Passed: preflight, submission, inbox/read, cross-role denials, approval, decline, private overlap, adjacency, shared peak, capacity edits, reassignment, direct registration and rollback.');
  } finally { await db.close(); }
}
test().catch(error => { console.error(error.message, error.where ?? '', error.stack); process.exitCode=1; });
