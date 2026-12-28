import 'reflect-metadata';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { getConnectionToken, getModelToken } from '@nestjs/mongoose';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import { JwtService } from '@nestjs/jwt';
import { verify } from 'argon2';
import { UsersRepository } from '../dist/users/users.repository.js';

// Only this run's random database on the local test server may be removed.
const dbName = 'nest_test_' + randomUUID().replaceAll('-', '');
const port = Number(process.env.TEST_MONGODB_PORT || 27017);
if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error('Invalid TEST_MONGODB_PORT');
Object.assign(process.env, parseEnv(readFileSync('.env.example', 'utf8')));
process.env.MONGODB_URI = 'mongodb://127.0.0.1:' + port + '/' + dbName;
process.env.JWT_SECRET = randomBytes(32).toString('hex');
process.env.MAIL_ENABLED = 'false';

let app, connection, base;
before(async () => {
  const { createApp } = await import('../dist/app.js');
  app = await createApp();
  connection = app.get(getConnectionToken());
  assert.equal(connection.name, dbName);
  assert.equal(connection.host, '127.0.0.1');
  await app.listen(0, '127.0.0.1');
  base = (await app.getUrl()) + '/api';
});

after(async () => {
  try {
    if (connection?.name === dbName && connection.host === '127.0.0.1') {
      await connection.dropDatabase();
    }
  } finally {
    await app?.close();
  }
});

async function call(method, path, expected, body, token) {
  const headers = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = 'Bearer ' + token;
  const response = await fetch(base + path, {
    method, headers, body: typeof body === 'string' ? body : JSON.stringify(body),
  });
  const raw = await response.text();
  assert.match(response.headers.get('content-type'), /^application\/json\b/);
  assert.ok([].concat(expected).includes(response.status), method + ' ' + path + ' returned ' + response.status);
  assert.doesNotMatch(raw, /"(password|passwordHash|confirmPassword|stack)"\s*:|\$argon2/);
  const result = JSON.parse(raw);
  if (response.status >= 400) {
    assert.deepEqual(Object.keys(result).sort(), ['message', 'statusCode']);
    assert.equal(result.statusCode, response.status);
    assert.equal(typeof result.message, 'string');
  }
  return result;
}

function account(prefix) {
  const password = randomBytes(20).toString('hex');
  return { email: prefix + '@example.test', name: '  Mona   Ali  ', password, confirmPassword: password };
}

async function signupAndLogin(prefix) {
  const input = account(prefix);
  const user = await call('POST', '/auth/signup', 201, input);
  const { accessToken } = await call('POST', '/auth/login', 200, {
    email: input.email.toUpperCase(), password: input.password,
  });
  return { user, accessToken };
}

test('health checks the test database', async () => {
  assert.deepEqual(await call('GET', '/health', 200), { status: 'ok', database: 'connected' });
});

test('a failed ping returns a safe 503 without stopping the MongoDB service', async t => {
  t.mock.method(connection.db, 'command', async () => { throw new Error('private DB details'); });
  assert.deepEqual(await call('GET', '/health', 503), {
    statusCode: 503, message: 'Database unavailable',
  });
});

test('an unexpected repository failure returns a generic 500', async t => {
  t.mock.method(app.get(UsersRepository), 'forLogin', async () => { throw new Error('private DB details'); });
  const { email, password } = account('error');
  assert.deepEqual(await call('POST', '/auth/login', 500, { email, password }), {
    statusCode: 500, message: 'Internal server error',
  });
});

test('signup saves a normalized user, timestamps and a hash, with a unique email index', async () => {
  const input = { ...account('record'), email: '  RECORD@EXAMPLE.TEST  ' };
  const user = await call('POST', '/auth/signup', 201, input);
  assert.deepEqual(Object.keys(user).sort(), ['email', 'id', 'name']);
  assert.equal(user.name, 'Mona Ali');
  assert.equal(user.email, 'record@example.test');
  const users = connection.db.collection('users');
  const saved = await users.findOne({ email: user.email });
  assert.equal(saved._id.toString(), user.id);
  assert.match(saved.passwordHash, /^\$argon2id\$/);
  assert.ok(await verify(saved.passwordHash, input.password));
  assert.equal((await app.get(getModelToken('User')).findById(user.id)).passwordHash, undefined);
  assert.equal('password' in saved || 'confirmPassword' in saved, false);
  assert.ok(saved.createdAt instanceof Date && saved.updatedAt instanceof Date);
  const indexes = await users.indexes();
  assert.ok(indexes.some(index => index.unique && index.key.email === 1));
  await call('POST', '/auth/signup', 409, { ...input, email: user.email });
  assert.equal(await users.countDocuments({ email: user.email }), 1);
});

test('concurrent signup accepts exactly one copy of the same normalized email', async () => {
  const input = account('concurrent');
  const signup = email => call('POST', '/auth/signup', [201, 409], { ...input, email });
  const results = await Promise.all([signup(input.email), signup(' ' + input.email.toUpperCase() + ' ')]);
  assert.equal(results.filter(r => r.email === input.email).length, 1);
  assert.equal(results.filter(r => r.statusCode === 409).length, 1);
  assert.equal(await connection.db.collection('users').countDocuments({ email: input.email }), 1);
});

test('invalid DTOs never write a user', async () => {
  const input = account('invalid');
  for (const fields of [
    { email: 'invalid' }, { password: 'abc', confirmPassword: 'abc' }, { role: 'admin' },
    { constructor: 'extra' }, { toString: 'extra' }, { prototype: 'extra' },
    { name: '  ' }, { name: 'a'.repeat(61) }, { name: 1 }, { name: ' A ' },
    { password: 'x'.repeat(129), confirmPassword: 'x'.repeat(129) },
    { confirmPassword: 'wrong' }, { confirmPassword: undefined },
  ]) await call('POST', '/auth/signup', 400, { ...input, ...fields });
  assert.equal(await connection.db.collection('users').countDocuments({ email: input.email }), 0);
});

test('malformed bodies, extra fields and missing routes do not echo input', async () => {
  const login = { email: 'private@example.test', password: 'private-value' };
  for (const body of ['private-invalid-json', [], null, { ...login, 'private-key': true },
    { ...login, email: 'private' }, { ...login, password: 'short' }]) {
    const error = await call('POST', '/auth/login', 400, body);
    assert.doesNotMatch(error.message, /private|short/);
  }
  const missing = await call('GET', '/private?token=private', 404);
  assert.doesNotMatch(missing.message, /private/);
});

test('only names and email are normalized, never passwords', async () => {
  const password = '  abcdefgh  ';
  const input = { ...account('spaces'), name: 'Mona' + ' '.repeat(70) + 'Ali', password, confirmPassword: password };
  const { email, name } = await call('POST', '/auth/signup', 201, input);
  assert.equal(name, 'Mona Ali');
  await call('POST', '/auth/login', 401, { email, password: password.trim() });
  await call('POST', '/auth/login', 200, { email, password });
});

test('unknown account and wrong password return the same error', async () => {
  const input = account('login');
  await call('POST', '/auth/signup', 201, input);
  const login = email => call('POST', '/auth/login', 401, { email, password: 'wrong-password' });
  assert.deepEqual(await login(input.email), await login('unknown@example.test'));
});

test('both routes require a valid signature, subject and expiry', async () => {
  const { user, accessToken } = await signupAndLogin('expired');
  const claims = await app.get(JwtService).verifyAsync(accessToken);
  assert.equal(claims.sub, user.id);
  assert.equal(claims.exp - claims.iat, Number(process.env.JWT_TTL_SECONDS));
  const expired = await app.get(JwtService).signAsync({ sub: user.id }, { expiresIn: -5 });
  const badId = await app.get(JwtService).signAsync({ sub: 'invalid' });
  const noExpiry = new JwtService({ secret: process.env.JWT_SECRET }).sign({ sub: user.id });
  const otherKey = new JwtService({ secret: randomBytes(32) }).sign({ sub: user.id }, { expiresIn: 60 });
  for (const token of [undefined, 'invalid.token', expired, badId, noExpiry, otherKey]) {
    await call('GET', '/auth/me', 401, undefined, token);
    await call('PATCH', '/auth/me', 401, { name: 'New Name' }, token);
  }
});

test('each token gets its own profile, including after updates and forced refresh', async () => {
  const a = await signupAndLogin('first');
  const b = await signupAndLogin('second');
  const read = (token, query = '') => call('GET', '/auth/me' + query, 200, undefined, token);
  assert.deepEqual(await read(a.accessToken), a.user);
  assert.deepEqual(await read(b.accessToken), b.user);
  const cache = app.get(CACHE_MANAGER);
  const key = 'profile:' + a.user.id;
  assert.deepEqual(await cache.get(key), a.user);
  const remaining = await cache.ttl(key) - Date.now();
  assert.ok(remaining > 0 && remaining <= Number(process.env.CACHE_TTL_MS));
  await connection.db.collection('users').updateOne({ email: a.user.email }, { $set: { name: 'DB Edit' } });
  assert.equal((await read(a.accessToken, '?fresh=false')).name, 'Mona Ali');
  assert.equal((await read(a.accessToken, '?fresh=true')).name, 'DB Edit');
  assert.equal((await read(a.accessToken)).name, 'DB Edit');
  await call('GET', '/auth/me?fresh=bad', 400, undefined, a.accessToken);
  for (const input of [{ name: '' }, { name: 123 }, { name: 'Mona', email: b.user.email },
    { name: 'Mona', id: b.user.id }, { name: 'Mona', constructor: 'extra' },
    { name: 'a'.repeat(61) }]) {
    await call('PATCH', '/auth/me', 400, input, a.accessToken);
  }
  const updated = { ...a.user, name: 'Mona Adel' };
  assert.deepEqual(await call('PATCH', '/auth/me', 200, { name: ' Mona   Adel ' }, a.accessToken), updated);
  assert.equal(await cache.get(key), undefined);
  assert.deepEqual(await cache.get('profile:' + b.user.id), b.user);
  assert.deepEqual(await read(a.accessToken), updated);
  assert.deepEqual(await read(a.accessToken, '?fresh=true'), updated);
  assert.deepEqual(await read(b.accessToken), b.user);
  assert.deepEqual(await read(b.accessToken, '?fresh=true'), b.user);
});
