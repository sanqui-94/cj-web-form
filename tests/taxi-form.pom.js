// Page Object for the taxi order form.
// This is the reusable surface every test builds on: fill fields, read the
// live preview, submit, and inspect the WhatsApp URL the form would open —
// without a real browser popup or navigation escaping the test.
const { expect } = require("@playwright/test");

const OPERATOR_PHONE = "59178321111"; // taxi / auxilio / fletes — must match app.js
const MENSAJERIA_PHONE = "59169421110"; // mensajería tab has its own WhatsApp number

class TaxiForm {
  constructor(page) {
    this.page = page;
    this.f = {
      cliente: page.locator("#f-cliente"),
      origen: page.locator("#f-origen"),
      destino: page.locator("#f-destino"),
      detalles: page.locator("#f-detalles"),
      contacto: page.locator("#f-contacto"),
      schedule: page.locator("#f-hora"),
    };
    this.submit = page.locator("#lp-submit");
    this.copy = page.locator("#lp-copy");
    this.clear = page.locator("#lp-clear");
    this.preview = page.locator("#lp-preview-body");
    this.tabs = page.locator(".lp-tabs .lp-tab");
    this.whenNow = page.locator('.lp-when button[data-mode="now"]');
    this.whenSchedule = page.locator('.lp-when button[data-mode="schedule"]');
  }

  // Switch to another service tab by id: movil | mensajeria | auxilio | fletes
  async selectService(id) {
    await this.page.locator(`.lp-tab[data-service="${id}"]`).click();
    return this;
  }

  // Stub window.open BEFORE the app loads so a valid submit never navigates
  // away; instead the target URL is recorded for assertions.
  async goto() {
    await this.page.addInitScript(() => {
      window.__openedUrls = [];
      window.open = (url) => {
        window.__openedUrls.push(url);
        return null;
      };
    });
    await this.page.goto("/index.html");
    await expect(this.submit).toBeVisible();
  }

  // Fill any subset of fields. Pass { cliente, origen, destino, detalles, contacto }.
  async fill(values = {}) {
    for (const key of [
      "cliente",
      "origen",
      "destino",
      "detalles",
      "contacto",
    ]) {
      if (values[key] !== undefined) await this.f[key].fill(values[key]);
    }
    return this;
  }

  // A complete, valid order — spread and override per test as needed.
  static validOrder(overrides = {}) {
    return {
      cliente: "Juan Pérez",
      origen: "Av. Heroínas esq. Baptista, frente al Banco Nacional",
      destino: "Aeropuerto Jorge Wilstermann",
      detalles: "2 pasajeros con equipaje de mano",
      contacto: "70012345",
      ...overrides,
    };
  }

  async chooseSchedule() {
    await this.whenSchedule.click();
    return this;
  }

  async chooseNow() {
    await this.whenNow.click();
    return this;
  }

  async clickSubmit() {
    await this.submit.click();
    return this;
  }

  // The inline error message locator for a given field (empty string if hidden).
  error(field) {
    return this.page.locator(`[data-field="${field}"] [data-error]`);
  }

  async errorText(field) {
    const el = this.error(field);
    if (await el.isHidden()) return "";
    return (await el.textContent())?.trim() ?? "";
  }

  async previewText() {
    return (await this.preview.innerText()).trim();
  }

  // The last URL passed to window.open, or null if the form never submitted.
  async lastOpenedUrl() {
    const urls = await this.page.evaluate(() => window.__openedUrls || []);
    return urls.length ? urls[urls.length - 1] : null;
  }

  // Decode the WhatsApp deep link into { phone, message }.
  async openedWhatsApp() {
    const url = await this.lastOpenedUrl();
    if (!url) return null;
    const u = new URL(url);
    expect(u.hostname).toBe("api.whatsapp.com");
    return {
      url,
      phone: u.searchParams.get("phone"),
      message: u.searchParams.get("text"),
    };
  }
}

module.exports = { TaxiForm, OPERATOR_PHONE, MENSAJERIA_PHONE };
