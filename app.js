// Radio Taxi Ciudad Jardín — form logic
// Four services (taxi, mensajería, auxilio, fletes) driven from a single
// config. Each tab renders its own fields, validation, live WhatsApp preview
// and opens api.whatsapp.com with the exact message the operator expects.

(function () {
  "use strict";

  // ─── Helpers ──────────────────────────────────────────────
  var DIAS = [
    "domingo",
    "lunes",
    "martes",
    "miércoles",
    "jueves",
    "viernes",
    "sábado",
  ];
  var MESES = [
    "enero",
    "febrero",
    "marzo",
    "abril",
    "mayo",
    "junio",
    "julio",
    "agosto",
    "septiembre",
    "octubre",
    "noviembre",
    "diciembre",
  ];

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function formatBoliviaDate(d) {
    return (
      DIAS[d.getDay()] +
      ", " +
      d.getDate() +
      " de " +
      MESES[d.getMonth()] +
      " de " +
      d.getFullYear() +
      " — " +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes()) +
      " (Bolivia)"
    );
  }

  function digitsOnly(s) {
    return (s || "").replace(/\D/g, "");
  }

  // datetime-local default = now + 30 min, rounded down to 5 min
  function defaultScheduleValue() {
    var d = new Date(Date.now() + 30 * 60 * 1000);
    d.setMinutes(Math.floor(d.getMinutes() / 5) * 5, 0, 0);
    return (
      d.getFullYear() +
      "-" +
      pad(d.getMonth() + 1) +
      "-" +
      pad(d.getDate()) +
      "T" +
      pad(d.getHours()) +
      ":" +
      pad(d.getMinutes())
    );
  }

  // Format the contact for the message: "+591XXXXXXXX"
  function formatContact(raw) {
    if (!raw) return null;
    var d = digitsOnly(raw);
    var withCountry =
      raw.trim().charAt(0) === "+" ? d : d.indexOf("591") === 0 ? d : "591" + d;
    return "+" + withCountry;
  }

  // ─── Tab icons (inline SVG, inherit the tab's text color) ─
  function svg(paths) {
    return (
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" ' +
      'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
      paths +
      "</svg>"
    );
  }
  var ICONS = {
    taxi: svg(
      '<path d="M19 17h2c.6 0 1-.4 1-1v-3c0-.9-.7-1.7-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3c-.5-.4-1.1-.7-1.8-.7H5c-.6 0-1.1.4-1.4.9l-1.4 2.9A3.7 3.7 0 0 0 2 12v4c0 .6.4 1 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
    ),
    package: svg(
      '<path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><path d="m3.3 7 8.7 5 8.7-5"/><path d="M12 22V12"/><path d="M16.5 9.4 7.5 4.2"/>',
    ),
    wrench: svg(
      '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    ),
    truck: svg(
      '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.62l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>',
    ),
    user: svg(
      '<path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    ),
    pin: svg(
      '<path d="M20 10c0 4.4-8 12-8 12s-8-7.6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
    ),
    flag: svg(
      '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/>',
    ),
    clock: svg(
      '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15 14"/>',
    ),
    note: svg(
      '<path d="M14 3v4a1 1 0 0 0 1 1h4"/><path d="M17 21H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7l5 5v11a2 2 0 0 1-2 2z"/><line x1="9" y1="13" x2="15" y2="13"/><line x1="9" y1="17" x2="13" y2="17"/>',
    ),
    phone: svg(
      '<rect x="7" y="2" width="10" height="20" rx="2"/><line x1="11" y1="18" x2="13" y2="18"/>',
    ),
  };

  // ─── Service config ───────────────────────────────────────
  // Field types: text | textarea | tel | select | when
  //   required: validated as non-empty (tel is always required + 8-digit)
  //   previewPh: placeholder shown in the live preview when the field is empty
  var TEL_FIELD = {
    key: "contacto",
    type: "tel",
    icon: ICONS.phone,
    label: "Celular de contacto",
    placeholder: "+591 7 001 2345",
    hint: "Para confirmarte por WhatsApp",
    required: true,
    requiredMsg: "Necesitamos un celular de contacto",
    previewPh: "+591 …",
  };

  var SERVICES = [
    {
      id: "movil",
      tab: "Pedir Móvil",
      tabIcon: ICONS.taxi,
      phone: "59178321111",
      header: "NUEVA SOLICITUD DE TAXI",
      eyebrow: "Pide tu taxi",
      title: "Un solo paso. Llega rápido.",
      sub: "Llena los datos y tu pedido va directo a la central por WhatsApp.",
      cta: "Enviar pedido por WhatsApp",
      fields: [
        {
          key: "cliente",
          type: "text",
          icon: ICONS.user,
          label: "Tu nombre",
          autocomplete: "name",
          placeholder: "Ej. Juan Pérez",
          required: true,
          requiredMsg: "Ingresá tu nombre",
          previewPh: "Tu nombre",
        },
        TEL_FIELD,
        {
          key: "origen",
          type: "textarea",
          icon: ICONS.pin,
          label: "¿De dónde te recogemos?",
          wide: true,
          placeholder: "Av. Heroínas esq. Baptista, frente al Banco Nacional",
          hint: "Calle + referencia (ej. esquina, color de edificio, frente a…)",
          required: true,
          requiredMsg: "Decinos de dónde te recogemos",
          previewPh: "Dirección + referencia",
        },
        {
          key: "destino",
          type: "text",
          icon: ICONS.flag,
          label: "¿A dónde vas?",
          wide: true,
          placeholder: "Aeropuerto Jorge Wilstermann",
          required: true,
          requiredMsg: "¿A dónde vas?",
          previewPh: "¿A dónde vas?",
        },
        {
          key: "vehiculo",
          type: "select",
          icon: ICONS.taxi,
          label: "Tipo de vehículo",
          wide: true,
          options: [
            "Móvil Estándar",
            "Vagoneta",
            "3 Filas (mayor a 5 personas)",
            "Moto",
          ],
        },
        {
          key: "hora",
          type: "when",
          icon: ICONS.clock,
          label: "¿Cuándo?",
          wide: true,
        },
        {
          key: "detalles",
          type: "textarea",
          icon: ICONS.note,
          label: "Detalles del viaje",
          optional: true,
          wide: true,
          placeholder: "2 pasajeros con equipaje de mano",
          hint: "Equipaje, mascotas, n.º de pasajeros, etc.",
          previewPh: "—",
        },
      ],
    },
    {
      id: "mensajeria",
      tab: "Mensajería / Delivery",
      tabIcon: ICONS.package,
      phone: "59169421110",
      header: "NUEVA SOLICITUD DE MENSAJERÍA",
      eyebrow: "Mensajería / Delivery",
      title: "Enviamos por ti.",
      sub: "Cuéntanos qué mandas y a dónde. Lo coordinamos por WhatsApp.",
      cta: "Enviar pedido por WhatsApp",
      fields: [
        {
          key: "cliente",
          type: "text",
          icon: ICONS.user,
          label: "Tu nombre",
          autocomplete: "name",
          placeholder: "Ej. Juan Pérez",
          required: true,
          requiredMsg: "Ingresá tu nombre",
          previewPh: "Tu nombre",
        },
        TEL_FIELD,
        {
          key: "recojo",
          type: "textarea",
          icon: ICONS.pin,
          label: "Punto de recojo",
          wide: true,
          placeholder: "Dónde retiramos el envío (calle + referencia)",
          required: true,
          requiredMsg: "¿De dónde retiramos el envío?",
          previewPh: "Punto de recojo",
        },
        {
          key: "entrega",
          type: "textarea",
          icon: ICONS.flag,
          label: "Punto de entrega",
          wide: true,
          placeholder: "Dónde lo dejamos (calle + referencia)",
          required: true,
          requiredMsg: "¿A dónde lo entregamos?",
          previewPh: "Punto de entrega",
        },
        {
          key: "envio",
          type: "text",
          icon: ICONS.package,
          label: "¿Qué envías?",
          wide: true,
          placeholder: "Documentos, caja pequeña…",
          required: true,
          requiredMsg: "Cuéntanos qué envías",
          previewPh: "¿Qué envías?",
        },
        {
          key: "hora",
          type: "when",
          icon: ICONS.clock,
          label: "¿Cuándo?",
          wide: true,
        },
        {
          key: "detalles",
          type: "textarea",
          icon: ICONS.note,
          label: "Detalles",
          optional: true,
          wide: true,
          placeholder: "Peso, frágil, pago contra entrega…",
          hint: "Peso, fragilidad, forma de pago, etc.",
          previewPh: "—",
        },
      ],
    },
    {
      id: "auxilio",
      tab: "Auxilio Mecánico",
      tabIcon: ICONS.wrench,
      phone: "59178321111",
      header: "NUEVA SOLICITUD DE AUXILIO MECÁNICO",
      eyebrow: "Auxilio mecánico",
      title: "Te sacamos del apuro.",
      sub: "Dinos dónde estás y qué necesitas. Salimos de inmediato.",
      cta: "Pedir auxilio por WhatsApp",
      fields: [
        {
          key: "cliente",
          type: "text",
          icon: ICONS.user,
          label: "Tu nombre",
          autocomplete: "name",
          placeholder: "Ej. Juan Pérez",
          required: true,
          requiredMsg: "Ingresá tu nombre",
          previewPh: "Tu nombre",
        },
        TEL_FIELD,
        {
          key: "ubicacion",
          type: "textarea",
          icon: ICONS.pin,
          label: "¿Dónde te encuentras?",
          wide: true,
          placeholder: "Av. Blanco Galindo km 4, frente al surtidor",
          hint: "Calle + referencia lo más exacta posible",
          required: true,
          requiredMsg: "Necesitamos tu ubicación",
          previewPh: "Tu ubicación",
        },
        {
          key: "servicio",
          type: "select",
          icon: ICONS.wrench,
          label: "Tipo de servicio",
          wide: true,
          options: ["Pasar corriente", "Cambio de llanta", "Remolque/Grúa"],
        },
        {
          key: "vehiculo",
          type: "textarea",
          icon: ICONS.taxi,
          label: "Detalles del vehículo",
          wide: true,
          placeholder: "Marca, modelo, color y placa",
          hint: "Marca, modelo, color, placa",
          required: true,
          requiredMsg: "Danos los datos del vehículo",
          previewPh: "Datos del vehículo",
        },
      ],
    },
    {
      id: "fletes",
      tab: "Camionetas y Fletes",
      tabIcon: ICONS.truck,
      phone: "59178321111",
      header: "NUEVA SOLICITUD DE CAMIONETA / FLETE",
      eyebrow: "Camionetas y fletes",
      title: "Movemos lo que necesites.",
      sub: "Cuéntanos qué trasladas y a dónde. Lo coordinamos por WhatsApp.",
      cta: "Enviar pedido por WhatsApp",
      fields: [
        {
          key: "cliente",
          type: "text",
          icon: ICONS.user,
          label: "Tu nombre",
          autocomplete: "name",
          placeholder: "Ej. Juan Pérez",
          required: true,
          requiredMsg: "Ingresá tu nombre",
          previewPh: "Tu nombre",
        },
        TEL_FIELD,
        {
          key: "origen",
          type: "textarea",
          icon: ICONS.pin,
          label: "¿De dónde?",
          wide: true,
          placeholder: "Dirección de origen (calle + referencia)",
          required: true,
          requiredMsg: "Decinos de dónde salimos",
          previewPh: "Origen",
        },
        {
          key: "destino",
          type: "textarea",
          icon: ICONS.flag,
          label: "¿A dónde?",
          wide: true,
          placeholder: "Dirección de destino (calle + referencia)",
          required: true,
          requiredMsg: "¿A dónde lo llevamos?",
          previewPh: "Destino",
        },
        {
          key: "hora",
          type: "when",
          icon: ICONS.clock,
          label: "¿Cuándo?",
          wide: true,
        },
        {
          key: "detalles",
          type: "textarea",
          icon: ICONS.note,
          label: "Detalles",
          optional: true,
          wide: true,
          placeholder: "¿Ayudantes?, pisos/escaleras, qué trasladás…",
          hint: "Qué trasladás, ayudantes, pisos/escaleras, etc.",
          previewPh: "—",
        },
      ],
    },
  ];

  // ─── DOM refs ─────────────────────────────────────────────
  var form = document.getElementById("taxi-form");
  var grid = document.getElementById("lp-grid");
  var tabsNav = document.getElementById("lp-tabs");
  var previewBody = document.getElementById("lp-preview-body");
  var submitBtn = document.getElementById("lp-submit");
  var ctaText = submitBtn.querySelector("[data-cta-text]");
  var copyBtn = document.getElementById("lp-copy");
  var clearBtn = document.getElementById("lp-clear");
  var eyebrowEl = form.parentNode.querySelector("[data-eyebrow]");
  var titleEl = form.parentNode.querySelector("[data-title]");
  var subEl = form.parentNode.querySelector("[data-sub]");

  // ─── Per-service state ────────────────────────────────────
  var active = SERVICES[0];
  var inputs = {}; // key -> element (current service)
  var whenInput = null; // datetime-local element, if the service has a "when" field
  var whenBtns = [];
  var mode = "now"; // 'now' | 'schedule'
  var touched = {}; // field key -> bool
  var now = new Date();
  var sentTimer = null; // reverts the "¡Pedido enviado!" button state

  // ─── Field rendering ──────────────────────────────────────
  function makeEl(html) {
    var t = document.createElement("template");
    t.innerHTML = html.trim();
    return t.content.firstElementChild;
  }

  function labelHTML(f) {
    return (
      '<label class="lp-lbl" for="f-' +
      f.key +
      '">' +
      '<span class="lp-lbl-i" aria-hidden="true">' +
      f.icon +
      "</span>" +
      "<span>" +
      f.label +
      "</span>" +
      (f.optional ? '<span class="lp-lbl-opt">opcional</span>' : "") +
      "</label>"
    );
  }

  function renderField(f) {
    var wide = f.wide ? " lp-wide" : "";
    var wrap = makeEl(
      '<div class="lp-field' + wide + '" data-field="' + f.key + '"></div>',
    );
    wrap.insertAdjacentHTML("beforeend", labelHTML(f));

    if (f.type === "select") {
      var opts = f.options
        .map(function (o) {
          return '<option value="' + o + '">' + o + "</option>";
        })
        .join("");
      wrap.insertAdjacentHTML(
        "beforeend",
        '<select id="f-' +
          f.key +
          '" name="' +
          f.key +
          '" class="lp-input lp-select">' +
          opts +
          "</select>",
      );
    } else if (f.type === "textarea") {
      wrap.insertAdjacentHTML(
        "beforeend",
        '<textarea id="f-' +
          f.key +
          '" name="' +
          f.key +
          '" rows="2" class="lp-textarea" placeholder="' +
          (f.placeholder || "") +
          '"></textarea>',
      );
      if (f.hint)
        wrap.insertAdjacentHTML(
          "beforeend",
          '<div class="lp-help" data-hint>' + f.hint + "</div>",
        );
      wrap.insertAdjacentHTML(
        "beforeend",
        '<div class="lp-help lp-err-msg" data-error hidden></div>',
      );
    } else if (f.type === "when") {
      wrap.insertAdjacentHTML(
        "beforeend",
        '<div class="lp-when" role="tablist">' +
          '<button type="button" role="tab" data-mode="now" class="is-on" aria-selected="true">Ahora</button>' +
          '<button type="button" role="tab" data-mode="schedule" aria-selected="false">Programar</button>' +
          "</div>" +
          '<input id="f-' +
          f.key +
          '" name="' +
          f.key +
          '" class="lp-input" type="datetime-local" style="margin-top: 8px" hidden />' +
          '<div class="lp-help" data-hint></div>',
      );
    } else {
      // text | tel
      var extra =
        (f.type === "tel" ? ' type="tel" inputmode="tel"' : ' type="text"') +
        (f.autocomplete ? ' autocomplete="' + f.autocomplete + '"' : "");
      wrap.insertAdjacentHTML(
        "beforeend",
        '<input id="f-' +
          f.key +
          '" name="' +
          f.key +
          '" class="lp-input"' +
          extra +
          ' placeholder="' +
          (f.placeholder || "") +
          '" />',
      );
      if (f.hint)
        wrap.insertAdjacentHTML(
          "beforeend",
          '<div class="lp-help" data-hint>' + f.hint + "</div>",
        );
      wrap.insertAdjacentHTML(
        "beforeend",
        '<div class="lp-help lp-err-msg" data-error hidden></div>',
      );
    }
    return wrap;
  }

  // ─── Validation ───────────────────────────────────────────
  function getErrors() {
    var errors = {};
    active.fields.forEach(function (f) {
      var inp = inputs[f.key];
      if (!inp) return;
      if (f.type === "tel") {
        var digits = digitsOnly(inp.value);
        if (!digits) errors[f.key] = f.requiredMsg;
        else if (digits.replace(/^591/, "").length !== 8)
          errors[f.key] = "El número debe tener 8 dígitos";
      } else if (f.required) {
        if (!inp.value.trim())
          errors[f.key] = f.requiredMsg || "Este campo es obligatorio";
      }
    });
    return errors;
  }

  function scheduledDate() {
    if (mode === "now" || !whenInput) return now;
    var parsed = new Date(whenInput.value);
    return isNaN(parsed.getTime()) ? now : parsed;
  }

  // "ahora (<fecha>)" when leaving right away, plain date when scheduled
  function whenValue() {
    return mode === "now"
      ? "ahora (" + formatBoliviaDate(now) + ")"
      : formatBoliviaDate(scheduledDate());
  }

  // ─── Message value for one field ──────────────────────────
  function fieldValue(f) {
    if (f.type === "when") return whenValue();
    var inp = inputs[f.key];
    if (!inp) return "—";
    if (f.type === "tel") return formatContact(inp.value) || "—";
    if (f.type === "select") return inp.value || "—";
    return inp.value.trim() || "—";
  }

  // ─── Message builder ──────────────────────────────────────
  function buildMessage() {
    var lines = [active.header];
    active.fields.forEach(function (f) {
      lines.push(fieldValue(f));
    });
    return lines.join("\n");
  }

  // ─── Live preview ─────────────────────────────────────────
  function renderPreview() {
    previewBody.textContent = "";
    var head = document.createElement("div");
    var strong = document.createElement("strong");
    strong.textContent = active.header;
    head.appendChild(strong);
    previewBody.appendChild(head);

    active.fields.forEach(function (f) {
      var row = document.createElement("div");
      var span = document.createElement("span");
      var val, ph;
      if (f.type === "when") {
        val = whenValue();
      } else if (f.type === "tel") {
        val = formatContact(inputs[f.key].value);
        ph = f.previewPh;
      } else if (f.type === "select") {
        val = inputs[f.key].value;
        ph = "—";
      } else {
        val = inputs[f.key].value.trim();
        ph = f.previewPh || "—";
      }
      if (val) {
        span.textContent = val;
      } else {
        span.className = "ph";
        span.textContent = ph;
      }
      row.appendChild(span);
      previewBody.appendChild(row);
    });
  }

  // ─── Error display ────────────────────────────────────────
  function renderErrors() {
    var errors = getErrors();
    active.fields.forEach(function (f) {
      var inp = inputs[f.key];
      if (!inp || f.type === "select" || f.type === "when") return;
      var fieldEl = grid.querySelector('[data-field="' + f.key + '"]');
      var errEl = fieldEl && fieldEl.querySelector("[data-error]");
      var hintEl = fieldEl && fieldEl.querySelector("[data-hint]");
      var show = touched[f.key] && errors[f.key];
      inp.classList.toggle("lp-err", !!show);
      if (errEl) {
        errEl.textContent = show ? errors[f.key] : "";
        errEl.hidden = !show;
      }
      // Hide the hint while an error is showing (mirrors the design)
      if (hintEl) hintEl.style.display = show ? "none" : "";
    });

    // Disable submit only after the user has interacted and it's still invalid
    var hasErrors = Object.keys(errors).length > 0;
    submitBtn.disabled = hasErrors && Object.keys(touched).length > 0;
  }

  function refresh() {
    renderPreview();
    renderErrors();
  }

  // ─── "Ahora" hint + clock refresh ─────────────────────────
  function updateWhenHint() {
    if (!whenInput) return;
    var hint = grid.querySelector('[data-field="hora"] [data-hint]');
    if (!hint) return;
    hint.textContent =
      mode === "now"
        ? "Saldría " + formatBoliviaDate(now)
        : "Te recogemos en la hora que elijas";
  }

  // ─── Build / switch service ───────────────────────────────
  function buildService(svc) {
    active = svc;
    inputs = {};
    touched = {};
    mode = "now";
    whenInput = null;
    whenBtns = [];

    // Head + CTA
    eyebrowEl.textContent = svc.eyebrow;
    titleEl.textContent = svc.title;
    subEl.textContent = svc.sub;
    ctaText.textContent = svc.cta;
    submitBtn.disabled = false;
    clearTimeout(sentTimer);
    submitBtn.classList.remove("is-sent");

    // Fields
    grid.textContent = "";
    svc.fields.forEach(function (f) {
      var el = renderField(f);
      grid.appendChild(el);
      inputs[f.key] = el.querySelector("#f-" + f.key);
    });

    // Wire field events
    svc.fields.forEach(function (f) {
      var inp = inputs[f.key];
      if (!inp) return;
      if (f.type === "select") {
        inp.addEventListener("change", refresh);
      } else if (f.type === "when") {
        whenInput = inp;
        whenInput.value = defaultScheduleValue();
        whenInput.addEventListener("input", refresh);
        var btns = grid.querySelectorAll(
          '[data-field="' + f.key + '"] .lp-when button',
        );
        whenBtns = Array.prototype.slice.call(btns);
        whenBtns.forEach(function (btn) {
          btn.addEventListener("click", function () {
            mode = btn.getAttribute("data-mode");
            whenBtns.forEach(function (b) {
              var on = b === btn;
              b.classList.toggle("is-on", on);
              b.setAttribute("aria-selected", on ? "true" : "false");
            });
            whenInput.hidden = mode !== "schedule";
            updateWhenHint();
            refresh();
          });
        });
      } else {
        inp.addEventListener("input", refresh);
        inp.addEventListener("blur", function () {
          touched[f.key] = true;
          renderErrors();
        });
      }
    });

    updateWhenHint();
    refresh();
  }

  function buildTabs() {
    SERVICES.forEach(function (svc) {
      var btn = makeEl(
        '<button type="button" class="lp-tab" role="tab" data-service="' +
          svc.id +
          '">' +
          '<span class="lp-tab-i" aria-hidden="true">' +
          svc.tabIcon +
          "</span>" +
          "<span>" +
          svc.tab +
          "</span>" +
          "</button>",
      );
      btn.addEventListener("click", function () {
        selectService(svc.id);
      });
      tabsNav.appendChild(btn);
    });
  }

  function selectService(id) {
    var svc = SERVICES.filter(function (s) {
      return s.id === id;
    })[0];
    if (!svc) return;
    tabsNav.querySelectorAll(".lp-tab").forEach(function (b) {
      var on = b.getAttribute("data-service") === id;
      b.classList.toggle("is-on", on);
      b.setAttribute("aria-selected", on ? "true" : "false");
    });
    buildService(svc);
  }

  // ─── Submit / copy ────────────────────────────────────────
  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var errors = getErrors();
    if (Object.keys(errors).length > 0) {
      Object.keys(errors).forEach(function (k) {
        touched[k] = true;
      });
      renderErrors();
      var firstKey = active.fields
        .map(function (f) {
          return f.key;
        })
        .filter(function (k) {
          return errors[k];
        })[0];
      if (firstKey && inputs[firstKey]) inputs[firstKey].focus();
      return;
    }
    var url =
      "https://api.whatsapp.com/send?phone=" +
      active.phone +
      "&text=" +
      encodeURIComponent(buildMessage());
    window.open(url, "_blank", "noopener");

    submitBtn.classList.add("is-sent");
    ctaText.textContent = "¡Pedido enviado!";
    clearTimeout(sentTimer);
    sentTimer = setTimeout(function () {
      submitBtn.classList.remove("is-sent");
      ctaText.textContent = active.cta;
    }, 4000);
  });

  // Clear: rebuilding the active service resets fields, errors and CTA state
  clearBtn.addEventListener("click", function () {
    buildService(active);
  });

  copyBtn.addEventListener("click", function () {
    var done = function () {
      copyBtn.textContent = "¡Copiado!";
      setTimeout(function () {
        copyBtn.textContent = "Copiar";
      }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(buildMessage())
        .then(done)
        .catch(function () {});
    }
  });

  // Keep the "ahora" time honest (refresh every 30s)
  setInterval(function () {
    now = new Date();
    updateWhenHint();
    if (mode === "now") renderPreview();
  }, 30000);

  // ─── Init ─────────────────────────────────────────────────
  buildTabs();
  selectService(SERVICES[0].id);
})();
