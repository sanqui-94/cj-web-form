# Radio Taxi Ciudad Jardín — Landing

Landing de una sola página para pedir taxi en Cochabamba. El cliente llena un
formulario y el pedido se envía a la central por WhatsApp con un formato fijo.

Implementación basada en el diseño hi-fi "Opción B" (brand split + formulario)
exportado desde Claude Design. Reescrito como sitio estático sin dependencias de
runtime (sin React/Babel), lo que lo hace liviano y fácil de mantener.

## Estructura

| Archivo            | Rol                                                      |
| ------------------ | -------------------------------------------------------- |
| `index.html`       | Marcado: panel de marca azul + formulario + preview.     |
| `styles.css`       | Tokens de marca, layout en grid, responsive.             |
| `app.js`           | Validación, preview en vivo y envío a WhatsApp.          |
| `assets/`          | Logos (`logo-color.png`, `logo-white.png`).              |

Las fuentes (Archivo Black + Manrope) se cargan desde Google Fonts.

## Comportamiento

- **Campos:** nombre, origen, destino, ¿cuándo? (Ahora / Programar), detalles
  (opcional) y celular de contacto.
- **Validación inline** en español; el botón no envía hasta que los campos
  obligatorios estén completos (celular: 8 dígitos).
- **Preview en vivo** del mensaje que recibe la central, con botón **Copiar**.
- **Envío:** abre `https://api.whatsapp.com/send?phone=59169471499` con el
  mensaje preformateado:

  ```
  🚖 NUEVA SOLICITUD DE TAXI
  👤 Cliente: …
  📍 Origen: …
  🏁 Destino: …
  📝 Detalles: …        (o "—" si está vacío)
  🕐 Hora: <fecha en español> (Bolivia)
  📱 Contacto: +591…
  ```

## Configuración

- **Número del operador (WhatsApp):** `OPERATOR_PHONE` en [`app.js`](app.js).
- **Teléfono de la central:** enlace `tel:` y texto en `.lp-call` dentro de
  [`index.html`](index.html) (actual: `4241111`).
- **Redes sociales:** enlaces en el bloque `.lp-social` de `index.html`
  (Facebook · Instagram · WhatsApp).

## Desarrollo

Es estático, así que cualquier servidor sirve. Por ejemplo:

```bash
python3 -m http.server 4321
# http://localhost:4321
```

## Pruebas

Las pruebas manejan la landing real (`index.html`) en un navegador con
[Playwright](https://playwright.dev). No hace falta build ni tocar `app.js`:
el config levanta un servidor estático con Python y corre los casos.

```bash
pnpm install            # una sola vez
pnpm run test:install   # baja el navegador Chromium (una sola vez)
pnpm test               # corre toda la suite
pnpm run test:ui        # modo interactivo (watch + time-travel)
pnpm run test:report    # abre el último reporte HTML
```

| Archivo                     | Rol                                                          |
| --------------------------- | ----------------------------------------------------------- |
| `playwright.config.js`      | Sirve la carpeta y define navegador, locale y zona horaria. |
| `tests/taxi-form.pom.js`    | **Page Object** reutilizable: rellenar, enviar, leer preview y el link de WhatsApp. |
| `tests/taxi-form.spec.js`   | Casos de comportamiento (validación, preview, envío, copiar).|

### Cómo agregar un caso

Todo caso arranca igual; extendé desde el Page Object:

```js
const { test, expect } = require('@playwright/test');
const { TaxiForm } = require('./taxi-form.pom');

test('mi nuevo caso', async ({ page }) => {
  const form = new TaxiForm(page);
  await form.goto();
  await form.fill(TaxiForm.validOrder({ destino: 'Cristo de la Concordia' }));
  await form.clickSubmit();

  const wa = await form.openedWhatsApp();      // { phone, message }
  expect(wa.message).toContain('Cristo de la Concordia');
});
```

El envío **no** abre WhatsApp de verdad: el Page Object intercepta
`window.open` antes de que cargue la app y guarda la URL para inspeccionarla.
Si cambia `OPERATOR_PHONE` en `app.js`, actualizá la constante en
`tests/taxi-form.pom.js`.

## Despliegue (Hostinger / WordPress)

Subí los archivos (`index.html`, `styles.css`, `app.js`, `assets/`) a una
carpeta dentro de `public_html/`, por ejemplo `pedir/`. La landing queda en
`https://tudominio.com/pedir/`. Enlazá ahí el botón "Pedir taxi" del menú.
