// Only start a brand new, password-protected loopback cluster in a temporary
// directory. Never accept an existing DB, Supabase URL or external connection.
const fs=require('node:fs');
const path=require('node:path');
const {execFileSync}=require('node:child_process');
const {randomUUID,randomInt}=require('node:crypto');
module.exports=async function(dependency,run) {
  const {initdb,pg_ctl:ctl}=dependency('@embedded-postgres/windows-x64');
  const {Client}=dependency('pg');
  const dir=fs.mkdtempSync(path.join(process.env.TEMP,'opencode','bp-pg-'));
  const data=path.join(dir,'data'),pw=path.join(dir,'pw'),password=randomUUID(),port=randomInt(49152,64000);
  fs.writeFileSync(pw,password+'\n',{flag:'wx',mode:0o600});
  try { execFileSync(initdb,['-D',data,'-U','postgres','-A','scram-sha-256','--pwfile='+pw,'--locale=C','-E','UTF8']); }
  finally { fs.unlinkSync(pw); }
  // Do not let the Windows background server inherit Node's synchronous pipes.
  execFileSync(ctl,['-D',data,'-l',path.join(dir,'pg.log'),'-o',`-h 127.0.0.1 -p ${port}`,'-w','start'],{stdio:'ignore'});
  const connect=async()=>{
    const client=new Client({host:'127.0.0.1',user:'postgres',database:'postgres',port,password,ssl:false,statement_timeout:10000});
    await client.connect(); client.exec=text=>client.query(text); return client;
  };
  try {
    const db=await connect();
    try { await run(db,connect); } finally { await db.end(); }
  } finally {
    execFileSync(ctl,['-D',data,'-m','fast','-w','stop']);
    fs.rmSync(dir,{recursive:true,force:true});
  }
};
