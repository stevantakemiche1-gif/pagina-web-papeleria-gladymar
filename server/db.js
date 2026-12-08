import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'gladymar.sqlite');
export const db = new DatabaseSync(DB_PATH);

db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

export function initDatabase() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      slug TEXT NOT NULL UNIQUE,
      description TEXT DEFAULT '',
      sort_order INTEGER DEFAULT 0,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sku TEXT UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      category_id INTEGER NOT NULL,
      description TEXT DEFAULT '',
      image_url TEXT DEFAULT '',
      retail_price INTEGER NOT NULL DEFAULT 0,
      wholesale_price INTEGER NOT NULL DEFAULT 0,
      wholesale_min_qty INTEGER NOT NULL DEFAULT 6,
      stock_qty INTEGER NOT NULL DEFAULT 0,
      is_available INTEGER NOT NULL DEFAULT 1,
      is_demo INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id)
    );

    CREATE TABLE IF NOT EXISTS shipping_zones (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      fee INTEGER NOT NULL DEFAULT 0,
      estimated_time TEXT DEFAULT 'Por confirmar según zona',
      is_demo INTEGER NOT NULL DEFAULT 1,
      active INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      reference_code TEXT NOT NULL UNIQUE,
      quote_type TEXT NOT NULL DEFAULT 'lista_escolar',
      customer_name TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      contact_email TEXT DEFAULT '',
      notes TEXT DEFAULT '',
      attachment_filename TEXT DEFAULT '',
      attachment_original_name TEXT DEFAULT '',
      attachment_mime TEXT DEFAULT '',
      attachment_size INTEGER DEFAULT 0,
      status TEXT NOT NULL DEFAULT 'nueva',
      admin_notes TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_code TEXT NOT NULL UNIQUE,
      pricing_mode TEXT NOT NULL DEFAULT 'detal',
      delivery_method TEXT NOT NULL DEFAULT 'recogida',
      shipping_zone_id INTEGER,
      shipping_zone_name TEXT DEFAULT '',
      shipping_fee INTEGER NOT NULL DEFAULT 0,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT DEFAULT '',
      delivery_address TEXT DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'contraentrega',
      payment_status TEXT NOT NULL DEFAULT 'pendiente_integracion',
      subtotal INTEGER NOT NULL DEFAULT 0,
      total INTEGER NOT NULL DEFAULT 0,
      notes TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'pendiente',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (shipping_zone_id) REFERENCES shipping_zones(id)
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      quantity INTEGER NOT NULL,
      unit_price INTEGER NOT NULL,
      pricing_tier TEXT NOT NULL DEFAULT 'detal',
      line_total INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS help_articles (
      slug TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      summary TEXT NOT NULL DEFAULT '',
      body TEXT NOT NULL DEFAULT '',
      cta_label TEXT NOT NULL DEFAULT 'Ver más',
      is_configured INTEGER NOT NULL DEFAULT 0,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS site_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      full_name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      active INTEGER NOT NULL DEFAULT 1,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );
  `);

  seedInitialData();
}

function seedInitialData() {
  const catCount = db.prepare('SELECT COUNT(*) as count FROM categories').get().count;
  if (catCount === 0) {
    const insertCat = db.prepare(
      'INSERT INTO categories (name, slug, description, sort_order, active) VALUES (?, ?, ?, ?, 1)'
    );
    const categories = [
      ['Escolar', 'escolar', 'Útiles escolares, cuadernos, morrales y listas completas.', 1],
      ['Oficina', 'oficina', 'Papelería corporativa, archivo, escritura y suministros.', 2],
      ['Arte', 'arte', 'Colores, pinturas, pinceles, lienzos y manualidades.', 3],
      ['Piñatería', 'pinateria', 'Decoración, globos, detalles y artículos para celebraciones.', 4],
      ['Tecnología y Hogar', 'tecnologia-hogar', 'Accesorios de escritorio, periféricos y organización del hogar.', 5],
      ['Bonos ComfaOriente', 'bonos-comfaoriente', 'Productos y orientación para compras con Bono ComfaOriente.', 6],
    ];
    for (const c of categories) {
      insertCat.run(...c);
    }
  }

  const prodCount = db.prepare('SELECT COUNT(*) as count FROM products').get().count;
  if (prodCount === 0) {
    const getCatId = (slug) =>
      db.prepare('SELECT id FROM categories WHERE slug = ?').get(slug)?.id ?? 1;

    const insertProd = db.prepare(`
      INSERT INTO products (
        sku, name, slug, category_id, description, image_url,
        retail_price, wholesale_price, wholesale_min_qty,
        stock_qty, is_available, is_demo, active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
    `);

    const demoProducts = [
      [
        'DEMO-CUA-001',
        'Cuaderno',
        'cuaderno-cosido-demo',
        getCatId('escolar'),
        'Cuaderno cosido de pasta resistente con hojas rayadas de alta blancura. Producto de demostración para catálogo.',
        '/images/cuaderno.jpg',
        4800,
        4100,
        12,
        120,
        1,
      ],
      [
        'DEMO-MOR-002',
        'Morral',
        'morral-escolar-demo',
        getCatId('escolar'),
        'Morral ergonómico con múltiples compartimentos, correas acolchadas y tela resistente para colegio u oficina. Producto de demostración.',
        '/images/morral.jpg',
        149900,
        129000,
        3,
        28,
        1,
      ],
      [
        'DEMO-COL-003',
        'Colores',
        'caja-colores-24-demo',
        getCatId('arte'),
        'Caja de 24 lápices de colores de mina suave y pigmentación intensa, ideales para actividades escolares y artísticas. Producto de demostración.',
        '/images/colores.jpg',
        12500,
        10500,
        6,
        85,
        1,
      ],
      [
        'DEMO-KIT-004',
        'Kit Ejecutivo de Oficina',
        'kit-ejecutivo-oficina-demo',
        getCatId('oficina'),
        'Set práctico de escritorio con bolígrafos en gel, resaltadores, grapadora compacta, notas adhesivas y clips. Producto de ejemplo.',
        '/images/kit-oficina.jpg',
        28900,
        24500,
        6,
        42,
        1,
      ],
    ];

    for (const p of demoProducts) {
      insertProd.run(...p);
    }
  }

  const zoneCount = db.prepare('SELECT COUNT(*) as count FROM shipping_zones').get().count;
  if (zoneCount === 0) {
    const insertZone = db.prepare(
      'INSERT INTO shipping_zones (name, fee, estimated_time, is_demo, active) VALUES (?, ?, ?, 1, 1)'
    );
    const zones = [
      ['Centro de Cúcuta', 6000, 'Mismo día hábil (tarifa de demostración)'],
      ['Norte / Este / Sur de Cúcuta', 8000, 'Mismo día o siguiente día hábil (tarifa de demostración)'],
      ['Los Patios y Villa del Rosario', 10000, '1 día hábil (tarifa de demostración)'],
    ];
    for (const z of zones) {
      insertZone.run(...z);
    }
  }

  const helpCount = db.prepare('SELECT COUNT(*) as count FROM help_articles').get().count;
  if (helpCount === 0) {
    const insertHelp = db.prepare(
      'INSERT INTO help_articles (slug, title, summary, body, cta_label, is_configured) VALUES (?, ?, ?, ?, ?, 0)'
    );
    const articles = [
      [
        'bono-comfaoriente',
        'Guía Bono ComfaOriente',
        'Información general, requisitos vigentes y procedimiento para redimir tu bono en Papelería Gladymar S.A.S.',
        [
          '## Información general',
          'Este espacio está preparado para publicar la información oficial sobre la redención del Bono ComfaOriente en Papelería Gladymar S.A.S. (Calle 8 # 7-58, Cúcuta).',
          '',
          '## Requisitos del bono (Por configurar)',
          '- El administrador aún no ha publicado los requisitos oficiales vigentes del bono.',
          '- Para evitar información desactualizada, estos requisitos se editan directamente desde el Panel Administrativo → Centro de Ayuda y Bonos.',
          '',
          '## Procedimiento para utilizar el bono (Por configurar)',
          '1. Paso 1: Pendiente de configuración oficial por el administrador.',
          '2. Paso 2: Pendiente de configuración oficial por el administrador.',
          '3. Paso 3: Pendiente de configuración oficial por el administrador.',
        ].join('\n'),
        'Consultar información',
      ],
      [
        'garantias-envios',
        'Políticas de Garantías y Envíos',
        'Condiciones de garantía, cambios, devoluciones y tiempos de entrega en Cúcuta y área metropolitana.',
        [
          '## Condiciones de garantía (Por configurar)',
          'Este espacio está listo para que el administrador publique las condiciones oficiales de garantía por categoría de producto.',
          '',
          '## Cambios y devoluciones (Por configurar)',
          'Configure aquí los plazos, requisitos de factura y condiciones del empaque para cambios o devoluciones.',
          '',
          '## Políticas de entrega (Por configurar)',
          '- Recogida en tienda: Calle 8 # 7-58, Cúcuta — sin hacer fila una vez confirmado el pedido.',
          '- Envíos a domicilio: Tarifas por zona administrables desde el Panel Administrativo.',
        ].join('\n'),
        'Ver políticas',
      ],
      [
        'club-clientes',
        'Club de Clientes Frecuentes',
        'Conoce los beneficios del programa de fidelización y cómo participar en tus compras escolares y empresariales.',
        [
          '## Beneficios del programa (Por configurar)',
          'El administrador puede definir aquí los descuentos, acumulación de puntos o beneficios exclusivos para clientes frecuentes.',
          '',
          '## ¿Cómo participar? (Por configurar)',
          'Publique aquí los pasos de inscripción y las condiciones de participación del Club de Clientes Frecuentes de Papelería Gladymar S.A.S.',
        ].join('\n'),
        'Conocer beneficios',
      ],
    ];

    for (const a of articles) {
      insertHelp.run(...a);
    }
  }

  const settingCount = db.prepare('SELECT COUNT(*) as count FROM site_settings').get().count;
  if (settingCount === 0) {
    const insertSetting = db.prepare('INSERT INTO site_settings (key, value) VALUES (?, ?)');
    const defaults = [
      ['business_name', 'Papelería Gladymar S.A.S.'],
      ['address', 'Calle 8 # 7-58, Cúcuta, Colombia'],
      ['hours', ''],
      ['phone', ''],
      ['whatsapp_number', ''],
      ['facebook_url', ''],
      ['instagram_url', ''],
      ['logo_url', ''],
      ['inventory_sync_mode', 'demo'],
      [
        'privacy_policy',
        'Política de Privacidad y Tratamiento de Datos Personales (Ley 1581 de 2012): Contenido pendiente de configuración oficial por el administrador de Papelería Gladymar S.A.S. Los datos recolectados en cotizaciones y pedidos se utilizan exclusivamente para gestionar solicitudes comerciales.',
      ],
      [
        'terms_conditions',
        'Términos y Condiciones de Uso: Contenido pendiente de configuración oficial por el administrador de Papelería Gladymar S.A.S. Los precios marcados como demostración no constituyen una oferta comercial vinculante hasta la activación del catálogo oficial.',
      ],
    ];
    for (const [k, v] of defaults) {
      insertSetting.run(k, v);
    }
  }
}

export function getSettingsObject() {
  const rows = db.prepare('SELECT key, value FROM site_settings').all();
  const obj = {};
  for (const row of rows) {
    obj[row.key] = row.value;
  }
  return obj;
}
