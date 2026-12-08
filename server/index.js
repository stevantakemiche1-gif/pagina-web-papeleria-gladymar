import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import express from 'express';
import multer from 'multer';
import { db, initDatabase, getSettingsObject } from './db.js';
import {
  bootstrapEnvAdminIfConfigured,
  clearSessionCookie,
  createSession,
  deleteSession,
  getSessionUser,
  hashPassword,
  requireAdmin,
  setSessionCookie,
  verifyPassword,
} from './auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const UPLOADS_DIR = path.join(__dirname, 'uploads');
const PUBLIC_UPLOADS_DIR = path.join(ROOT_DIR, 'public', 'uploads');

fs.mkdirSync(UPLOADS_DIR, { recursive: true });
fs.mkdirSync(PUBLIC_UPLOADS_DIR, { recursive: true });

initDatabase();
bootstrapEnvAdminIfConfigured();

const app = express();
const PORT = Number(process.env.PORT || 3001);

app.use(express.json({ limit: '2mb' }));
app.use('/uploads', express.static(PUBLIC_UPLOADS_DIR));

const ALLOWED_QUOTE_MIMES = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/webp',
]);

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const quoteUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const safeName = `quote-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_QUOTE_MIMES.has(file.mimetype)) {
      return cb(new Error('Formato no permitido. Adjunta solo archivos PDF, JPG, PNG o WEBP.'));
    }
    cb(null, true);
  },
});

const publicImageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, PUBLIC_UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase().replace(/[^.a-z0-9]/g, '');
      const safeName = `img-${Date.now()}-${crypto.randomBytes(6).toString('hex')}${ext}`;
      cb(null, safeName);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_IMAGE_MIMES.has(file.mimetype)) {
      return cb(new Error('Solo se permiten imágenes JPG, PNG o WEBP (máximo 5 MB).'));
    }
    cb(null, true);
  },
});

function slugify(str = '') {
  return str
    .toString()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)+/g, '');
}

function generateCode(prefix) {
  const now = new Date();
  const ymd = `${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}${String(
    now.getDate()
  ).padStart(2, '0')}`;
  const rand = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${ymd}-${rand}`;
}

// ---------- PUBLIC STOREFRONT API ----------

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'Papelería Gladymar S.A.S. API' });
});

app.get('/api/storefront', (_req, res) => {
  const categories = db
    .prepare('SELECT id, name, slug, description, sort_order FROM categories WHERE active = 1 ORDER BY sort_order ASC, id ASC')
    .all();

  const products = db
    .prepare(
      `SELECT p.*, c.name as category_name, c.slug as category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.active = 1
       ORDER BY p.id ASC`
    )
    .all();

  const shippingZones = db
    .prepare('SELECT id, name, fee, estimated_time, is_demo FROM shipping_zones WHERE active = 1 ORDER BY id ASC')
    .all();

  const helpArticles = db
    .prepare('SELECT slug, title, summary, body, cta_label, is_configured, updated_at FROM help_articles ORDER BY rowid ASC')
    .all();

  const settings = getSettingsObject();

  res.json({
    categories,
    products,
    shippingZones,
    helpArticles,
    settings,
  });
});

app.get('/api/products', (req, res) => {
  const search = (req.query.search || '').toString().trim().toLowerCase();
  const category = (req.query.category || '').toString().trim().toLowerCase();

  let query = `
    SELECT p.*, c.name as category_name, c.slug as category_slug
    FROM products p
    JOIN categories c ON c.id = p.category_id
    WHERE p.active = 1
  `;
  const params = [];

  if (category && category !== 'todas') {
    query += ' AND c.slug = ?';
    params.push(category);
  }
  if (search) {
    query += ' AND (LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR LOWER(c.name) LIKE ? OR LOWER(COALESCE(p.sku, "")) LIKE ?)';
    const like = `%${search}%`;
    params.push(like, like, like, like);
  }

  query += ' ORDER BY p.id ASC';
  const products = db.prepare(query).all(...params);
  res.json({ products });
});

app.post('/api/quotes', (req, res) => {
  const isMultipart = (req.headers['content-type'] || '').includes('multipart/form-data');
  const runHandler = (uploadErr) => {
    if (uploadErr) {
      return res.status(400).json({ error: uploadErr.message || 'Error al subir el archivo adjunto.' });
    }

    const { quoteType, customerName, contactPhone, contactEmail, notes } = req.body || {};

    const cleanName = (customerName || '').trim();
    const cleanPhone = (contactPhone || '').trim();
    const cleanEmail = (contactEmail || '').trim();
    const cleanNotes = (notes || '').trim();
    const allowedTypes = new Set(['lista_escolar', 'pedido_empresarial', 'mayorista_sin_rut', 'otro']);
    const cleanType = allowedTypes.has(quoteType) ? quoteType : 'lista_escolar';

    if (cleanName.length < 2) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Por favor ingresa tu nombre o el de tu empresa.' });
    }
    if (cleanPhone.length < 7) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ error: 'Por favor ingresa un número de contacto o WhatsApp válido.' });
    }
    if (!req.file && cleanNotes.length < 5) {
      return res.status(400).json({
        error: 'Adjunta una fotografía/PDF de tu lista o describe los productos que deseas cotizar.',
      });
    }

    const referenceCode = generateCode('COT');

    db.prepare(`
      INSERT INTO quotes (
        reference_code, quote_type, customer_name, contact_phone, contact_email, notes,
        attachment_filename, attachment_original_name, attachment_mime, attachment_size, status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'nueva')
    `).run(
      referenceCode,
      cleanType,
      cleanName,
      cleanPhone,
      cleanEmail,
      cleanNotes,
      req.file ? req.file.filename : '',
      req.file ? req.file.originalname : '',
      req.file ? req.file.mimetype : '',
      req.file ? req.file.size : 0
    );

    res.status(201).json({
      ok: true,
      referenceCode,
      message: 'Solicitud de cotización recibida correctamente. Un asesor de Papelería Gladymar S.A.S. se pondrá en contacto contigo sin requerir RUT ni cédula.',
    });
  };

  if (isMultipart) {
    quoteUpload.single('attachment')(req, res, runHandler);
  } else {
    runHandler(null);
  }
});

app.post('/api/orders', (req, res) => {
  const {
    pricingMode,
    deliveryMethod,
    shippingZoneId,
    customerName,
    customerPhone,
    customerEmail,
    deliveryAddress,
    paymentMethod,
    notes,
    items,
  } = req.body || {};

  const cleanName = (customerName || '').trim();
  const cleanPhone = (customerPhone || '').trim();
  const cleanEmail = (customerEmail || '').trim();
  const cleanAddress = (deliveryAddress || '').trim();
  const cleanNotes = (notes || '').trim();

  if (cleanName.length < 2) {
    return res.status(400).json({ error: 'Ingresa tu nombre completo para registrar el pedido.' });
  }
  if (cleanPhone.length < 7) {
    return res.status(400).json({ error: 'Ingresa un teléfono o WhatsApp válido para confirmar tu pedido.' });
  }
  if (!Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ error: 'Tu carrito está vacío.' });
  }

  const mode = pricingMode === 'mayorista' ? 'mayorista' : 'detal';
  const delivery = deliveryMethod === 'domicilio' ? 'domicilio' : 'recogida';
  const allowedPayments = new Set(['nequi', 'daviplata', 'pse', 'tarjetas', 'contraentrega']);
  const payment = allowedPayments.has(paymentMethod) ? paymentMethod : 'contraentrega';

  let shippingFee = 0;
  let shippingZoneName = 'Recogida en tienda (Calle 8 # 7-58, Cúcuta)';
  let resolvedZoneId = null;

  if (delivery === 'domicilio') {
    if (cleanAddress.length < 5) {
      return res.status(400).json({ error: 'Ingresa la dirección de entrega en Cúcuta o área metropolitana.' });
    }
    const zone = db
      .prepare('SELECT * FROM shipping_zones WHERE id = ? AND active = 1')
      .get(Number(shippingZoneId));
    if (!zone) {
      return res.status(400).json({ error: 'Selecciona una zona de envío válida antes de confirmar.' });
    }
    shippingFee = zone.fee;
    shippingZoneName = zone.name;
    resolvedZoneId = zone.id;
  }

  const resolvedItems = [];
  let subtotal = 0;

  for (const item of items) {
    const qty = Math.max(1, Math.floor(Number(item.quantity) || 0));
    const product = db
      .prepare('SELECT * FROM products WHERE id = ? AND active = 1')
      .get(Number(item.productId));

    if (!product) {
      return res.status(400).json({ error: 'Uno de los productos del carrito ya no está disponible.' });
    }

    const appliesWholesale = mode === 'mayorista' && qty >= product.wholesale_min_qty;
    const unitPrice = appliesWholesale ? product.wholesale_price : product.retail_price;
    const lineTotal = unitPrice * qty;
    subtotal += lineTotal;

    resolvedItems.push({
      productId: product.id,
      productName: product.name,
      quantity: qty,
      unitPrice,
      pricingTier: appliesWholesale ? 'mayorista' : 'detal',
      lineTotal,
    });
  }

  const total = subtotal + shippingFee;
  const orderCode = generateCode('PED');
  // Never simulate an approved online payment; mark clearly as pending official gateway or COD confirmation.
  const paymentStatus =
    payment === 'contraentrega' ? 'contraentrega_pendiente' : 'pendiente_pasarela_oficial';

  const insertOrder = db.prepare(`
    INSERT INTO orders (
      order_code, pricing_mode, delivery_method, shipping_zone_id, shipping_zone_name,
      shipping_fee, customer_name, customer_phone, customer_email, delivery_address,
      payment_method, payment_status, subtotal, total, notes, status
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pendiente')
  `);

  const result = insertOrder.run(
    orderCode,
    mode,
    delivery,
    resolvedZoneId,
    shippingZoneName,
    shippingFee,
    cleanName,
    cleanPhone,
    cleanEmail,
    delivery === 'domicilio' ? cleanAddress : 'Calle 8 # 7-58, Cúcuta (Recogida en tienda)',
    payment,
    paymentStatus,
    subtotal,
    total,
    cleanNotes
  );

  const orderId = Number(result.lastInsertRowid);
  const insertItem = db.prepare(`
    INSERT INTO order_items (order_id, product_id, product_name, quantity, unit_price, pricing_tier, line_total)
    VALUES (?, ?, ?, ?, ?, ?, ?)
  `);

  for (const ri of resolvedItems) {
    insertItem.run(
      orderId,
      ri.productId,
      ri.productName,
      ri.quantity,
      ri.unitPrice,
      ri.pricingTier,
      ri.lineTotal
    );
  }

  res.status(201).json({
    ok: true,
    orderCode,
    subtotal,
    shippingFee,
    total,
    paymentMethod: payment,
    paymentStatus,
    message:
      payment === 'contraentrega'
        ? 'Pedido registrado en estado pendiente de confirmación. El pago se realizará contraentrega una vez verificado el pedido.'
        : 'Pedido registrado en estado pendiente de pago. La pasarela de pago en línea está preparada para conectar las credenciales oficiales del comercio (no se ha realizado ningún cobro).',
  });
});

// ---------- AUTH API (NO CREDENTIALS IN FRONTEND) ----------

app.get('/api/auth/status', (req, res) => {
  const adminCount = db
    .prepare('SELECT COUNT(*) as count FROM users WHERE role = ?')
    .get('admin').count;
  const user = getSessionUser(req);
  res.json({
    adminConfigured: adminCount > 0,
    user: user ? { id: user.id, email: user.email, fullName: user.fullName, role: user.role } : null,
  });
});

app.post('/api/auth/setup', (req, res) => {
  const adminCount = db
    .prepare('SELECT COUNT(*) as count FROM users WHERE role = ?')
    .get('admin').count;

  if (adminCount > 0) {
    return res.status(403).json({
      error: 'Ya existe una cuenta administrativa configurada. Inicia sesión con tus credenciales.',
    });
  }

  const email = (req.body?.email || '').trim().toLowerCase();
  const fullName = (req.body?.fullName || '').trim();
  const password = req.body?.password || '';

  if (!email.includes('@') || email.length < 5) {
    return res.status(400).json({ error: 'Ingresa un correo electrónico válido.' });
  }
  if (fullName.length < 2) {
    return res.status(400).json({ error: 'Ingresa el nombre del administrador.' });
  }
  if (password.length < 8) {
    return res.status(400).json({ error: 'La contraseña debe tener al menos 8 caracteres.' });
  }

  const { hash, salt } = hashPassword(password);
  const info = db
    .prepare(
      'INSERT INTO users (email, full_name, password_hash, password_salt, role, active) VALUES (?, ?, ?, ?, ?, 1)'
    )
    .run(email, fullName, hash, salt, 'admin');

  const userId = Number(info.lastInsertRowid);
  const session = createSession(userId);
  setSessionCookie(res, session.token);

  res.status(201).json({
    ok: true,
    user: { id: userId, email, fullName, role: 'admin' },
  });
});

app.post('/api/auth/login', (req, res) => {
  const email = (req.body?.email || '').trim().toLowerCase();
  const password = req.body?.password || '';

  const user = db.prepare('SELECT * FROM users WHERE email = ? AND active = 1').get(email);
  if (!user || !verifyPassword(password, user.password_salt, user.password_hash)) {
    return res.status(401).json({ error: 'Correo o contraseña incorrectos.' });
  }

  const session = createSession(user.id);
  setSessionCookie(res, session.token);

  res.json({
    ok: true,
    user: { id: user.id, email: user.email, fullName: user.full_name, role: user.role },
  });
});

app.post('/api/auth/logout', (req, res) => {
  const user = getSessionUser(req);
  if (user?.token) {
    deleteSession(user.token);
  }
  clearSessionCookie(res);
  res.json({ ok: true });
});

// ---------- PROTECTED ADMIN API ----------

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const categories = db
    .prepare('SELECT * FROM categories ORDER BY sort_order ASC, id ASC')
    .all();

  const products = db
    .prepare(
      `SELECT p.*, c.name as category_name
       FROM products p
       JOIN categories c ON c.id = p.category_id
       ORDER BY p.id DESC`
    )
    .all();

  const quotes = db
    .prepare('SELECT * FROM quotes ORDER BY created_at DESC, id DESC')
    .all();

  const orders = db
    .prepare('SELECT * FROM orders ORDER BY created_at DESC, id DESC')
    .all();

  const orderItemsStmt = db.prepare('SELECT * FROM order_items WHERE order_id = ?');
  const ordersWithItems = orders.map((order) => ({
    ...order,
    items: orderItemsStmt.all(order.id),
  }));

  const shippingZones = db
    .prepare('SELECT * FROM shipping_zones ORDER BY id ASC')
    .all();

  const helpArticles = db
    .prepare('SELECT * FROM help_articles ORDER BY rowid ASC')
    .all();

  const settings = getSettingsObject();

  res.json({
    categories,
    products,
    quotes,
    orders: ordersWithItems,
    shippingZones,
    helpArticles,
    settings,
  });
});

app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  publicImageUpload.single('image')(req, res, (err) => {
    if (err) {
      return res.status(400).json({ error: err.message || 'Error al subir la imagen.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No se recibió ninguna imagen.' });
    }
    res.status(201).json({ ok: true, url: `/uploads/${req.file.filename}` });
  });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = (b.name || '').trim();
  const categoryId = Number(b.category_id);
  const retailPrice = Math.max(0, Math.round(Number(b.retail_price) || 0));
  const wholesalePrice = Math.max(0, Math.round(Number(b.wholesale_price) || 0));
  const wholesaleMinQty = Math.max(1, Math.round(Number(b.wholesale_min_qty) || 6));
  const stockQty = Math.max(0, Math.round(Number(b.stock_qty) || 0));
  const isAvailable = b.is_available ? 1 : 0;
  const isDemo = b.is_demo ? 1 : 0;
  const active = b.active === false || b.active === 0 ? 0 : 1;

  if (!name || !categoryId) {
    return res.status(400).json({ error: 'Nombre y categoría son obligatorios.' });
  }

  const slug = `${slugify(name)}-${crypto.randomBytes(2).toString('hex')}`;
  const sku = (b.sku || '').trim() || `PRD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

  const info = db
    .prepare(`
      INSERT INTO products (
        sku, name, slug, category_id, description, image_url,
        retail_price, wholesale_price, wholesale_min_qty,
        stock_qty, is_available, is_demo, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `)
    .run(
      sku,
      name,
      slug,
      categoryId,
      (b.description || '').trim(),
      (b.image_url || '').trim(),
      retailPrice,
      wholesalePrice,
      wholesaleMinQty,
      stockQty,
      isAvailable,
      isDemo,
      active
    );

  const created = db.prepare('SELECT * FROM products WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ok: true, product: created });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Producto no encontrado.' });

  const b = req.body || {};
  db.prepare(`
    UPDATE products SET
      sku = ?,
      name = ?,
      category_id = ?,
      description = ?,
      image_url = ?,
      retail_price = ?,
      wholesale_price = ?,
      wholesale_min_qty = ?,
      stock_qty = ?,
      is_available = ?,
      is_demo = ?,
      active = ?,
      updated_at = datetime('now')
    WHERE id = ?
  `).run(
    (b.sku ?? existing.sku).trim(),
    (b.name ?? existing.name).trim(),
    Number(b.category_id ?? existing.category_id),
    (b.description ?? existing.description).trim(),
    (b.image_url ?? existing.image_url).trim(),
    Math.max(0, Math.round(Number(b.retail_price ?? existing.retail_price))),
    Math.max(0, Math.round(Number(b.wholesale_price ?? existing.wholesale_price))),
    Math.max(1, Math.round(Number(b.wholesale_min_qty ?? existing.wholesale_min_qty))),
    Math.max(0, Math.round(Number(b.stock_qty ?? existing.stock_qty))),
    b.is_available !== undefined ? (b.is_available ? 1 : 0) : existing.is_available,
    b.is_demo !== undefined ? (b.is_demo ? 1 : 0) : existing.is_demo,
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    id
  );

  const updated = db.prepare('SELECT * FROM products WHERE id = ?').get(id);
  res.json({ ok: true, product: updated });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM products WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.put('/api/admin/categories/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM categories WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Categoría no encontrada.' });

  const b = req.body || {};
  db.prepare(
    'UPDATE categories SET name = ?, description = ?, sort_order = ?, active = ? WHERE id = ?'
  ).run(
    (b.name ?? existing.name).trim(),
    (b.description ?? existing.description).trim(),
    Number(b.sort_order ?? existing.sort_order),
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    id
  );
  res.json({ ok: true });
});

app.put('/api/admin/quotes/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Cotización no encontrada.' });

  const allowedStatuses = new Set(['nueva', 'en_revision', 'cotizada', 'cerrada']);
  const status = allowedStatuses.has(req.body?.status) ? req.body.status : existing.status;
  const adminNotes = (req.body?.admin_notes ?? existing.admin_notes).trim();

  db.prepare('UPDATE quotes SET status = ?, admin_notes = ? WHERE id = ?').run(
    status,
    adminNotes,
    id
  );
  res.json({ ok: true });
});

app.get('/api/admin/quotes/:id/attachment', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const quote = db.prepare('SELECT * FROM quotes WHERE id = ?').get(id);
  if (!quote || !quote.attachment_filename) {
    return res.status(404).json({ error: 'Archivo adjunto no encontrado.' });
  }
  const filePath = path.join(UPLOADS_DIR, path.basename(quote.attachment_filename));
  if (!fs.existsSync(filePath)) {
    return res.status(404).json({ error: 'El archivo no existe en el servidor.' });
  }
  res.download(filePath, quote.attachment_original_name || quote.attachment_filename);
});

app.put('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM orders WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Pedido no encontrado.' });

  const allowed = new Set(['pendiente', 'confirmado', 'listo_recoger', 'en_camino', 'entregado', 'cancelado']);
  const status = allowed.has(req.body?.status) ? req.body.status : existing.status;

  db.prepare('UPDATE orders SET status = ? WHERE id = ?').run(status, id);
  res.json({ ok: true });
});

app.put('/api/admin/help/:slug', requireAdmin, (req, res) => {
  const slug = req.params.slug;
  const existing = db.prepare('SELECT * FROM help_articles WHERE slug = ?').get(slug);
  if (!existing) return res.status(404).json({ error: 'Artículo no encontrado.' });

  const b = req.body || {};
  db.prepare(`
    UPDATE help_articles
    SET title = ?, summary = ?, body = ?, cta_label = ?, is_configured = 1, updated_at = datetime('now')
    WHERE slug = ?
  `).run(
    (b.title ?? existing.title).trim(),
    (b.summary ?? existing.summary).trim(),
    (b.body ?? existing.body).trim(),
    (b.cta_label ?? existing.cta_label).trim(),
    slug
  );
  res.json({ ok: true });
});

app.post('/api/admin/shipping-zones', requireAdmin, (req, res) => {
  const b = req.body || {};
  const name = (b.name || '').trim();
  if (!name) return res.status(400).json({ error: 'El nombre de la zona es obligatorio.' });

  const info = db
    .prepare(
      'INSERT INTO shipping_zones (name, fee, estimated_time, is_demo, active) VALUES (?, ?, ?, ?, 1)'
    )
    .run(
      name,
      Math.max(0, Math.round(Number(b.fee) || 0)),
      (b.estimated_time || 'Por confirmar').trim(),
      b.is_demo ? 1 : 0
    );
  const zone = db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(Number(info.lastInsertRowid));
  res.status(201).json({ ok: true, zone });
});

app.put('/api/admin/shipping-zones/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  const existing = db.prepare('SELECT * FROM shipping_zones WHERE id = ?').get(id);
  if (!existing) return res.status(404).json({ error: 'Zona no encontrada.' });

  const b = req.body || {};
  db.prepare(
    'UPDATE shipping_zones SET name = ?, fee = ?, estimated_time = ?, is_demo = ?, active = ? WHERE id = ?'
  ).run(
    (b.name ?? existing.name).trim(),
    Math.max(0, Math.round(Number(b.fee ?? existing.fee))),
    (b.estimated_time ?? existing.estimated_time).trim(),
    b.is_demo !== undefined ? (b.is_demo ? 1 : 0) : existing.is_demo,
    b.active !== undefined ? (b.active ? 1 : 0) : existing.active,
    id
  );
  res.json({ ok: true });
});

app.delete('/api/admin/shipping-zones/:id', requireAdmin, (req, res) => {
  const id = Number(req.params.id);
  db.prepare('DELETE FROM shipping_zones WHERE id = ?').run(id);
  res.json({ ok: true });
});

app.put('/api/admin/settings', requireAdmin, (req, res) => {
  const allowedKeys = new Set([
    'business_name',
    'address',
    'hours',
    'phone',
    'whatsapp_number',
    'facebook_url',
    'instagram_url',
    'logo_url',
    'inventory_sync_mode',
    'delivery_headline',
    'payment_headline',
    'privacy_policy',
    'terms_conditions',
  ]);
  const upsert = db.prepare(
    `INSERT INTO site_settings (key, value, updated_at) VALUES (?, ?, datetime('now'))
     ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`
  );
  for (const [k, v] of Object.entries(req.body || {})) {
    if (allowedKeys.has(k)) {
      upsert.run(k, String(v ?? '').trim());
    }
  }
  res.json({ ok: true, settings: getSettingsObject() });
});

// Serve built frontend in production
const DIST_DIR = path.join(ROOT_DIR, 'dist');
if (process.env.NODE_ENV === 'production' && fs.existsSync(DIST_DIR)) {
  app.use(express.static(DIST_DIR));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(DIST_DIR, 'index.html'));
  });
}

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Papelería Gladymar S.A.S. API escuchando en http://localhost:${PORT}`);
});
