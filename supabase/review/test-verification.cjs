const { randomUUID } = require('node:crypto');
const assert = require('node:assert/strict');

module.exports = async function testVerification({db,query,scalar,as,admin,other}) {
  const [landlord,renter,app,rejection] = Array.from({length:4},()=>randomUUID());
  await db.exec('create trigger signup after insert on auth.users for each row execute function public.handle_new_user()');
  const signup=(id,role,username)=>query('insert into auth.users(id,email,raw_user_meta_data) values($1,$2,$3)',
    [id,id+'@example.invalid',JSON.stringify({role,username,phone:'+639123456789',emergency_contact_name:'Contact'})]);
  await signup(landlord,'landlord','sample_owner');
  await signup(renter,'super_admin','invalid name');
  const profile=async id=>(await query('select role,username,phone,emergency_contact_name from profiles where id=$1',[id]))[0];
  assert.deepEqual(await profile(landlord),{role:'landlord',username:'sample_owner',phone:'+639123456789',emergency_contact_name:null});
  assert.deepEqual(await profile(renter),{role:'renter',username:null,phone:'+639123456789',emergency_contact_name:'Contact'});
  const review=(id,decision,reason=null)=>query('select admin_review_landlord_verification($1,$2,$3)',[id,decision,reason]);
  const resubmit=()=>query("select resubmit_landlord_verification($1,'Applicant','user@example.invalid','09123456789','Dapitan City','Street')",[app]);
  await db.exec('set role authenticated');
  await as(landlord);
  await query("insert into landlord_verification_applications(id,landlord_id,status) values($1,auth.uid(),'pending')",[app]);
  await assert.rejects(review(app,'approved'),/Administrator/);
  await assert.rejects(query("update landlord_verification_applications set reviewer_id=auth.uid(),status='approved',submitted_at=now()"),/permission denied/);
  await as(admin);
  await assert.rejects(review(app,'approved'),/documents/);
  await assert.rejects(review(app,'rejected','short'),/reason/);
  await review(app,'more_information_requested','Please upload new copies');
  await as(other); await assert.rejects(resubmit(),/not waiting/);
  await as(landlord); await assert.rejects(resubmit(),/documents/);
  await db.exec('reset role');
  for (const kind of ['id_front','id_back','selfie','proof_of_address']) {
    const file=`${landlord}/${app}/${kind}.jpg`;
    await query('insert into verification_documents(application_id,document_kind,storage_path) values($1,$2,$3)',[app,kind,file]);
    await query("insert into storage.objects values('verification-files',$1)",[file]);
  }
  await db.exec('set role authenticated');
  await resubmit();
  assert.equal(await scalar("select status='pending' and reviewer_id is null and reviewer_notes is null from landlord_verification_applications where id=$1",[app]),true);
  await as(admin); await review(app,'approved');
  assert.equal(await scalar("select status='approved' and reviewer_id=auth.uid() and reviewed_at is not null from landlord_verification_applications where id=$1",[app]),true);
  await assert.rejects(review(app,'approved'),/already decided/);
  await as(landlord); await assert.rejects(resubmit(),/not waiting/);
  assert.equal(await scalar('select is_verified_landlord()'),true);
  await db.exec('reset role');
  await query("insert into landlord_verification_applications(id,landlord_id,status) values($1,$2,'under_review')",[rejection,landlord]);
  await db.exec('set role authenticated');
  await as(admin); await review(rejection,'rejected','Document mismatch');
  assert.equal(await scalar('select status from landlord_verification_applications where id=$1',[rejection]),'rejected');
  await db.exec('reset role');
  assert.equal(await scalar('select count(*)::int from admin_audit_logs where actor_id=$1',[admin]),3);
  await as('');
  console.log('PASS: signup phone, role and contact isolation, admin decisions, documents, audit, resubmission and unauthorized writes');
};
