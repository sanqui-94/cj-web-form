// Behavioural tests for the service request form.
// Each case reads like the user story it protects. To add coverage, follow the
// same shape: `const form = new TaxiForm(page); await form.goto(); ...`.
// Message format: header line + one value per line, no emojis, no labels.
const { test, expect } = require('@playwright/test');
const { TaxiForm, OPERATOR_PHONE, MENSAJERIA_PHONE } = require('./taxi-form.pom');

test.beforeEach(async ({ page }) => {
  // Surface app-level JS errors as test failures.
  page.on('pageerror', (err) => { throw err; });
});

test.describe('Carga inicial', () => {
  test('muestra el preview con placeholders y no envía nada', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();

    const preview = await form.previewText();
    expect(preview).toContain('NUEVA SOLICITUD DE TAXI');
    expect(preview).toContain('Tu nombre');   // cliente placeholder
    expect(preview).toContain('+591');         // contacto placeholder

    expect(await form.lastOpenedUrl()).toBeNull();
  });

  test('arranca en el tab "Pedir Móvil" con las cuatro pestañas', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();

    await expect(form.tabs).toHaveCount(4);
    await expect(page.locator('.lp-tab[data-service="movil"]')).toHaveClass(/is-on/);
  });
});

test.describe('Validación', () => {
  test('al enviar vacío marca los campos obligatorios y no abre WhatsApp', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.clickSubmit();

    expect(await form.errorText('cliente')).toBe('Ingresá tu nombre');
    expect(await form.errorText('origen')).toBe('Decinos de dónde te recogemos');
    expect(await form.errorText('destino')).toBe('¿A dónde vas?');
    expect(await form.errorText('contacto')).toBe('Necesitamos un celular de contacto');

    expect(await form.lastOpenedUrl()).toBeNull();
  });

  test('celular con menos de 8 dígitos es inválido y deshabilita el envío', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder({ contacto: '700' }));
    await form.f.contacto.blur(); // leaving the field marks it touched

    // The blur surfaces the error and the CTA locks.
    expect(await form.errorText('contacto')).toBe('El número debe tener 8 dígitos');
    await expect(form.submit).toBeDisabled();
    expect(await form.lastOpenedUrl()).toBeNull();
  });

  test('el detalle es opcional y no bloquea el envío', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder({ detalles: '' }));
    await form.clickSubmit();

    expect(await form.openedWhatsApp()).not.toBeNull();
  });
});

test.describe('Preview en vivo', () => {
  test('refleja lo que se escribe', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill({ cliente: 'María López', destino: 'Terminal de buses' });

    const preview = await form.previewText();
    expect(preview).toContain('María López');
    expect(preview).toContain('Terminal de buses');
  });
});

test.describe('Envío por WhatsApp', () => {
  test('arma el deep link con el número del operador y el mensaje completo', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder());
    await form.clickSubmit();

    const wa = await form.openedWhatsApp();
    expect(wa).not.toBeNull();
    expect(wa.phone).toBe(OPERATOR_PHONE);

    // Structural, date-independent assertions on the message body (no emojis/labels).
    expect(wa.message).toContain('NUEVA SOLICITUD DE TAXI');
    expect(wa.message).toContain('Juan Pérez');
    expect(wa.message).toContain('Av. Heroínas esq. Baptista, frente al Banco Nacional');
    expect(wa.message).toContain('Aeropuerto Jorge Wilstermann');
    expect(wa.message).toContain('Móvil Estándar'); // tipo de vehículo (default)
    expect(wa.message).toContain('2 pasajeros con equipaje de mano');
    expect(wa.message).toContain('(Bolivia)'); // hora
    expect(wa.message).toContain('+59170012345');
  });

  test('normaliza el celular a formato +591XXXXXXXX', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder({ contacto: '+591 7 001 2345' }));
    await form.clickSubmit();

    const wa = await form.openedWhatsApp();
    expect(wa.message).toContain('+59170012345');
  });

  test('el botón confirma "¡Pedido enviado!" tras enviar', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder());
    await form.clickSubmit();

    await expect(form.submit).toContainText('¡Pedido enviado!');
    await expect(form.submit).toHaveClass(/is-sent/);
  });
});

test.describe('Tabs de servicio', () => {
  test('Mensajería usa su propio número de WhatsApp', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.selectService('mensajeria');

    // Fill the mensajería fields (different keys than the taxi form).
    await page.locator('#f-cliente').fill('Juan Pérez');
    await page.locator('#f-recojo').fill('Oficina centro, calle Jordán');
    await page.locator('#f-entrega').fill('Zona norte, av. América');
    await page.locator('#f-envio').fill('Sobre con documentos');
    await page.locator('#f-contacto').fill('70012345');
    await form.clickSubmit();

    const wa = await form.openedWhatsApp();
    expect(wa).not.toBeNull();
    expect(wa.phone).toBe(MENSAJERIA_PHONE);
    expect(wa.message).toContain('NUEVA SOLICITUD DE MENSAJERÍA');
    expect(wa.message).toContain('Sobre con documentos');
  });

  test('Auxilio Mecánico no muestra selector de tiempo y usa el número central', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.selectService('auxilio');

    await expect(page.locator('.lp-when')).toHaveCount(0);

    await page.locator('#f-cliente').fill('Juan Pérez');
    await page.locator('#f-ubicacion').fill('Av. Blanco Galindo km 4');
    await page.locator('#f-vehiculo').fill('Toyota Corolla blanco, placa 1234ABC');
    await page.locator('#f-contacto').fill('70012345');
    await form.clickSubmit();

    const wa = await form.openedWhatsApp();
    expect(wa).not.toBeNull();
    expect(wa.phone).toBe(OPERATOR_PHONE);
    expect(wa.message).toContain('NUEVA SOLICITUD DE AUXILIO MECÁNICO');
    expect(wa.message).toContain('Pasar corriente'); // tipo de servicio (default)
  });
});

test.describe('Selector ¿Cuándo?', () => {
  test('"Programar" revela el selector de fecha y hora', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await expect(form.f.schedule).toBeHidden();

    await form.chooseSchedule();
    await expect(form.f.schedule).toBeVisible();
    await expect(form.whenSchedule).toHaveClass(/is-on/);
  });

  test('con "Ahora" el mensaje dice "ahora (<fecha>)"; programado lleva la fecha sola', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();

    expect(await form.previewText()).toMatch(/ahora \(.+\(Bolivia\)\)/);

    await form.fill(TaxiForm.validOrder());
    await form.clickSubmit();
    const wa = await form.openedWhatsApp();
    expect(wa.message).toMatch(/ahora \(.+\(Bolivia\)\)/);

    await form.chooseSchedule();
    const preview = await form.previewText();
    expect(preview).not.toContain('ahora (');
    expect(preview).toContain('(Bolivia)');
  });
});

test.describe('Limpiar formulario', () => {
  test('vacía los campos y restaura el preview con placeholders', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder());
    await form.clear.click();

    await expect(form.f.cliente).toHaveValue('');
    await expect(form.f.origen).toHaveValue('');
    const preview = await form.previewText();
    expect(preview).not.toContain('Juan Pérez');
    expect(preview).toContain('Tu nombre'); // placeholder de vuelta

    expect(await form.lastOpenedUrl()).toBeNull(); // limpiar no envía nada
  });
});

test.describe('Copiar', () => {
  test('copia el mensaje al portapapeles y confirma', async ({ page }) => {
    const form = new TaxiForm(page);
    await form.goto();
    await form.fill(TaxiForm.validOrder());
    await form.copy.click();

    await expect(form.copy).toHaveText('¡Copiado!');

    const clip = await page.evaluate(() => navigator.clipboard.readText());
    expect(clip).toContain('Juan Pérez');
    expect(clip).toContain('+59170012345');
  });
});
