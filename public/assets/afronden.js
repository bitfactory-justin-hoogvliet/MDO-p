// Afrondscherm: toont wat naar het EPD gaat en vraagt de gestructureerde export op bij PHP.
(function () {
  'use strict';
  var M = window.MDO;
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(s) { return document.querySelector(s); }

  var result = null;
  try { result = JSON.parse(sessionStorage.getItem('mdo:' + M.slug + ':result') || 'null'); } catch (e) { result = null; }
  if (!result) { $('#empty').hidden = false; return; }
  $('#done').hidden = false;

  var s = result.stats;
  $('#stats').innerHTML =
    '<li><b>' + s.accepted + '</b> geaccepteerd</li><li><b>' + s.edited + '</b> aangepast</li>' +
    '<li><b>' + s.deleted + '</b> verwijderd</li><li class="' + (s.open ? 'warn' : '') + '"><b>' + s.open + '</b> niet beoordeeld</li>';

  // MDO-rapport zoals het in het EPD zou staan
  $('#out-mdo').innerHTML = result.topics.length ? result.topics.map(function (t, i) {
    var h = '<h3>' + (i + 1) + '. ' + esc(t.titel) + '</h3>';
    if (t.probleem) h += '<p><b>Probleem:</b> ' + esc(t.probleem) + '</p>';
    t.inbreng.forEach(function (x) { h += '<p><b>Inbreng ' + esc(x.spreker) + ':</b> ' + esc(x.tekst) + '</p>'; });
    if (t.besluit) h += '<p><b>Besluit:</b> ' + esc(t.besluit) + '</p>';
    if (t.acties.length) {
      h += '<ul class="acties">' + t.acties.map(function (a) {
        return '<li><b>Actie:</b> ' + esc(a.tekst) + ' <span class="muted">— ' + esc(a.verantwoordelijke || 'geen verantwoordelijke') + (a.deadline ? ', uiterlijk ' + esc(a.deadline) : '') + '</span></li>';
      }).join('') + '</ul>';
    }
    if (t.snomed) h += '<p><span class="code">' + esc(t.snomed.code) + '</span> ' + esc(t.snomed.display) + '</p>';
    return '<article class="out-topic">' + h + '</article>';
  }).join('') : '<p class="muted">Er is niets uit de samenvatting overgenomen.</p>';

  // Levensverhaal met markering van wat nieuw of gewijzigd is
  var TAG = { nieuw: '<span class="tag tag-new">✦ Nieuw</span> ', vervangen: '<span class="tag tag-repl">↻ Vervangen</span> ', aangepast: '<span class="tag tag-edit">✎ Aangepast</span> ' };
  $('#out-bio').innerHTML = result.biografie.map(function (b) {
    return '<li class="' + (b.herkomst !== 'bestaand' ? 'changed' : '') + '">' + (TAG[b.herkomst] || '') + esc(b.tekst) + '</li>';
  }).join('');

  // Export ophalen bij PHP (zo ziet het API-contract eruit)
  var data = null, fmt = 'fhir';
  function showCode() {
    var code = $('#out-code');
    code.textContent = data ? JSON.stringify(data[fmt], null, 2) : 'Export kon niet worden opgehaald.';
    document.querySelectorAll('.tabs-inline button').forEach(function (b) { b.classList.toggle('active', b.dataset.fmt === fmt); b.setAttribute('aria-selected', b.dataset.fmt === fmt); });
  }
  fetch(M.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(result) })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (d) { data = d; showCode(); })
    .catch(function () { data = null; showCode(); });

  document.querySelectorAll('.tabs-inline button').forEach(function (b) {
    b.addEventListener('click', function () { fmt = b.dataset.fmt; showCode(); });
  });
  $('#copy').addEventListener('click', function () {
    var btn = this, txt = $('#out-code').textContent;
    (navigator.clipboard ? navigator.clipboard.writeText(txt) : Promise.reject()).then(function () { btn.textContent = 'Gekopieerd ✓'; }, function () { btn.textContent = 'Selecteer de tekst en kopieer met Cmd/Ctrl+C'; });
    setTimeout(function () { btn.textContent = 'Kopieer'; }, 2500);
  });
  $('#download').addEventListener('click', function () {
    var blob = new Blob([$('#out-code').textContent], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = M.slug + '-' + fmt + '.json';
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
  });
})();
