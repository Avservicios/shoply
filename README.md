# Shoply — la lista va con vos

App compartida de lista de compras para el hogar: lista por categorías, salida de compras con presupuesto y comparación de precios por comercio, gasto mensual, y ajustes de categorías/comercios/presupuesto. Sincroniza en tiempo real entre los miembros de la casa vía Supabase, con cola offline en `localStorage` para cuando no hay señal.

Implementada a partir del prototipo de Claude Design ("App de compras del hogar"), como una app real en React + Vite.

## Poner en marcha

```bash
npm install
npm run dev
```

Abre la URL que imprime Vite (por defecto `http://localhost:5173/shoply/`).

## Publicación

La app está en https://avservicios.github.io/shoply/ (GitHub Pages, rama `gh-pages`, que contiene el resultado de `npm run build`). Para instalarla: en Android, Chrome → "Instalar app"; en iPhone, Safari → Compartir → "Agregar a inicio".

El modo sin conexión (service worker) solo se activa en el build de producción, no en `npm run dev`. Para probarlo: `npm run build && npm run preview`.

## Configurar Supabase (una sola vez)

La app ya viene apuntando a un proyecto Supabase (URL + anon key en [src/db.js](src/db.js)), pero el esquema de base de datos hay que aplicarlo manualmente:

1. Abrí el **SQL Editor** de tu proyecto en [supabase.com/dashboard](https://supabase.com/dashboard).
2. Pegá y ejecutá el contenido completo de [supabase/schema.sql](supabase/schema.sql). Crea las tablas, las vistas, las funciones (`crear_hogar`, `cerrar_compra`) y las políticas de RLS que la app necesita. Después, pegá y ejecutá [supabase/comunidad.sql](supabase/comunidad.sql) (precios compartidos entre casas; si no se corre, la app funciona igual y esa sección no aparece) y [supabase/comunidad2.sql](supabase/comunidad2.sql) (precios raros y dónde conviene comprar la lista). Por último, [supabase/resenas_puntos.sql](supabase/resenas_puntos.sql) (reseñas de comercios y puntos por compras; si no se corre, esas partes no aparecen) y [supabase/panel_comercios.sql](supabase/panel_comercios.sql) (panel para comercios: precios, ofertas, descuentos por puntos, envíos a domicilio, datos y respuestas a reseñas; al principio del archivo explica cómo nombrar a quien aprueba los pedidos). Si tu base es anterior a diciembre de 2026, corré también [supabase/arreglos.sql](supabase/arreglos.sql): permite quitar comercios que ya tienen compras y corrige la fecha de las que se cerraron después de las 21.
3. En **Authentication → Providers**, confirmá que **Email** esté habilitado. Si tu proyecto tiene activada la confirmación por email, cada cuenta nueva va a necesitar click en el mail de confirmación antes de poder entrar — podés desactivar esa confirmación en **Authentication → Sign In / Providers → Email** mientras probás.
4. En **Authentication → URL Configuration**, poné el **Site URL** en `https://avservicios.github.io/shoply/` (y agregalo también a **Redirect URLs**, junto con `http://localhost:5173/shoply/` si desarrollás en local). Si el proyecto de Supabase ya lo tenías usando para otra app, los links de los mails (confirmación, recuperar contraseña) van a mandar a esa otra URL en vez de acá — este paso es necesario para que "¿Olvidaste tu contraseña?" funcione.
5. En **Database → Replication**, confirmá que `lista_items`, `categorias`, `comercios`, `compras` y `hogares` estén agregadas a la publicación `supabase_realtime` (el script ya lo hace, pero es el lugar para verificarlo).

Sin el paso 2, la pantalla de "Crear cuenta" va a fallar al llamar a `crear_hogar`.

### Actualización: invitar a un miembro

Si ya habías corrido el esquema antes de que existiera "Sumar a alguien" en Ajustes, **no vuelvas a pegar el archivo entero** (las tablas que ya existen van a tirar error). Corré solo el bloque nuevo: la sección `-- ─────────────── Invitar a un miembro nuevo ───────────────` de [supabase/schema.sql](supabase/schema.sql) (tabla `invitaciones` + funciones `crear_invitacion`/`aceptar_invitacion`), pegada sola en el SQL Editor.

## Cómo está armado

- `src/App.jsx` — todo el estado y la lógica de la app (carga de datos, altas/bajas, presupuesto, cola offline), portados del `Component` del prototipo.
- `src/db.js` — capa de datos Supabase (auth, lectura/escritura, realtime, geolocalización).
- `src/components/` — las pantallas (Lista, Comprando, Gasto, Ajustes) y las hojas (elegir comercio, cargar precio, comparar precios, agregar insumo, escanear) como componentes de presentación.
- `src/components/ShoplyMark.jsx` — el logo (ícono + wordmark + tagline), como SVG inline; se usa en las pantallas de login/recuperar contraseña.
- `src/assets/brand/` — los SVG originales del logo (ícono con fondo, ícono transparente, logo horizontal), y de ahí se generaron los PNG de `public/` (favicon, manifest, apple-touch-icon).
- `src/lib/format.js` — formateo de moneda, iniciales y fecha compartidos entre pantallas.

## Notas

- **Escaneo de código de barras**: usa la cámara real (`zxing-wasm` y, donde existe, el `BarcodeDetector` del celular, cargada en un chunk aparte solo cuando se abre "Escanear" — no infla el bundle principal). Si el código está en la tabla compartida `productos` lo completa solo; si no, lo busca en Precios Claros y Open Food Facts (`src/lib/catalogos.js`; datos de Open Food Facts bajo licencia ODbL); si tampoco está, deja poner el nombre a mano y lo guarda para la próxima vez (`db.buscarProducto`/`altaProducto`). Pide permiso de cámara la primera vez; si lo rechazás, muestra un aviso en vez de romper el flujo.
- **Dónde conviene**: compara lo que falta comprar en los comercios cercanos (1, 3, 10 o 30 km; los precios de otras casas, hasta 10 km). Junta en el celular (`src/lib/conviene.js`) los precios que los supermercados informan a Precios Claros, los de otras casas (`mejores_precios`) y los propios de los últimos 30 días. A Precios Claros solo viajan la zona redondeada y los códigos de barras. No es una API documentada: si falla, se compara con el resto.
- **Invitar a un miembro**: "Sumar a alguien" en Ajustes genera un link (`?invite=código`) y lo copia al portapapeles. Quien lo abre —tenga cuenta o no— queda sumado a la misma casa apenas entra o se registra. Ver "Actualización: invitar a un miembro" arriba para el paso de SQL.
- **Comprar de nuevo**: en la pantalla Lista, sugiere insumos que ya compraron antes y no están en la lista actual, ordenados por cuántas veces los compraron — no es una lista fija.
- **Sin conexión**: además de encolar cambios (`localStorage`, cuando no hay señal), un service worker (`vite-plugin-pwa`) precachea la app entera, así abre incluso sin conexión desde el arranque, no solo mientras está guardando.
- "¿Olvidaste tu contraseña?" en el login manda un mail de recuperación (`enviarRecuperacion` en `db.js`); al volver del link, la app detecta el evento `PASSWORD_RECOVERY` de Supabase y muestra una pantalla para elegir contraseña nueva. Depende de que el **Site URL** esté bien configurado (ver paso 4 de arriba).
- **Envíos a domicilio**: los hace cada comercio con su gente. En su panel pone el precio y hasta cuántos kilómetros llega, y recibe los pedidos; la casa elige qué pedir de su lista y sigue el estado. Se paga al recibir: por Shoply no pasa plata. El comercio ve solo ese pedido, la dirección y el teléfono, que se borran cuando termina (`pedidos_envio`, disparador `pedido_terminado`). Con la app abierta, los pedidos se vuelven a mirar cada 30 segundos. Cuando el comercio marca que lo entregó, la base tacha lo pedido de la lista y crea la compra de la casa, con el envío incluido (disparador `pedido_entregado`): entra en Gasto y suma puntos a quien pidió. Si no llegó, "No me llegó" lo deshace (`no_llego_envio`).
- **Avisos en el celular** (Web Push): cada persona los prende en su celular, desde un pedido o desde "Envíos" en Mi comercio. Llegan con la app cerrada: al comercio, cuando entra o se cancela un pedido; a la casa, cuando lo aceptan, sale o no pueden. No llevan dirección, teléfono ni productos, y viajan cifrados. En iPhone hay que agregar Shoply a inicio antes.
  - La base los anota (`avisos_cola`) y los manda la función `supabase/functions/avisar`, que la app despierta después de cada movimiento. Se instala en Supabase, Edge Functions, con el nombre `avisar`, después de correr `panel_comercios.sql`. No hay claves para copiar: las crea sola la primera vez y quedan en `avisos_claves`, que solo lee el servidor. Si se borran, hay que volver a prender los avisos en cada celular.
  - Sin la función instalada, los pedidos andan igual, sin avisos.
- **Idiomas**: español, inglés y portugués. Los textos se escriben en español dentro de `tr('…')` (`src/lib/idioma.js`) y las traducciones están en `src/lib/idiomas/`; si falta una, se ve en español. Se elige en Ajustes y vale para ese teléfono.
- **Moneda**: es de la casa (`hogares.moneda`). Una casa nueva toma la del lugar. Al cambiarla no se convierten los importes. Los precios compartidos solo se comparan con los de casas y comercios de la misma moneda, y Precios Claros se consulta solo con pesos argentinos.

## Página web

La carpeta `web/` es la página que presenta Shoply: HTML sin librerías, una versión por idioma. `npm run build` la arma junto con la app y queda en `/shoply/web/` (`en/` y `pt/` para los otros idiomas). Los textos están en `web/textos.js`, la estructura en `web/pagina.js` y las capturas en `web/img/`. Si una función cambia, hay que actualizar el texto y la captura.

## Muestra

`npm run muestra` compila en `dist-muestra` la misma app con datos inventados y los bocetos de lo que viene (`src/muestra`). La app publicada no los incluye.
