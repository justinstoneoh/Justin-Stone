/* ============================================================
   PrecisionForge Metal Works — Quote Page Logic
   ============================================================ */

(function () {
  'use strict';

  /* ── Material cost per cubic inch (USD) ─────────────────── */
  var MATERIAL_COST = {
    steel:      0.15,
    stainless:  0.35,
    aluminum:   0.25,
    copper:     1.20,
    brass:      0.90,
    titanium:   3.50,
    other:      0.20
  };

  /* ── Service multipliers ─────────────────────────────────── */
  var SERVICE_MULTIPLIER = {
    cnc:         1.40,
    laser:       1.25,
    pressbrake:  1.15,
    welding:     1.30,
    fabrication: 1.20,
    powdercoat:  1.10,
    assembly:    1.15,
    prototyping: 1.50
  };

  var POWDER_COAT_FLAT = 8; // $ per part

  /* ── Tolerance multipliers ───────────────────────────────── */
  var TOLERANCE_MULTIPLIER = {
    standard:  1.0,
    precision: 1.3,
    high:      1.6,
    ultra:     2.2
  };

  /* ── File management ─────────────────────────────────────── */
  var selectedFiles = [];

  /* ── Helpers ─────────────────────────────────────────────── */
  function toInches(value, unit) {
    return unit === 'mm' ? value / 25.4 : value;
  }

  function formatCurrency(n) {
    return '$' + n.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  }

  function formatSize(bytes) {
    if (bytes < 1024)        return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  /* ── Live Cost Estimator ─────────────────────────────────── */
  function calculateEstimate() {
    var material  = document.getElementById('material').value;
    var qty       = parseFloat(document.getElementById('quantity').value);
    var dimLVal   = parseFloat(document.getElementById('dimL').value);
    var dimWVal   = parseFloat(document.getElementById('dimW').value);
    var dimHVal   = parseFloat(document.getElementById('dimH').value);
    var dimsUnit  = document.getElementById('dimsUnit').value;
    var tolerance = document.getElementById('tolerance').value || 'standard';

    // Check we have enough data to estimate
    var hasData = material && qty > 0 && dimLVal > 0 && dimWVal > 0 && dimHVal > 0;

    var placeholder = document.getElementById('estimatorPlaceholder');
    var result      = document.getElementById('estimatorResult');

    if (!hasData) {
      placeholder.style.display = '';
      result.style.display = 'none';
      return;
    }

    // Convert dimensions to inches
    var L = toInches(dimLVal, dimsUnit);
    var W = toInches(dimWVal, dimsUnit);
    var H = toInches(dimHVal, dimsUnit);

    // Volume in cubic inches
    var volume = L * W * H;

    // Material cost
    var matRate    = MATERIAL_COST[material] || MATERIAL_COST.other;
    var materialCost = volume * matRate * qty;

    // Combined service multiplier (multiply each selected service together)
    var serviceCheckboxes = document.querySelectorAll('#servicesGroup input[type="checkbox"]:checked');
    var combinedMultiplier = 1.0;
    var powderCoatSelected = false;
    var servicesSelected   = serviceCheckboxes.length;

    serviceCheckboxes.forEach(function (cb) {
      var svc = cb.value;
      if (SERVICE_MULTIPLIER[svc]) {
        combinedMultiplier *= SERVICE_MULTIPLIER[svc];
      }
      if (svc === 'powdercoat') {
        powderCoatSelected = true;
      }
    });

    // Powder coat flat rate
    var powderCoatCost = powderCoatSelected ? POWDER_COAT_FLAT * qty : 0;

    // Tolerance multiplier
    var tolMultiplier = TOLERANCE_MULTIPLIER[tolerance] || 1.0;

    // Quantity discount
    var discount = 0;
    if (qty >= 100)     discount = 0.20;
    else if (qty >= 50) discount = 0.15;
    else if (qty >= 10) discount = 0.10;

    // Final calculation
    var baseWithServices = materialCost * combinedMultiplier;
    var withTolerance    = baseWithServices * tolMultiplier;
    var withPowder       = withTolerance + powderCoatCost;
    var finalCost        = withPowder * (1 - discount);

    // Range
    var low  = Math.max(150, Math.round(finalCost * 0.85));
    var high = Math.max(150, Math.round(finalCost * 1.20));

    // Display
    placeholder.style.display = 'none';
    result.style.display      = '';

    document.getElementById('priceRange').textContent =
      formatCurrency(low) + ' – ' + formatCurrency(high);

    document.getElementById('brkMaterial').textContent =
      formatCurrency(Math.round(materialCost));

    var serviceLabel = servicesSelected > 0
      ? '×' + combinedMultiplier.toFixed(2) + ' (' + servicesSelected + ' service' + (servicesSelected !== 1 ? 's' : '') + ')'
      : 'None selected';
    document.getElementById('brkServices').textContent = serviceLabel;

    var tolLabel = tolerance.charAt(0).toUpperCase() + tolerance.slice(1) +
                   ' ×' + tolMultiplier.toFixed(1);
    document.getElementById('brkTolerance').textContent = tolLabel;

    document.getElementById('brkDiscount').textContent =
      discount > 0 ? '-' + (discount * 100).toFixed(0) + '%' : 'None';
  }

  /* ── File Upload Handling ────────────────────────────────── */
  function renderFileList() {
    var list = document.getElementById('fileList');
    if (!list) return;

    // Clear previous entries safely
    while (list.firstChild) list.removeChild(list.firstChild);

    selectedFiles.forEach(function (file, index) {
      var item = document.createElement('div');
      item.className = 'file-item';

      var nameSpan = document.createElement('span');
      nameSpan.className = 'file-item__name';
      nameSpan.title = file.name;
      nameSpan.textContent = file.name;

      var sizeSpan = document.createElement('span');
      sizeSpan.className = 'file-item__size';
      sizeSpan.textContent = formatSize(file.size);

      var removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'file-item__remove';
      removeBtn.setAttribute('aria-label', 'Remove ' + file.name);
      removeBtn.setAttribute('data-index', String(index));
      removeBtn.textContent = '✕';
      removeBtn.addEventListener('click', function () {
        selectedFiles.splice(index, 1);
        renderFileList();
      });

      item.appendChild(nameSpan);
      item.appendChild(sizeSpan);
      item.appendChild(removeBtn);
      list.appendChild(item);
    });
  }

  function escapeHtml(str) {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function addFiles(files) {
    Array.prototype.forEach.call(files, function (file) {
      // Avoid duplicates by name+size
      var exists = selectedFiles.some(function (f) {
        return f.name === file.name && f.size === file.size;
      });
      if (!exists) selectedFiles.push(file);
    });
    renderFileList();
  }

  function initFileUpload() {
    var zone  = document.getElementById('fileZone');
    var input = document.getElementById('fileInput');
    if (!zone || !input) return;

    // Click on zone opens file picker (input covers zone via CSS)
    zone.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        input.click();
      }
    });

    input.addEventListener('change', function () {
      if (input.files && input.files.length > 0) {
        addFiles(input.files);
        // Reset input so same file can be re-added after removal
        input.value = '';
      }
    });

    zone.addEventListener('dragover', function (e) {
      e.preventDefault();
      zone.classList.add('dragover');
    });

    zone.addEventListener('dragleave', function () {
      zone.classList.remove('dragover');
    });

    zone.addEventListener('drop', function (e) {
      e.preventDefault();
      zone.classList.remove('dragover');
      if (e.dataTransfer && e.dataTransfer.files.length > 0) {
        addFiles(e.dataTransfer.files);
      }
    });
  }

  /* ── Form Validation & Submit ────────────────────────────── */
  function showFieldError(inputId, errorId) {
    var input = document.getElementById(inputId);
    var err   = document.getElementById(errorId);
    if (input) input.classList.add('error');
    if (err)   { err.classList.add('visible'); err.style.display = ''; }
  }

  function clearFieldError(inputId, errorId) {
    var input = document.getElementById(inputId);
    var err   = document.getElementById(errorId);
    if (input) input.classList.remove('error');
    if (err)   { err.classList.remove('visible'); }
  }

  function showServicesError() {
    var err = document.getElementById('servicesError');
    if (err) { err.classList.add('visible'); err.style.display = ''; }
  }

  function clearServicesError() {
    var err = document.getElementById('servicesError');
    if (err) err.classList.remove('visible');
  }

  function initFormValidation() {
    var form    = document.getElementById('quoteForm');
    var success = document.getElementById('quoteSuccess');
    if (!form) return;

    // Clear errors on input
    [
      ['projectName', 'projectNameError'],
      ['contactName', 'contactNameError'],
      ['contactEmail', 'contactEmailError']
    ].forEach(function (pair) {
      var el = document.getElementById(pair[0]);
      if (el) {
        el.addEventListener('input', function () { clearFieldError(pair[0], pair[1]); });
      }
    });

    document.querySelectorAll('#servicesGroup input[type="checkbox"]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var anyChecked = document.querySelectorAll('#servicesGroup input[type="checkbox"]:checked').length > 0;
        if (anyChecked) clearServicesError();
        calculateEstimate();
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var valid = true;

      // Project Name
      var projectName = document.getElementById('projectName').value.trim();
      if (!projectName) { showFieldError('projectName', 'projectNameError'); valid = false; }
      else clearFieldError('projectName', 'projectNameError');

      // Contact Name
      var contactName = document.getElementById('contactName').value.trim();
      if (!contactName) { showFieldError('contactName', 'contactNameError'); valid = false; }
      else clearFieldError('contactName', 'contactNameError');

      // Email
      var email   = document.getElementById('contactEmail').value.trim();
      var emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!email || !emailRe.test(email)) { showFieldError('contactEmail', 'contactEmailError'); valid = false; }
      else clearFieldError('contactEmail', 'contactEmailError');

      // At least one service
      var anyService = document.querySelectorAll('#servicesGroup input[type="checkbox"]:checked').length > 0;
      if (!anyService) { showServicesError(); valid = false; }
      else clearServicesError();

      if (valid) {
        form.style.display = 'none';
        success.classList.add('visible');
        success.scrollIntoView({ behavior: 'smooth', block: 'start' });
      } else {
        // Scroll to first error
        var firstError = form.querySelector('.form-control.error, .form-error.visible');
        if (firstError) {
          firstError.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
      }
    });
  }

  /* ── Wire live estimator inputs ──────────────────────────── */
  function initEstimator() {
    var watchIds = ['material', 'quantity', 'dimL', 'dimW', 'dimH', 'dimsUnit', 'tolerance'];
    watchIds.forEach(function (id) {
      var el = document.getElementById(id);
      if (el) el.addEventListener('input', calculateEstimate);
      if (el) el.addEventListener('change', calculateEstimate);
    });
    // Checkboxes handled in initFormValidation via change event
  }

  /* ── Init ────────────────────────────────────────────────── */
  document.addEventListener('DOMContentLoaded', function () {
    initFileUpload();
    initEstimator();
    initFormValidation();
  });
})();
