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

## Despliegue (Hostinger / WordPress)

Subí los archivos (`index.html`, `styles.css`, `app.js`, `assets/`) a una
carpeta dentro de `public_html/`, por ejemplo `pedir/`. La landing queda en
`https://tudominio.com/pedir/`. Enlazá ahí el botón "Pedir taxi" del menú.
