// End-to-end API test. Needs an EMPTY database with the schema loaded (npm run db:setup).
import { setTimeout as sleep } from 'node:timers/promises';
import app from '../src/app.js';
import { pool } from '../src/config/db.js';
import { config } from '../src/config/env.js';
import { toStoragePath } from '../src/services/storage.service.js';

// The test writes and deletes data, so it must never reach a hosted database.
const host = config.databaseUrl ? new URL(config.databaseUrl).hostname : (process.env.DB_HOST || 'localhost');
if (!['localhost', '127.0.0.1'].includes(host)) {
  console.error(`Refusing to run tests against non-local database host "${host}"`);
  process.exit(1);
}

const srv = app.listen(5055); const B = 'http://localhost:5055/api';
let pass = 0, fail = 0;
const call = async (method, path, body, token) => {
  const r = await fetch(B + path, { method, headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) }, body: body && JSON.stringify(body) });
  const t = await r.text(); let d; try { d = JSON.parse(t); } catch { d = t; } return { s: r.status, d };
};
const t = (name, ok, extra) => { ok ? pass++ : fail++; if (!ok) console.log('FAIL', name, JSON.stringify(extra)?.slice(0, 300)); };
const user = async (u, role, extra = {}) => {
  const reg = await call('POST', '/auth/register', { username: u, password: 'secret1', name: u, email: u + '@x.com', phone: '', role, ...extra });
  t('register ' + u, reg.s === 201, reg);
  const l = await call('POST', '/auth/login', { username: u, password: 'secret1' }); t('login ' + u, l.s === 200, l);
  return { token: l.d.token, id: l.d.user.user_id };
};
const o = await user('own', 'owner'), o2 = await user('own2', 'owner'), s = await user('stu', 'student'), s2 = await user('stu2', 'student'), a = await user('adm', 'admin', { adminSecretKey: config.adminSecretKey });
let r;
r = await call('POST', '/auth/login', {}); t('login empty 400', r.s === 400, r);
r = await call('GET', '/listings/mine', null, 'junk'); t('bad token 401', r.s === 401, r);
r = await call('GET', '/listings/not-a-uuid'); t('bad uuid 400', r.s === 400, r);
r = await call('GET', '/nope'); t('unknown route 404', r.s === 404, r);
// Future dates, in Bangladesh time (+06:00)
const day = (n) => new Date(Date.now() + n * 86400000).toISOString().slice(0, 10);
const D1 = day(30), D2 = day(60);
const flat = { listing_type: 'apartment', title: 'Flat', description: 'd', latitude: 23.99, longitude: 90.42, area_name: 'x'.repeat(250), price_total: 18000, max_occupancy: 3, apartment_type: '2BHK', available_from: day(0) };
r = await call('POST', '/listings', flat, o.token); t('owner creates flat', r.s === 201 && Number(r.d.price_per_person) === 6000, r); const L = r.d.listing_id, A = r.d.apartment_id;
r = await call('POST', '/listings', { ...flat, listing_type: 'room_share', room_name: 'Room A' }, s.token); t('student creates share', r.s === 201, r); const RL = r.d.listing_id;
const count = async () => (await call('GET', '/apartments/owner/me', null, o.token)).d.length;
const before = await count();
r = await call('POST', '/listings', { ...flat, amenities: ['00000000-0000-0000-0000-000000000000'] }, o.token); t('bad amenity rejected', r.s === 409, r);
t('rollback leaves no orphan', await count() === before);
r = await call('POST', '/listings', { listing_type: 'apartment', apartment_id: A }, o2.token); t('cannot list others apartment', r.s === 403, r);
r = await call('PUT', '/listings/' + L, { price_per_person: 1 }, o2.token); t('cannot edit others listing', r.s === 403, r);
r = await call('PUT', '/listings/' + L, { price_per_person: 6500 }, o.token); t('owner edits', r.s === 200, r);
r = await call('GET', '/listings/' + L); t('details has total+photos', r.s === 200 && Number(r.d.price_total) === 18000 && Array.isArray(r.d.photos), r);
r = await call('GET', '/listings'); t('list', r.s === 200 && r.d.length === 2, r);
r = await call('GET', '/listings?min_price=abc'); t('bad filter 400', r.s === 400, r);
r = await call('GET', '/users/' + o.id, null, s.token); t('public profile hides PII', r.s === 200 && !('email' in r.d) && !('password' in r.d), r);
r = await call('GET', '/users/profile', null, s.token); t('own profile', r.d.email === 'stu@x.com' && !('password' in r.d), r);
r = await call('POST', '/users/verify', {}, s.token); t('empty verification rejected', r.s === 400, r);
r = await call('POST', '/users/verify', { studentId: '1', university: 'IUT' }, s.token); t('verification needs proof', r.s === 400, r);
// File storage is not available here, so record the proof directly
await pool.query('update "user" set student_proof = $1 where user_id = $2', ['proof.png', s.id]);
r = await call('POST', '/users/verify', { studentId: '1', university: 'IUT' }, s.token); t('verify w/o password hash', r.s === 200 && !('password' in r.d.user), r);
// Identity proofs: a stored link or path must never be returned as it is
const legacy = `https://x.supabase.co/storage/v1/object/public/${config.verificationBucket}/student/id.png`;
t('old public URL maps to its path', toStoragePath(config.verificationBucket, legacy) === 'student/id.png', legacy);
await pool.query('update "user" set student_proof = $1 where user_id = $2', [legacy, s.id]);
for (const [path, token] of [['/users/profile', s.token], ['/users/' + s.id, a.token]]) {
  r = await call('GET', path, null, token);
  t('proof not exposed on ' + path, r.s === 200 && 'student_proof' in r.d && r.d.student_proof !== legacy, r);
}
r = await call('PUT', '/users/change-password', { currentPassword: 'bad', newPassword: 'secret2' }, s.token); t('wrong current pw', r.s === 400, r);
const visit = { listing_id: L, visit_time: `${D1}T10:00+06:00` };
r = await call('POST', '/bookings', visit, s.token); t('book', r.s === 201 && r.d.start_date, r); const BK = r.d.booking_id;
r = await call('POST', '/bookings', { listing_id: L, visit_time: `${D1}T11:00+06:00` }, s2.token); t('overlap rejected', r.s === 400, r);
r = await call('POST', '/bookings', { listing_id: RL, visit_time: `${D2}T11:00+06:00` }, s.token); t('no self booking', r.s === 400, r);
r = await call('PATCH', `/bookings/${BK}/status`, { status: 'approved' }, o2.token); t('stranger cannot approve', r.s === 403, r);
r = await call('PATCH', `/bookings/${BK}/status`, { status: 'approved' }, o.token); t('approve', r.s === 200, r);
r = await call('PATCH', `/bookings/${BK}/status`, { status: 'rejected' }, o.token); t('no re-decide', r.s === 400, r);
r = await call('GET', `/bookings/listing/${L}/visits?date=${D1}`, null, s2.token); t('visit names hidden', r.s === 200 && r.d.length === 1 && !r.d[0].student_name, r);
r = await call('GET', '/bookings/student', null, s.token); t('my bookings', r.d.length === 1, r);
r = await call('GET', '/bookings/owner', null, o.token); t('owner bookings', r.d.length === 1, r);
r = await call('GET', '/notifications/my', null, s.token); t('notifications', r.d.length === 2, r);
r = await call('GET', '/notifications/my', null, o.token); t('owner may read notifications', r.s === 200, r);
r = await call('POST', '/bookings', { listing_id: L, visit_time: `${day(-2)}T10:00+06:00` }, s2.token); t('past visit rejected', r.s === 400, r);
r = await call('PATCH', `/bookings/${BK}/status`, { status: 'cancelled' }, s.token); t('cancel approved visit', r.s === 200, r);
r = await call('POST', '/bookings', { listing_id: L, visit_time: `${D1}T10:00+06:00` }, s2.token); t('cancelled slot is free', r.s === 201, r);
r = await call('POST', '/bookings', { listing_id: L, visit_time: `${D2}T10:00+06:00` }, s2.token); t('one pending request per listing', r.s === 400, r);
// Two students asking for one slot at the same moment: exactly one wins
const s3 = await user('stu3', 'student');
const race = await Promise.all([s2, s3].map((u) => call('POST', '/bookings', { listing_id: RL, visit_time: `${D2}T15:00+06:00` }, u.token)));
t('one winner for a contested slot', race.map((x) => x.s).sort().join() === '201,400', race);
r = await call('GET', '/notifications/my', null, o.token); t('owner told of requests and cancel', ['visit_request_received', 'visit_cancelled'].every((type) => r.d.some((n) => n.type === type)), r);
r = await call('PUT', '/listings/' + L, { availability_status: 'deleted' }, o.token); t('cannot set deleted by edit', r.s === 400, r);
r = await call('POST', '/wishlist', { listingId: RL }, s2.token); t('wishlist add', r.s === 201, r);
await sleep(150);
r = await call('GET', '/listings/mine', null, s.token); t('share wishlist counted', r.d[0].wishlist_count === 1 && r.d[0].available_from, r);
r = await call('GET', '/wishlist', null, s2.token); t('wishlist get', r.d.length === 1, r);
r = await call('DELETE', '/wishlist/' + RL, null, s2.token); t('wishlist remove', r.s === 204, r);
r = await call('POST', '/saved-searches', { name: 'n', minPrice: 1 }, s.token); t('save search', r.s === 201, r);
r = await call('DELETE', '/saved-searches/' + r.d.saved_search_id, null, s2.token); t('other cannot delete search', r.s === 403, r);
r = await call('GET', '/admin/analytics/summary', null, a.token); t('analytics', r.s === 200 && r.d.totalListings === 2 && r.d.topByViews.length >= 1, r);
r = await call('GET', '/admin/users/pending/students', null, a.token); t('pending students', r.d.length === 1 && !r.d[0].password, r);
r = await call('PATCH', `/admin/listings/${L}/reject`, { reason: 'x' }, a.token); t('reject listing', r.s === 200, r);
const listed = async () => (await call('GET', '/listings')).d.some((l) => l.listing_id === L);
t('rejected listing hidden', !(await listed()));
r = await call('POST', '/wishlist', { listingId: L }, s2.token); t('cannot wishlist rejected', r.s === 400, r);
r = await call('PATCH', `/admin/listings/${L}/approve`, null, a.token); t('approved listing returns', r.s === 200 && await listed(), r);
r = await call('PATCH', `/admin/apartments/${A}/approve`, null, a.token); t('approve apartment', r.s === 200, r);
r = await call('GET', '/admin/listings/pending', null, a.token); t('pending listings', r.s === 200, r);
await pool.query("insert into university (name, latitude, longitude) values ('IUT', 23.95, 90.38)");
const uni = (await call('GET', '/universities')).d[0];
r = await call('GET', `/commute/calculate?listingId=${L}&universityId=${uni.university_id}`);
t('commute real distance', r.s === 200 && Number(r.d.distance_km) > 5 && Number(r.d.distance_km) < 7, r);
r = await call('PATCH', `/listings/${L}/close`, null, o.token); t('close', r.s === 200, r);
r = await call('GET', '/bookings/owner', null, o.token); t('closing ends open requests', r.d.filter((b) => b.listing_id === L).every((b) => ['rejected', 'cancelled'].includes(b.status)), r);
r = await call('DELETE', '/listings/' + L, null, o.token); t('delete', r.s === 200, r);
r = await call('PUT', '/listings/' + L, { availability_status: 'available' }, o.token); t('deleted stays deleted', r.s === 404, r);
r = await call('GET', '/listings/' + L); t('deleted hidden', r.s === 404, r);
console.log(`${pass} passed, ${fail} failed`); srv.close(); process.exit(fail ? 1 : 0);
