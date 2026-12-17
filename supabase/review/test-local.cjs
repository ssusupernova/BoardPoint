// No connection strings or hosted credentials. Default PGlite; --native starts
// its own ephemeral Windows PostgreSQL cluster for multi-connection tests.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const sql = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const dependency = name => require(require.resolve(name, {
  paths: process.env.PATH.split(path.delimiter).map(bin => path.dirname(bin)),
}));

async function run(db, connect) {
  const query = async (text, parameters) => (await db.query(text, parameters)).rows;
  const scalar = async (text, parameters) => Object.values((await query(text, parameters))[0])[0];
  const as = id => scalar("select set_config('request.jwt.claim.sub',$1,false)", [id]);
  const [owner, other, a, b, c, property, priv, shared, legacy, admin] = Array.from({length:10},()=>randomUUID());
  await db.exec(require('./fixture.cjs'));
  // Use just the repository trigger body, not the migration or its data changes.
  const signup=sql('../migrations/20261210000001_profile_cover_and_signup_phone.sql')
    .match(/CREATE OR REPLACE FUNCTION public\.handle_new_user\(\)[\s\S]*?\$function\$;/i);
  assert.ok(signup);
  await db.exec(signup[0]);
  await db.exec("set timezone='Asia/Manila'");
  for (const id of [owner,other,a,b,c,admin]) {
    const landlord = [owner,other].includes(id);
    await query('insert into profiles(id,role,full_name) values($1,$2,$3)',[id,landlord?'landlord':id===admin?'super_admin':'renter',id]);
    if (landlord) await query("insert into landlord_verification_applications(landlord_id,status) values($1,'approved')",[id]);
    else await query('insert into auth.users values($1,$2,now())',[id,id+'@example.invalid']);
  }
  await query("insert into properties(id,landlord_id,name,listing_status) values($1,$2,'Test','published')",[property,owner]);
  for(const id of [priv,shared]) await query("insert into rooms values($1,$2,'Room',$3,3,'available',2500)",[id,property,id===priv?'private_room':'shared_room']);
  await query("insert into rental_requests(id,room_id,renter_id,status) values($1,$2,$3,'pending')",[legacy,priv,a]);
  await query("insert into renter_notifications(id,renter_id) values('old',$1)",[a]);
  await db.exec(sql('01_preflight.sql'));
  await db.exec(sql('02_booking.sql'));
  await db.exec(sql('04_security.sql'));
  await db.exec(sql('05_signup_phone.sql'));
  await db.exec(sql('06_default_privileges.sql'));
  await db.exec('create table public.future_object(id int)');
  assert.equal(await scalar("select has_table_privilege('anon','public.future_object','insert')"),false);
  assert.equal(await scalar("select has_table_privilege('authenticated','public.future_object','truncate')"),false);
  assert.equal(await scalar("select has_table_privilege('service_role','public.future_object','insert')"),true);
  await require('./test-verification.cjs')({db,query,scalar,as,admin,other});
  assert.equal(await scalar('select count(*)::int from notifications'),0);
  await db.exec('begin');
  // Exclude the booking fixture from the catalog test without removing records.
  await query("update properties set listing_status='draft',landlord_id=$1",[owner]);
  await require('./test-listings.cjs')(db,other,owner,a);
  await db.exec('rollback');
  const submit = async (who,room,n,start=0) => {
    await as(who);
    return scalar("select boardpoint_submit_request($1,current_date+$2::int,2500,$3,'test')",[room,start,n]);
  };
  const decide = async (who,id,action='approve') => {
    await as(who);
    return scalar('select boardpoint_decide_request($1,$2)',[id,action]);
  };
  const register = (who,room,start,end,active=false,count=1) => scalar('select boardpoint_register_tenant($1,$2,$3,2500,null,$4,current_date+$5::int,current_date+$6::int,null,$7)',[property,room,who+'@example.invalid',active,start,end,count]);
  const editHold = (id, count, end) => scalar("select boardpoint_update_tenancy($1,'reserved','reserved',$2,current_date,current_date+$3::int,2500,0,null,null,null,$4)",[id,shared,end,count]);
  const stale=await scalar("insert into rental_requests(room_id,renter_id,status,requested_move_in,proposed_monthly_rent,occupant_count) values($1,$2,'pending',current_date-1,2500,1) returning id",[shared,a]);
  await db.exec('set role anon');
  await assert.rejects(query('select * from boardpoint_available_rooms()'),/permission denied/);
  await db.exec('set role authenticated');
  await assert.rejects(decide(owner,legacy),/resubmit/);
  await assert.rejects(decide(owner,stale),/resubmit/);
  assert.equal(await scalar("select status from rental_requests where id=$1 and requested_move_in=current_date-1",[stale]),'pending');
  await assert.rejects(register(a,shared,-1,null),/dates/);
  for(const count of [0,null,-1,4]) await assert.rejects(register(a,shared,0,null,false,count),/party size/);
  await assert.rejects(register(a,shared,0,null,false,1.5),/integer/);
  const group=await register(a,shared,0,2,false,2);
  assert.equal(await scalar('select occupant_count from tenancies where id=$1',[group]),2);
  await register(b,shared,2,4);
  await assert.rejects(editHold(group,3,2),/capacity/); // final day overlaps
  await assert.rejects(editHold(group,0,1),/party size/);
  await editHold(group,3,1); // next reservation starts the following day
  await assert.rejects(editHold(group,3,null),/capacity/);
  assert.equal(await scalar('select occupant_count from tenancies where id=$1 and lease_end=current_date+1',[group]),3);
  await editHold(group,2,null);
  await query("update rooms set availability='maintenance' where id=$1",[shared]);
  await assert.rejects(register(c,shared,0,0),/room required/);
  await assert.rejects(editHold(group,3,0),/maintenance/);
  await query("update rooms set availability='available' where id=$1",[shared]);
  await db.exec('reset role');
  await query('update tenancies set lease_start=current_date-3,lease_end=current_date-1 where id=$1',[group]);
  await db.exec('set role authenticated');
  await assert.rejects(editHold(group,2,null),/extension/);
  await db.exec("reset role; update tenancies set status='terminated'; set role authenticated");
  console.log('PASS: stale approval, mandatory group sizes, increases, inclusive last day, open end, maintenance and expired extensions');
  await as(a);
  await scalar('select boardpoint_withdraw_request($1)',[stale]);
  assert.equal(await scalar('select boardpoint_withdraw_request($1)',[legacy]),legacy);
  await query("select boardpoint_read_notices(p_legacy_ids=>array['old'])");
  assert.equal(await scalar('select is_read from renter_notifications'),true);
  for (const statement of ["update rental_requests set status='approved'","insert into rental_requests default values",
    'insert into tenancies default values',"update tenancies set status='active'",'insert into notifications default values',
    'update notifications set is_read=true','insert into renter_notifications default values',"update profiles set role='super_admin'",
    'insert into profiles default values','truncate table rooms',"insert into landlord_verification_applications(landlord_id,status) values(auth.uid(),'approved')"]) {
    await assert.rejects(query(statement),/permission denied|row-level security/);
  }
  await as(owner);
  await assert.rejects(query("update properties set moderation_status='hidden'"),/moderation/);
  await assert.rejects(query("insert into landlord_verification_applications(landlord_id,status,submitted_at) values(auth.uid(),'pending',now())"),/permission denied/);
  assert.equal(await scalar("select has_column_privilege('authenticated','public.profiles','phone','update')"),true);
  assert.equal(await scalar("select has_table_privilege('service_role','public.tenancies','insert')"),true);
  await as(admin); await query("update properties set moderation_status='hidden'");
  await as(a); assert.equal(await scalar('select count(*)::int from rooms'),0);
  assert.equal(await scalar('select count(*)::int from properties'),0);
  await assert.rejects(submit(a,priv,1),/unavailable/);
  await as(owner); assert.equal(await scalar('select count(*)::int from rooms'),2);
  await as(admin); await query("update properties set moderation_status='clear'");
  await assert.rejects(submit(a,priv,4),/capacity/);
  const first=await submit(a,priv,2);
  await assert.rejects(submit(a,priv,2),/unique/);
  const second=await submit(b,priv,1);
  await as(other);
  assert.equal((await query('select * from boardpoint_request_names()')).length,0);
  assert.equal((await query('select * from notifications')).length,0);
  await assert.rejects(decide(other,first),/unavailable/);
  await assert.rejects(decide(a,first),/Verified/);
  await as(owner);
  assert.equal(await scalar("select count(*)::int from tenancies where status in ('active','reserved')"),0);
  const notice = await scalar('select id from notifications where related_id=$1',[first]);
  await as(a); await query('select boardpoint_read_notices(array[$1::uuid])',[notice]);
  await as(owner); assert.equal(await scalar('select is_read from notifications where id=$1',[notice]),false);
  await query('select boardpoint_read_notices(array[$1::uuid])',[notice]);
  assert.equal(await scalar('select is_read and read_at is not null from notifications where id=$1',[notice]),true);
  let accepted;
  if (connect) {
    const peer=await connect();
    try {
      await peer.query('set role authenticated');
      await peer.query("select set_config('request.jwt.claim.sub',$1,false)",[owner]);
      await db.exec('begin');
      accepted=await decide(owner,first);
      const blocked=assert.rejects(peer.query("select boardpoint_decide_request($1,'approve')",[second]),/capacity/);
      await assertEventuallyBlocked(db,peer.processID);
      await db.exec('commit');
      await blocked;
      console.log('PASS: independent PostgreSQL sessions, observed room lock wait and loser rollback');
    } finally { await peer.end(); }
  } else accepted=await decide(owner,first);
  assert.equal(accepted.request_id,first);
  assert.equal(await scalar('select status from tenancies where id=$1',[accepted.tenancy_id]),'reserved');
  assert.equal(await scalar('select count(*)::int from rent_bills'),0);
  await assert.rejects(decide(owner,first),/decided/);
  await assert.rejects(decide(owner,second),/capacity/);
  assert.equal(await scalar('select status from rental_requests where id=$1',[second]),'pending');
  assert.equal((await decide(owner,second,'decline')).status,'declined');
  await as(a); assert.equal(await scalar('select related_id from notifications'),first);
  await as(b); assert.equal(await scalar('select related_id from notifications'),second);
  await as(owner);
  const activate = () => scalar("select boardpoint_update_tenancy($1,'reserved','active',$2,current_date,current_date,2500,0,null,current_date,null,2)",[accepted.tenancy_id,priv]);
  await activate(); await assert.rejects(activate(),/changed/);
  assert.equal(await scalar("select room_id from rent_bills where status='due' and bill_type='rent' and billing_period_end=current_date"),priv);
  await assert.rejects(query("update rent_bills set bill_type='expense'"),/check constraint/);
  await db.exec("begin; update rent_bills set bill_type='utility'; update rent_bills set bill_type='other'; rollback");
  await as(a);
  await query("insert into payments(tenancy_id,status) values($1,'pending'),($1,'pending')",[accepted.tenancy_id]);
  assert.equal(await scalar("select count(*)::int from notifications where category='bills'"),1);
  await as(owner);
  await assert.rejects(register(c,null,0,0),/room required/);
  await assert.rejects(register(c,priv,0,1),/capacity/);
  await register(c,priv,1,2);
  await assert.rejects(query('update rooms set max_capacity=1 where id=$1',[priv]),/capacity/);
  await register(a,shared,0,4,true); await register(b,shared,5,9); await register(c,shared,0,9);
  await assert.rejects(register(a,shared,4,4),/already booked/);
  assert.equal(await scalar('select count(*)::int from rent_bills'),2);
  await db.exec('reset role');
  await query("update rooms set availability='reserved' where id=$1",[shared]);
  await as(a); assert.equal(await scalar('select room_id from boardpoint_available_rooms()'),shared);
  await as(owner);
  await assert.rejects(query("update rooms set room_type='private_room' where id=$1",[shared]),/capacity/);
  await assert.rejects(query('update tenancies set lease_end=null where id=$1',[accepted.tenancy_id]),/capacity/);
  await assert.rejects(query('update tenancies set room_id=$1 where id=$2',[shared,accepted.tenancy_id]),/capacity/);
  await assert.rejects(query('update tenancies set occupant_count=2 where room_id=$1',[shared]),/capacity/);
  assert.equal(await scalar("select max(occupant_count) from tenancies where room_id=$1 and status in ('active','reserved')",[shared]),1);
  await db.exec('set role authenticated');
  await query("select boardpoint_update_tenancy($1,'active','ended',$2,current_date,current_date,2500,0,null,current_date,current_date,2)",[accepted.tenancy_id,priv]);
  const held=await scalar("select id from tenancies where room_id=$1 and status='reserved'",[priv]);
  await query("select boardpoint_update_tenancy($1,'reserved','terminated',$2,current_date+1,current_date+2,2500,0,null,null,null,1)",[held,priv]);
  assert.equal(await scalar("select count(*)::int from tenancies where room_id=$1 and status in ('ended','terminated')",[priv]),2);
  await db.exec('reset role');
  const rollback=await submit(a,priv,1);
  await db.exec("alter table notifications add constraint simulate_failure check(title<>'Rental request approved') not valid");
  await assert.rejects(decide(owner,rollback),/simulate_failure/);
  assert.equal(await scalar('select count(*)::int from tenancies where rental_request_id=$1',[rollback]),0);
  assert.equal(await scalar('select status from rental_requests where id=$1',[rollback]),'pending');
  await db.exec('alter table rent_bills add constraint simulate_bill_failure check(false) not valid');
  await assert.rejects(register(a,priv,0,0,true),/simulate_bill_failure/);
  assert.equal(await scalar("select count(*)::int from tenancies where room_id=$1 and status='active'",[priv]),0);
  console.log('PASS: SQL drafts, legacy withdrawal, grants/RLS, moderation, notices, reservations, inclusive periods, peak capacity, bulk writes, move-in and rollback');
}

async function assertEventuallyBlocked(db,pid) {
  for(let i=0;i<100;i++) {
    const {rows}=await db.query('select pg_backend_pid()=any(pg_blocking_pids($1)) waiting',[pid]);
    if(rows[0].waiting)return;
    await new Promise(resolve=>setTimeout(resolve,20));
  }
  throw Error('No lock wait observed');
}

async function main() {
  if(process.argv.includes('--native')) return require('./test-native.cjs')(dependency,run);
  const {PGlite}=dependency('@electric-sql/pglite');
  const db=new PGlite();
  try { await run(db); } finally { await db.close(); }
}
main().catch(error=>{console.error(error.message,error.where??'',error.position??'',error.stack);process.exitCode=1;});
