/* ====================================================================
   FORM.JS — Registration form validation, submission, localStorage
   ==================================================================== */

import { launchConfetti } from './animations.js';

// Google Apps Script web app URL — receives POST and appends a row to the sheet
const SHEETS_URL = 'https://script.google.com/macros/s/AKfycbz2JEepRmuPZDobQ08ku7NvuzB0gQCA-SSvQcSacisAKQpV3MJce-My6p0CPBX-k4kQ/exec';

// Legacy REST endpoint (not used while Sheets integration is active)
const API_ENDPOINT = '/api/register'; // TODO: replace if a REST backend is added later

/** Field-level validation rules. Returns an error string or '' if valid. */
const validators = {
  name(value) {
    const v = value.trim();
    if (!v)           return 'El nombre es obligatorio.';
    if (v.length < 2) return 'El nombre debe tener al menos 2 caracteres.';
    if (v.length > 80) return 'El nombre no puede exceder 80 caracteres.';
    return '';
  },

  email(value) {
    const v = value.trim();
    if (!v) return 'El correo electrónico es obligatorio.';
    // Basic RFC-compliant pattern
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v))
      return 'Ingresa un correo electrónico válido (ej. usuario@correo.com).';
    return '';
  },

  phone(value) {
    const v = value.trim();
    if (!v) return 'El número de teléfono es obligatorio.';
    // Strip common formatting chars and validate 10-13 digits
    const digits = v.replace(/[\s\-().+]/g, '');
    if (!/^\d{10,13}$/.test(digits))
      return 'Ingresa un número de teléfono válido de 10 dígitos.';
    return '';
  },

  age_confirmed(checked) {
    if (!checked)
      return 'Debes confirmar que eres mayor de edad para registrarte.';
    return '';
  },
};

/** Show or clear a field error message and toggle CSS classes. */
function setFieldError(input, errorEl, message) {
  if (message) {
    input.classList.add('is-error');
    input.classList.remove('is-valid');
    input.setAttribute('aria-invalid', 'true');
    errorEl.textContent = message;
  } else {
    input.classList.remove('is-error');
    input.classList.add('is-valid');
    input.setAttribute('aria-invalid', 'false');
    errorEl.textContent = '';
  }
}

/** Validate a single field and update its UI. Returns true if valid. */
function validateField(name, input, errorEl) {
  const value  = name === 'age_confirmed' ? input.checked : input.value;
  const error  = validators[name] ? validators[name](value) : '';
  setFieldError(input, errorEl, error);
  return !error;
}

/** Persist registration data to localStorage as a backup. */
function backupToLocalStorage(data) {
  try {
    const key   = 'ptm_registrations';
    const saved = JSON.parse(localStorage.getItem(key) || '[]');
    saved.push({ ...data, timestamp: new Date().toISOString() });
    localStorage.setItem(key, JSON.stringify(saved));
  } catch {
    // localStorage may be unavailable in private-browsing — fail silently
  }
}

/**
 * POST registration data to Google Sheets via Apps Script web app.
 *
 * Uses mode:'no-cors' because Google Apps Script doesn't consistently
 * return CORS headers. The response will be opaque (unreadable), so we
 * rely on the localStorage backup to confirm data was captured locally.
 * The Apps Script doPost(e) reads e.parameter.* to append a sheet row.
 */
async function postToSheets(data) {
  const params = new URLSearchParams({
    name:      data.name,
    email:     data.email,
    phone:     data.phone,
    timestamp: data.timestamp,
    event:     data.event,
  });

  await fetch(SHEETS_URL, {
    method:  'POST',
    mode:    'no-cors', // required — Apps Script returns opaque response
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body:    params.toString(),
  });
  // With no-cors the response is opaque; assume success and rely on localStorage
}

/** Show the success state and hide the form. */
function showSuccess(formWrap, form) {
  form.setAttribute('hidden', '');

  const successEl = document.getElementById('form-success');
  if (successEl) {
    successEl.removeAttribute('hidden');
    successEl.focus();
  }

  launchConfetti();

  // Scroll success panel into view
  setTimeout(() => {
    formWrap.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, 100);
}

/** Set the submit button into loading / idle state. */
function setSubmitState(btn, loading) {
  btn.disabled = loading;
  if (loading) {
    btn.classList.add('is-loading');
    btn.setAttribute('aria-busy', 'true');
  } else {
    btn.classList.remove('is-loading');
    btn.removeAttribute('aria-busy');
  }
}

/** Wire up real-time validation on blur for each field. */
function attachInlineValidation(fields) {
  fields.forEach(({ name, input, errorEl }) => {
    // Validate on blur (after user leaves the field)
    input.addEventListener('blur', () => {
      validateField(name, input, errorEl);
    });

    // Clear error on input (while user is typing)
    const eventType = name === 'age_confirmed' ? 'change' : 'input';
    input.addEventListener(eventType, () => {
      if (input.classList.contains('is-error')) {
        validateField(name, input, errorEl);
      }
    });
  });
}

/** Main init — called from main.js */
export function initForm() {
  const form     = document.getElementById('registration-form');
  const formWrap = document.querySelector('.registration__form-wrap');
  if (!form) return;

  // Field definitions
  const fields = [
    { name: 'name',          input: document.getElementById('f-name'),  errorEl: document.getElementById('err-name')  },
    { name: 'email',         input: document.getElementById('f-email'), errorEl: document.getElementById('err-email') },
    { name: 'phone',         input: document.getElementById('f-phone'), errorEl: document.getElementById('err-phone') },
    { name: 'age_confirmed', input: document.getElementById('f-age'),   errorEl: document.getElementById('err-age')   },
  ].filter(f => f.input && f.errorEl);

  const submitBtn = document.getElementById('submit-btn');

  // Attach real-time validation
  attachInlineValidation(fields);

  // Phone: format as user types (Mexican style)
  const phoneInput = document.getElementById('f-phone');
  if (phoneInput) {
    phoneInput.addEventListener('input', () => {
      // Keep only digits and common separators
      phoneInput.value = phoneInput.value.replace(/[^\d\s\-().+]/g, '');
    });
  }

  // Form submission
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    // Validate all fields
    let allValid = true;
    fields.forEach(f => {
      if (!validateField(f.name, f.input, f.errorEl)) {
        allValid = false;
      }
    });

    if (!allValid) {
      // Focus the first invalid field
      const firstInvalid = fields.find(f => f.input.classList.contains('is-error'));
      if (firstInvalid) firstInvalid.input.focus();
      return;
    }

    const data = {
      name:          document.getElementById('f-name').value.trim(),
      email:         document.getElementById('f-email').value.trim().toLowerCase(),
      phone:         document.getElementById('f-phone').value.trim(),
      age_confirmed: document.getElementById('f-age').checked,
      event:         'Festival Por Tu Mexicali',
      event_date:    '2025-05-09',
    };

    setSubmitState(submitBtn, true);

    try {
      // Always backup locally first (survives network errors)
      backupToLocalStorage(data);

      // Send to Google Sheets (fire-and-forget with no-cors)
      postToSheets(data).catch(err => {
        console.warn('Google Sheets POST falló (datos guardados localmente):', err);
      });

      showSuccess(formWrap, form);

    } catch (err) {
      // TODO: show a proper server error toast/banner when backend is wired
      console.error('Error al registrar:', err);

      // Re-enable the form so the user can retry
      setSubmitState(submitBtn, false);

      // Display a generic error beneath the button
      const existingError = form.querySelector('.form-server-error');
      if (!existingError) {
        const errBanner = document.createElement('p');
        errBanner.className = 'field-error form-server-error';
        errBanner.setAttribute('role', 'alert');
        errBanner.textContent =
          'Ocurrió un error al enviar tu registro. Tu información fue guardada localmente. Intenta de nuevo.';
        submitBtn.insertAdjacentElement('afterend', errBanner);
      }
    }
  });
}
