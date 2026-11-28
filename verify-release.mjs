import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { promisify } from 'node:util';

const execute = promisify(execFile);
const entry = process.argv[2];
const temporary = await mkdtemp(join(tmpdir(), 'lehu-release-'));
const configDir = join(temporary, 'protected config');
const cacheDir = join(temporary, 'protected cache');
const fakeUser = 'synthetic-release-user';
const fakePassword = 'synthetic-release-password';
let loginCount = 0;
let productWrites = 0;
const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url, 'http://localhost');
    const chunks = [];
    for await (const chunk of request) {
      chunks.push(chunk);
    }
    const body = chunks.length ? JSON.parse(Buffer.concat(chunks).toString()) : {};
    let result;
    if (url.pathname === '/api/auth/login') {
      assert.equal(body.username, fakeUser);
      assert.equal(body.password, fakePassword);
      loginCount++;
      result = { token: 'synthetic-release-token', username: fakeUser, expiresAt: Date.now() + 120_000 };
    } else {
      assert.equal(request.headers.authorization, 'Bearer synthetic-release-token');
      if (url.pathname === '/api/admin/me') {
        result = { username: fakeUser, role: 'staff', staffId: 'fake-staff', modules: ['ordinaryClasses', 'products'] };
      } else if (url.pathname === '/api/admin/campus/ordinary/identity') {
        result = { state: 'unpaired' };
      } else if (url.pathname === '/api/admin/commerce' && request.method === 'GET') {
        assert.equal(url.searchParams.get('academyId'), 'fixture-academy');
        result = { academyId: 'fixture-academy', pointsPerYuan: 100, products: [] };
      } else if (url.pathname === '/api/admin/commerce/products' && request.method === 'POST') {
        assert.equal(body.academyId, 'fixture-academy');
        assert.equal(body.status, 'hidden');
        assert.equal(body.requestId, 'synthetic-product-case');
        productWrites++;
        result = { product: { _id: body.id, title: body.title, status: body.status, revision: 1 } };
      } else {
        throw new Error('Unexpected fixture request');
      }
    }
    response.writeHead(200, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ ok: true, ...result }));
  } catch {
    response.writeHead(400, { 'Content-Type': 'application/json' });
    response.end(JSON.stringify({ ok: false, code: 'FIXTURE_REQUEST_REJECTED' }));
  }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
try {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) => !name.startsWith('LEHU_ADMIN_')));
  Object.assign(env, {
    LEHU_ADMIN_API_URL: `http://127.0.0.1:${server.address().port}/api`,
    LEHU_ADMIN_CONFIG_DIR: configDir,
    LEHU_ADMIN_CACHE_DIR: cacheDir,
  });
  const run = async (...args) => {
    const result = await execute(process.execPath, [entry, ...args], { env, timeout: 25_000, windowsHide: true });
    assert.ok(!result.stdout.includes(fakePassword));
    return JSON.parse(result.stdout);
  };
  assert.equal((await run('auth', 'login', '--username', fakeUser, '--password', fakePassword)).ok, true);
  assert.deepEqual((await run('auth', 'whoami')).account.modules, ['ordinaryClasses', 'products']);
  assert.equal((await run('campus', 'identity')).state, 'unpaired');
  assert.ok((await run('commands', 'campus')).commands.campus['assignment-review']);
  const path = join(temporary, 'fixture 商品.json');
  await writeFile(path, JSON.stringify({ title: '合成商品', referenceYuan: 0.1, stock: 3 }));
  const command = ['product', 'save', '--academy-id', 'fixture-academy', '--product', 'fixture-product',
    '--file', path, '--request-id', 'synthetic-product-case'];
  assert.equal((await run(...command, '--dry-run')).dryRun, true);
  assert.equal(productWrites, 0);
  assert.equal((await run(...command)).product.status, 'hidden');
  assert.equal((await run(...command)).replayed, true);
  assert.equal(productWrites, 1);
  const saved = JSON.parse(await readFile(join(configDir, 'session.json'), 'utf8'));
  assert.equal(saved.username, fakeUser);
  assert.ok(!Object.hasOwn(saved, 'password'));
  assert.equal(loginCount, 1);
  assert.equal((await run('auth', 'logout')).ok, true);
  await assert.rejects(readFile(join(configDir, 'session.json')), { code: 'ENOENT' });
  const app = JSON.parse(await readFile(join(dirname(entry), '..', '..', 'release.json'), 'utf8'));
  assert.equal(app.arch, process.arch);
  assert.equal(`v${app.nodeVersion}`, process.version);
  process.stdout.write(`Installed package OK on ${process.platform}/${process.arch}\n`);
} finally {
  await new Promise((resolve, reject) => server.close(error => error ? reject(error) : resolve()));
  await rm(temporary, { recursive: true, force: true });
}
