// Radio Taxi Ciudad Jardín — form logic
// Validates required fields, renders a live WhatsApp preview, and opens
// api.whatsapp.com with the exact message format the operator expects.

(function () {
  'use strict';

  // ─── Config ───────────────────────────────────────────────
  var OPERATOR_PHONE = '59169471499'; // central WhatsApp (digits only)

  // ─── Helpers ──────────────────────────────────────────────
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
    'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function pad(n) { return String(n).padStart(2, '0'); }

  function formatBoliviaDate(d) {
    return DIAS[d.getDay()] + ', ' + d.getDate() + ' de ' + MESES[d.getMonth()] +
      ' de ' + d.getFullYear() + ' — ' + pad(d.getHours()) + ':' + pad(d.getMinutes()) + ' (Bolivia)';
  }

  function digitsOnly(s) { return (s || '').replace(/\D/g, ''); }

  // datetime-local default = now + 30 min, rounded down to 5 min
  function defaultScheduleValue() {
    var d = new Date(Date.now() + 30 * 60 * 1000);
    d.setMinutes(Math.floor(d.getMinutes() / 5) * 5, 0, 0);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) +
      'T' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  // Format the contact for the message: "+591XXXXXXXX"
  function formatContact(raw) {
    if (!raw) return null;
    var d = digitsOnly(raw);
    var withCountry = raw.trim().charAt(0) === '+' ? d : (d.indexOf('591') === 0 ? d : '591' + d);
    return '+' + withCountry;
  }

  // ─── DOM refs ─────────────────────────────────────────────
  var form = document.getElementById('taxi-form');
  var inputs = {
    cliente: form.querySelector('#f-cliente'),
    origen: form.querySelector('#f-origen'),
    destino: form.querySelector('#f-destino'),
    detalles: form.querySelector('#f-detalles'),
    contacto: form.querySelector('#f-contacto'),
    schedule: form.querySelector('#f-hora')
  };
  var whenBtns = form.querySelectorAll('.lp-when button');
  var previewBody = document.getElementById('lp-preview-body');
  var submitBtn = document.getElementById('lp-submit');
  var ctaText = submitBtn.querySelector('[data-cta-text]');
  var copyBtn = document.getElementById('lp-copy');

  var mode = 'now';                 // 'now' | 'schedule'
  var touched = {};                 // field -> bool
  var now = new Date();

  inputs.schedule.value = defaultScheduleValue();

  // ─── Validation ───────────────────────────────────────────
  function getErrors() {
    var errors = {};
    if (!inputs.cliente.value.trim()) errors.cliente = 'Ingresá tu nombre';
    if (!inputs.origen.value.trim()) errors.origen = 'Decinos de dónde te recogemos';
    if (!inputs.destino.value.trim()) errors.destino = '¿A dónde vas?';
    var digits = digitsOnly(inputs.contacto.value);
    if (!digits) errors.contacto = 'Necesitamos un celular de contacto';
    else if (digits.replace(/^591/, '').length !== 8) errors.contacto = 'El número debe tener 8 dígitos';
    return errors;
  }

  function scheduledDate() {
    if (mode === 'now') return now;
    var parsed = new Date(inputs.schedule.value);
    return isNaN(parsed.getTime()) ? now : parsed;
  }

  // ─── Message builder (exact format) ───────────────────────
  function buildMessage() {
    var contacto = formatContact(inputs.contacto.value);
    return '🚖 NUEVA SOLICITUD DE TAXI\n' +
      '👤 Cliente: ' + (inputs.cliente.value.trim() || '—') + '\n' +
      '📍 Origen: ' + (inputs.origen.value.trim() || '—') + '\n' +
      '🏁 Destino: ' + (inputs.destino.value.trim() || '—') + '\n' +
      '📝 Detalles: ' + (inputs.detalles.value.trim() || '—') + '\n' +
      '🕐 Hora: ' + formatBoliviaDate(scheduledDate()) + '\n' +
      '📱 Contacto: ' + (contacto || '—');
  }

  // ─── Live preview ─────────────────────────────────────────
  function renderPreview() {
    var contacto = formatContact(inputs.contacto.value);
    var lines = [
      { i: '🚖', strong: 'NUEVA SOLICITUD DE TAXI' },
      { i: '👤', lbl: 'Cliente:', val: inputs.cliente.value.trim(), ph: 'Tu nombre' },
      { i: '📍', lbl: 'Origen:', val: inputs.origen.value.trim(), ph: 'Dirección + referencia' },
      { i: '🏁', lbl: 'Destino:', val: inputs.destino.value.trim(), ph: '¿A dónde vas?' },
      { i: '📝', lbl: 'Detalles:', val: inputs.detalles.value.trim(), ph: '—' },
      { i: '🕐', lbl: 'Hora:', val: formatBoliviaDate(scheduledDate()) },
      { i: '📱', lbl: 'Contacto:', val: contacto, ph: '+591 …' }
    ];

    previewBody.textContent = '';
    lines.forEach(function (ln) {
      var row = document.createElement('div');
      if (ln.strong) {
        row.append(ln.i + ' ');
        var b = document.createElement('strong');
        b.textContent = ln.strong;
        row.appendChild(b);
      } else {
        row.append(ln.i + ' ' + ln.lbl + ' ');
        var span = document.createElement('span');
        if (ln.val) {
          span.textContent = ln.val;
        } else {
          span.className = 'ph';
          span.textContent = ln.ph;
        }
        row.appendChild(span);
      }
      previewBody.appendChild(row);
    });
  }

  // ─── Error display ────────────────────────────────────────
  function renderErrors() {
    var errors = getErrors();
    Object.keys(inputs).forEach(function (key) {
      if (key === 'schedule' || key === 'detalles') return;
      var field = form.querySelector('[data-field="' + key + '"]');
      if (!field) return;
      var errEl = field.querySelector('[data-error]');
      var hintEl = field.querySelector('[data-hint]');
      var show = touched[key] && errors[key];
      inputs[key].classList.toggle('lp-err', !!show);
      if (errEl) {
        errEl.textContent = show ? errors[key] : '';
        errEl.hidden = !show;
      }
      // Hide the hint while an error is showing (mirrors the design)
      if (hintEl) hintEl.style.display = show ? 'none' : '';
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
    var hint = form.querySelector('[data-field="hora"] [data-hint]');
    hint.textContent = mode === 'now'
      ? 'Saldría ' + formatBoliviaDate(now)
      : 'Te recogemos en la hora que elijas';
  }

  // ─── Events ───────────────────────────────────────────────
  ['cliente', 'origen', 'destino', 'detalles', 'contacto'].forEach(function (key) {
    inputs[key].addEventListener('input', refresh);
    inputs[key].addEventListener('blur', function () {
      touched[key] = true;
      renderErrors();
    });
  });

  inputs.schedule.addEventListener('input', refresh);

  whenBtns.forEach(function (btn) {
    btn.addEventListener('click', function () {
      mode = btn.getAttribute('data-mode');
      whenBtns.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle('is-on', on);
        b.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      inputs.schedule.hidden = mode !== 'schedule';
      updateWhenHint();
      refresh();
    });
  });

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var errors = getErrors();
    if (Object.keys(errors).length > 0) {
      touched.cliente = touched.origen = touched.destino = touched.contacto = true;
      renderErrors();
      // focus the first invalid field
      var firstKey = ['cliente', 'origen', 'destino', 'contacto'].find(function (k) { return errors[k]; });
      if (firstKey) inputs[firstKey].focus();
      return;
    }
    var url = 'https://api.whatsapp.com/send?phone=' + OPERATOR_PHONE +
      '&text=' + encodeURIComponent(buildMessage());
    window.open(url, '_blank', 'noopener');

    ctaText.textContent = '¡Pedido enviado!';
    setTimeout(function () { ctaText.textContent = 'Enviar pedido por WhatsApp'; }, 4000);
  });

  copyBtn.addEventListener('click', function () {
    var done = function () {
      copyBtn.textContent = '¡Copiado!';
      setTimeout(function () { copyBtn.textContent = 'Copiar'; }, 2000);
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(buildMessage()).then(done).catch(function () {});
    }
  });

  // Keep the "ahora" time honest (refresh every 30s)
  setInterval(function () {
    now = new Date();
    updateWhenHint();
    if (mode === 'now') renderPreview();
  }, 30000);

  // ─── Init ─────────────────────────────────────────────────
  updateWhenHint();
  refresh();
})();
