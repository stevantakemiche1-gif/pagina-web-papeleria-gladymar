# Tienda Virtual — Papelería Gladymar S.A.S.

Aplicación web full-stack (React + Vite + Node.js/Express + SQLite) para **Papelería Gladymar S.A.S.** ubicada en **Calle 8 # 7-58, Cúcuta, Colombia**.

## Funcionalidades implementadas

- **Encabezado comercial responsive**: Logotipo configurable, selector destacado **DETAL** / **MAYORISTA (Sin RUT)**, buscador dinámico, contador de carrito y navegación por 6 categorías (*Escolar, Oficina, Arte, Piñatería, Tecnología y Hogar, Bonos ComfaOriente*).
- **Banner principal y Cotizador rápido**: Mensaje oficial *«Precios reales, stock en vivo y recogida sin fila»*, formulario de cotización de listas escolares y empresariales con carga validada de imágenes (JPG/PNG/WEBP) y PDF (máx. 10 MB), confirmación con código de radicado, **sin exigir RUT ni cédula**, y botón independiente **REQUISITOS BONO COMFAORIENTE**.
- **Catálogo visual con transparencia de demostración**: 4 productos iniciales de demostración (*Cuaderno $4.800 COP, Morral $149.900 COP, Colores $12.500 COP, Kit Ejecutivo de Oficina $28.900 COP*), etiqueta verde `DISPONIBLE`, precios al detal y mayorista con cantidad mínima, selector de cantidad y aviso claro de datos de demostración mientras no exista conexión de inventario en vivo.
- **Carrito de compras persistente**: Guardado en `localStorage`, cálculo automático de subtotales y totales, diferenciación Detal/Mayorista, selección de recogida en tienda ($0) o domicilio con tarifa por zona visible antes de confirmar, y registro de pedido en base de datos sin simular cobros en línea.
- **Entrega rápida, métodos de pago y Centro de Ayuda**: Tarjetas de Recogida rápida en tienda y Domicilio, métodos de pago (Nequi, Daviplata, PSE, Tarjetas, Contraentrega) y 3 tarjetas editables del Centro de Ayuda (*Guía Bono ComfaOriente*, *Políticas de Garantías y Envíos*, *Club de Clientes Frecuentes*).
- **Botón flotante de WhatsApp**: Menú rápido con 5 opciones sin exigir cédula ni RUT, conectado únicamente al número oficial configurado por el administrador.
- **Panel Administrativo autenticado (`#admin`)**: Autenticación por sesiones HTTP-only con hash `scrypt` (sin credenciales expuestas en el frontend), gestión de productos, precios detal/mayorista, inventario, cotizaciones con descarga de adjuntos, pedidos, artículos del Centro de Ayuda, zonas de envío y configuración de contacto.

## Puesta en marcha

```bash
npm install
npm run dev
```

- Frontend (Vite): `http://localhost:5173`
- Backend API (Express + SQLite): `http://localhost:3001`

Para producción:

```bash
npm run build
npm start
```

### Primer acceso al Panel Administrativo

No existen contraseñas quemadas en el código del frontend. Al abrir **Panel Administrativo** (enlace en el pie de página o `#admin`) por primera vez, el sistema permite crear la cuenta del administrador directamente (o definir `ADMIN_EMAIL` y `ADMIN_PASSWORD` en `.env` antes del primer arranque).

## Base de datos SQLite (`server/data/gladymar.sqlite`)

Tablas creadas automáticamente al iniciar el servidor:
`categories`, `products`, `shipping_zones`, `quotes`, `orders`, `order_items`, `help_articles`, `site_settings`, `users`, `sessions`.

## Integraciones pendientes para producción

1. **Sincronización de inventario en vivo (POS / ERP)**:
   - Actualmente `inventory_sync_mode` inicia en `demo`.
   - Para activar stock real en vivo, conectar el webhook o servicio de sincronización del POS/ERP de Papelería Gladymar contra los endpoints de `products` (`stock_qty`, `is_available`) y cambiar el modo en **Panel Administrativo → Configuración y Contacto**.
2. **Pasarelas de pago colombianas (Nequi, Daviplata, PSE, Tarjetas)**:
   - Los pedidos en línea se registran en estado `pendiente_pasarela_oficial` sin simular pagos aprobados.
   - Para activar cobros reales, integrar las credenciales oficiales de **Wompi**, **PayU** o **ePayco** (llave pública, llave privada y webhook de confirmación de firma) en el endpoint `POST /api/orders`.
3. **WhatsApp oficial y redes sociales**:
   - Configurar el número oficial de WhatsApp, teléfono, horarios, Facebook e Instagram desde **Panel Administrativo → Configuración y Contacto**.
4. **Requisitos oficiales del Bono ComfaOriente y políticas legales**:
   - Publicar el texto oficial vigente desde **Panel Administrativo → Centro de Ayuda y Bonos** y **Configuración y Contacto**.