// Called by test-local.cjs in its disposable database. Exercise the actual TS
// services, including the Supabase client's filters and serialized write bodies.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const ts = require('typescript');
const { createClient } = require('@supabase/supabase-js');

module.exports = async function testListings(db, owner, other, renter) {
  const query = async (sql, params) => (await db.query(sql, params)).rows;
  await db.exec(`alter table properties add description text, add address text, add region text,
    add photo_paths jsonb, add cover_photo_path text, add amenities jsonb, add house_rules text,
    add contact_name text, add contact_phone text, add contact_email text, add updated_at timestamptz;
    alter table rooms add privacy text, add description text, add furnishings jsonb, add photo_paths jsonb;`);
  let actor = owner;
  // Only the local test database is reachable. Translate the subset of PostgREST
  // used by property and room CRUD to parameterized statements and nested reads.
  async function localFetch(url, options) {
    const { pathname, searchParams } = new URL(url);
    if (pathname.endsWith('/rpc/boardpoint_available_rooms')) return Response.json(await query('select * from boardpoint_available_rooms()'));
    const table = pathname.split('/').pop();
    assert.ok(['properties','rooms'].includes(table));
    const identifier = key => { assert.match(key,/^[a-z_]+$/); return key; };
    const params = [];
    const bind = v => `$${params.push(Array.isArray(v) ? JSON.stringify(v) : v)}`;
    const where = [];
    for (const [key,value] of searchParams) {
      if (['select','order'].includes(key)) continue;
      assert.ok(value.startsWith('eq.'));
      where.push(`${identifier(key)}=${bind(value.slice(3))}`);
    }
    const filter = where.length ? ` where ${where.join(' and ')}` : '';
    let sql = `select * from ${table}${filter}`;
    if (options.method !== 'GET') {
      const body = JSON.parse(options.body);
      const columns = Object.keys(body).map(identifier);
      if (options.method === 'PATCH') {
        assert.ok(where.some(clause => clause.startsWith('id=')));
        assert.ok(where.some(clause => clause.startsWith(table === 'properties' ? 'landlord_id=' : 'property_id=')));
        sql = `update ${table} set ${columns.map(c => `${c}=${bind(body[c])}`)}${filter} returning *`;
      } else {
        assert.equal(options.method, 'POST');
        sql = `insert into ${table} (${columns}) values (${columns.map(c=>bind(body[c]))}) returning *`;
      }
    }
    const rows = await query(sql, params);
    if (table === 'properties' && searchParams.get('select')?.includes('rooms(')) {
      for (const row of rows) row.rooms = await query('select * from rooms where property_id=$1',[row.id]);
    }
    return Response.json(new Headers(options.headers).get('accept')?.includes('object') ? rows[0] ?? null : rows);
  }
  const supabase = createClient('http://127.0.0.1:54321','local-test', {
    global: { fetch: localFetch }, auth: { persistSession: false, autoRefreshToken: false },
  });
  const modules = new Map(Object.entries({
    'expo-crypto': crypto, 'expo-router': {}, react: {}, 'services/checklist': {},
    'services/auth': { getAuthState: () => ({session:{user:{id:actor}}}) },
    'backend/config/supabase': { supabase },
    'services/geocode': { DEFAULT_MAP_POINT: { latitude: 8.654945, longitude: 123.424375 } },
    'services/propertyMedia': {
      listingPhotoPublicUrl: p => p,
      prepareListingPhotos: async (photos, ctx) => photos.map(p => p.startsWith('local:') ?
        [ctx.landlordId,ctx.propertyId,ctx.roomId,p.slice(6)].filter(Boolean).join('/') : p),
    },
  }));
  const root = path.resolve(__dirname,'../../src');
  function load(name) {
    if (modules.has(name)) return modules.get(name);
    if (name.endsWith('.json')) return require(path.join(root,name));
    const source = readFileSync(path.join(root,name+'.ts'),'utf8');
    const code = ts.transpileModule(source, {compilerOptions:{module:ts.ModuleKind.CommonJS,
      target:ts.ScriptTarget.ES2022,esModuleInterop:true}}).outputText;
    const exports = {};
    modules.set(name,exports);
    const resolve = key => load(key.startsWith('.') ? path.posix.join(path.posix.dirname(name),key) : key.replace(/^@\//,''));
    new Function('require','exports',code)(resolve,exports);
    return exports;
  }
  const service = load('services/landlordProperties');
  const listings = load('services/renterListings');
  const rules = load('services/listingRules');
  const numbers = load('utils/numeric');
  const phone = load('utils/phone');
  const { landlordNotificationLink } = load('routes');
  const { DAPITAN_CENTER } = load('services/dapitanGeography');
  const id = crypto.randomUUID();
  const input = { name:'Test Property', description:'Test lodging description', address:'Test Street',
    region:rules.REGION, city:rules.CITY, barangay:'Santa Cruz', ...DAPITAN_CENTER, mapLocationSet:true,
    photos:['local:front.jpg'], amenities:[], houseRules:'Quiet hours',contactName:'Test',contactPhone:'09123456789',contactEmail:'owner@example.invalid' };
  const room = {id:crypto.randomUUID(),label:'Garden Room',roomType:'Shared Room',maxCapacity:3,
    availability:'Available',rent:2500.25,photos:['local:room.jpg']};
  assert.equal(rules.BARANGAYS.length,50);
  for (const text of ['0','-1','2.5','1e3','1a','2147483648']) assert.ok(Number.isNaN(numbers.parseCount(text)));
  for (const text of ['-1','123.456','12.3.4','1e3','1a','10,000','10000000000']) assert.ok(Number.isNaN(numbers.parseMoney(text)));
  assert.equal(phone.normalizePhPhoneForStorage(input.contactPhone),'+639123456789');
  assert.equal(phone.formatPhPhoneForDisplay('+639123456789'),input.contactPhone);
  assert.equal(rules.isPublishReady({...input,rooms:[]}),false);
  assert.equal(rules.isPublishReady({...input,rooms:[room]}),true);
  for (const patch of [{latitude:8.59,longitude:123.34},{barangay:'Unknown'},{photos:[]},{contactPhone:'09123456789x'}]) {
    assert.equal(rules.isPublishReady({...input,...patch,rooms:[room]}),false,JSON.stringify(patch));
  }
  assert.equal((await service.createPropertyRecord(actor,input,'Draft',[],id)).rooms.length,0);
  await assert.rejects(service.setListingStatusRecord(actor,id,'Published'),/available room/);
  const saved = await service.createPropertyRecord(actor,input,'Draft',[room],id);
  assert.equal(saved.rooms.length,1);
  assert.equal(saved.rooms[0].maxCapacity,3);
  assert.ok(saved.address.includes(rules.PROVINCE));
  assert.equal(saved.photos[0],`${owner}/${id}/front.jpg`);
  assert.equal(saved.rooms[0].photos[0],`${owner}/${id}/${room.id}/room.jpg`);
  const published = await service.createPropertyRecord(actor,input,'Published',[room],id);
  assert.equal(published.rooms.length,1);
  assert.equal(published.listingStatus,'Published');
  assert.equal((await service.listLandlordProperties(actor)).length,1);
  await service.updatePropertyRecord(actor,id,{name:'Garden Residence'});
  await service.updateRoomRecord(actor,id,room.id,{rent:3000});
  await service.createRoomRecord(actor,id,{...room,id:crypto.randomUUID(),label:'Second'});
  assert.equal((await service.listLandlordProperties(actor))[0].rooms.length,2);
  await assert.rejects(service.updatePropertyRecord(other,id,{name:'Denied'}),/access/);
  await assert.rejects(service.updateRoomRecord(other,id,room.id,{rent:1}),/access/);
  await service.createPropertyRecord(other,input,'Published',[{...room,id:crypto.randomUUID()}]);
  actor=renter;
  await query("select set_config('request.jwt.claim.sub',$1,false)",[actor]);
  const catalog = await listings.fetchPublishedListings();
  assert.equal(catalog.length,3);
  assert.equal(new Set(catalog.map(x=>x.landlordId)).size,2);
  const selected=await listings.fetchRoomListing(room.id);
  assert.equal(selected.price,3000);
  assert.equal(selected.maxCapacity,3);
  for (const text of ['Garden Residence','Garden Room','SANTA','test street','resiDEN','Dapitan']) assert.ok(listings.matchesListing(selected,text));
  for (const moderation of ['flagged','correction_requested']) {
    await query('update properties set moderation_status=$1 where id=$2',[moderation,id]);
    assert.equal((await listings.fetchPublishedListings()).length,3);
  }
  await query("update properties set moderation_status='hidden' where id=$1",[id]);
  assert.equal((await listings.fetchPublishedListings()).length,1);
  assert.equal(await listings.fetchRoomListing(room.id),null);
  assert.equal(landlordNotificationLink({kind:'request',requestId:id}),`/landlord/requests?requestId=${id}`);
  console.log('Passed: numeric and location validation, zero/one/multiple rooms, draft retries, photo IDs, edits, ownership, publication, moderation, discovery, search and notification URL.');
};
