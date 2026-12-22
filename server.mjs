import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { quoteBundle, normalizeRecipient } from './order-pricing.mjs';
import { reviewEntry } from './order-review.mjs';

const root = dirname(fileURLToPath(import.meta.url));
mkdirSync(join(root, 'data'), { recursive: true });
const db = new DatabaseSync(join(root, 'data', 'moviin.sqlite'));
db.exec(`
  CREATE TABLE IF NOT EXISTS bundles (
    id TEXT PRIMARY KEY, network TEXT NOT NULL, capacity INTEGER NOT NULL,
    price_pesewas INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS orders (
    id TEXT PRIMARY KEY, bundle_id TEXT NOT NULL, phone TEXT NOT NULL,
    amount_pesewas INTEGER NOT NULL, status TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS promotion (
    id INTEGER PRIMARY KEY, code TEXT NOT NULL, discount INTEGER NOT NULL, active INTEGER NOT NULL
  );
  INSERT OR IGNORE INTO promotion VALUES (1, 'MOVIIN5', 5, 1);
  CREATE TABLE IF NOT EXISTS support_requests (
    id TEXT PRIMARY KEY, email TEXT NOT NULL, message TEXT NOT NULL,
    status TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS workspace_settings (
    id INTEGER PRIMARY KEY, value TEXT NOT NULL
  );
  INSERT OR IGNORE INTO workspace_settings VALUES (1, '{}');
  CREATE TABLE IF NOT EXISTS order_reviews (
    order_id TEXT PRIMARY KEY, review_status TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS order_review_events (
    id TEXT PRIMARY KEY, order_id TEXT NOT NULL, review_status TEXT NOT NULL,
    note TEXT NOT NULL, created_at TEXT NOT NULL
  );
  CREATE TABLE IF NOT EXISTS order_pricing (
    order_id TEXT PRIMARY KEY, subtotal_pesewas INTEGER NOT NULL,
    discount_pesewas INTEGER NOT NULL, promo_code TEXT NOT NULL
  );
`);
const seed = {
  mtn: [500,1000,2300,4500,6500,8500],
  telecel: [450,900,2100,4000,6000,8000],
  airtel: [450,900,2200,4200,6200,8200]
};
const sizes = [1,2,5,10,15,20];
const insert = db.prepare('INSERT OR IGNORE INTO bundles VALUES (?, ?, ?, ?)');
for (const [network, prices] of Object.entries(seed)) {
  prices.forEach((price, i) => insert.run(network+'-'+i, network, sizes[i], price));
}
const files = {
  '/': ['index.html','text/html; charset=utf-8'],
  '/index.html': ['index.html','text/html; charset=utf-8'],
  '/app.js': ['app.js','text/javascript; charset=utf-8'],
  '/features.js': ['features.js','text/javascript; charset=utf-8'],
  '/styles.css': ['styles.css','text/css; charset=utf-8'],
  '/hero.svg': ['hero.svg','image/svg+xml']
};
function json(res, code, body) {
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify(body));
}
async function readBody(req) {
  let body = '';
  for await (const chunk of req) {
    body += chunk;
    if (body.length > 4096) throw new Error('Request too large');
  }
  return JSON.parse(body);
}
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname;
  try {
    if (req.method === 'GET' && path === '/api/catalog') {
      return json(res, 200, {
        bundles: db.prepare('SELECT * FROM bundles ORDER BY network, capacity').all(),
        promotion: db.prepare('SELECT code, discount, active FROM promotion WHERE id = 1').get()
      });
    }
    if (req.method === 'GET' && path === '/api/workspace') {
      const orders = db.prepare(`
        SELECT o.id, o.bundle_id, o.amount_pesewas, o.status, o.created_at,
          substr(o.phone, -4) AS phone_suffix, b.network, b.capacity,
          coalesce(r.review_status, 'new') AS review_status,
          coalesce(p.subtotal_pesewas, o.amount_pesewas) AS subtotal_pesewas,
          coalesce(p.discount_pesewas, 0) AS discount_pesewas,
          coalesce(p.promo_code, '') AS promo_code
        FROM orders o JOIN bundles b ON b.id = o.bundle_id
        LEFT JOIN order_reviews r ON r.order_id = o.id
        LEFT JOIN order_pricing p ON p.order_id = o.id ORDER BY o.created_at DESC
      `).all();
      return json(res, 200, {
        orders,
        reviewEvents: db.prepare('SELECT * FROM order_review_events ORDER BY created_at DESC LIMIT 500').all(),
        tickets: db.prepare('SELECT * FROM support_requests ORDER BY created_at DESC').all(),
        settings: JSON.parse(db.prepare('SELECT value FROM workspace_settings WHERE id = 1').get().value)
      });
    }
    if (req.method === 'POST' && path === '/api/workspace/settings') {
      const body = await readBody(req);
      const whatsapp = String(body.whatsapp || '');
      const costs = Object.fromEntries(Object.entries(body.costs || {}).filter(([id, cost]) =>
        /^[a-z]+-[0-9]+$/.test(id) && Number.isFinite(cost) && cost >= 0
      ));
      if (whatsapp && !/^233[0-9]{9}$/.test(whatsapp)) return json(res, 400, { error: 'Invalid WhatsApp number.' });
      db.prepare('UPDATE workspace_settings SET value = ? WHERE id = 1').run(JSON.stringify({ whatsapp, costs }));
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && path === '/api/support') {
      const body = await readBody(req);
      const email = String(body.email || '').trim(), message = String(body.message || '').trim();
      if (!email.includes('@') || email.length > 254 || !message || message.length > 2000) {
        return json(res, 400, { error: 'Enter an email and a message of up to 2,000 characters.' });
      }
      const id = 'SUP-'+randomUUID();
      db.prepare('INSERT INTO support_requests VALUES (?, ?, ?, ?, ?)').run(id, email, message, 'open', new Date().toISOString());
      return json(res, 201, { id });
    }
    if (req.method === 'POST' && path === '/api/support/resolve') {
      const body = await readBody(req);
      db.prepare("UPDATE support_requests SET status = 'resolved' WHERE id = ?").run(String(body.id || ''));
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && path === '/api/order-review') {
      const body = await readBody(req), id = String(body.id || ''), status = String(body.status || '');
      if (!db.prepare('SELECT id FROM orders WHERE id = ?').get(id)) return json(res, 400, { error: 'Order not found.' });
      let entry;
      try { entry = reviewEntry(status, body.note); }
      catch (error) { return json(res, 400, { error: error.message }); }
      db.exec('BEGIN');
      try {
        db.prepare('INSERT OR REPLACE INTO order_reviews VALUES (?, ?)').run(id, entry.status);
        db.prepare('INSERT INTO order_review_events VALUES (?, ?, ?, ?, ?)')
          .run('REV-'+randomUUID(), id, entry.status, entry.note, new Date().toISOString());
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && path === '/api/promotion') {
      const body = await readBody(req);
      const code = String(body.code || '').trim().toUpperCase();
      const discount = Number(body.discount);
      if (!/^[A-Z0-9_-]{1,24}$/.test(code) || !Number.isInteger(discount) || discount < 1 || discount > 90) {
        return json(res, 400, { error: 'Enter a valid code and a discount from 1 to 90.' });
      }
      db.prepare('UPDATE promotion SET code = ?, discount = ?, active = ? WHERE id = 1')
        .run(code, discount, body.active ? 1 : 0);
      return json(res, 200, { ok: true });
    }
    if (req.method === 'POST' && path === '/api/catalog/prices') {
      const body = await readBody(req);
      const entries = Object.entries(body.prices || {});
      const known = new Set(db.prepare('SELECT id FROM bundles').all().map(b => b.id));
      if (!entries.length || entries.some(([id, value]) => !known.has(id) || !Number.isSafeInteger(value) || value < 1)) {
        return json(res, 400, { error: 'Enter valid bundle prices.' });
      }
      const update = db.prepare('UPDATE bundles SET price_pesewas = ? WHERE id = ?');
      db.exec('BEGIN');
      try {
        for (const [id, value] of entries) update.run(value, id);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
      return json(res, 200, { bundles: db.prepare('SELECT * FROM bundles ORDER BY network, capacity').all() });
    }
    if (req.method === 'POST' && path === '/api/orders') {
      const body = await readBody(req);
      const bundle = db.prepare('SELECT * FROM bundles WHERE id = ?').get(String(body.bundleId || ''));
      if (!bundle) return json(res, 400, { error: 'Choose an available bundle.' });
      let phone, quote;
      const promo = db.prepare('SELECT * FROM promotion WHERE id = 1').get();
      try {
        phone = normalizeRecipient(body.phone);
        quote = quoteBundle(bundle.price_pesewas, promo, body.promoCode);
      } catch (error) { return json(res, 400, { error: error.message }); }
      const order = {
        id: 'MV-'+randomUUID(), bundle_id: bundle.id, phone,
        amount_pesewas: quote.totalPesewas, status: 'awaiting_payment',
        created_at: new Date().toISOString()
      };
      db.exec('BEGIN');
      try {
        db.prepare('INSERT INTO orders VALUES (?, ?, ?, ?, ?, ?)').run(
          order.id, order.bundle_id, order.phone, order.amount_pesewas, order.status, order.created_at
        );
        db.prepare('INSERT INTO order_pricing VALUES (?, ?, ?, ?)').run(
          order.id, quote.subtotalPesewas, quote.discountPesewas, quote.promoCode
        );
        db.exec('COMMIT');
      } catch (error) { db.exec('ROLLBACK'); throw error; }
      return json(res, 201, { order, quote });
    }
    if (req.method === 'GET' && files[path]) {
      const [file, type] = files[path];
      res.writeHead(200, { 'Content-Type': type });
      return res.end(readFileSync(join(root, file)));
    }
    return json(res, 404, { error: 'Not found' });
  } catch {
    return json(res, 400, { error: 'Unable to process request.' });
  }
});
server.listen(Number(process.env.PORT || 8766), '127.0.0.1', () => {
  console.log('MOVIIN local backend running at http://localhost:'+(process.env.PORT || 8766));
});
