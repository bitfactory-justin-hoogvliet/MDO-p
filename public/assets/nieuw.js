// Invulformulier voor scenario's: bouwt het formulier op uit één model en stuurt dat als JSON naar nieuw.php.
(function () {
  'use strict';
  var F = window.FORM;
  var m = JSON.parse(JSON.stringify(F.model));
  var step = 0;

  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; });
  }
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }

  // ---------- model <-> velden ----------
  function getPath(o, path) { return path.split('.').reduce(function (a, k) { return a == null ? '' : a[k]; }, o); }
  function setPath(o, path, v) {
    var ks = path.split('.'), last = ks.pop();
    ks.reduce(function (a, k) { return a[k]; }, o)[last] = v;
  }
  function fillStatic() {
    $$('[data-path]').forEach(function (el) { el.value = getPath(m, el.dataset.path) || ''; });
    updateTranscriptCount();
  }

  // ---------- dynamische lijsten ----------
  function deelnemersHTML() {
    return m.deelnemers.map(function (d, i) {
      return '<div class="row-fields" data-list="deelnemers" data-i="' + i + '">' +
        '<input type="text" aria-label="Naam" data-key="naam" value="' + esc(d.naam) + '" placeholder="Naam, bijv. S. Yilmaz">' +
        '<input type="text" aria-label="Functie" data-key="rol" value="' + esc(d.rol) + '" placeholder="Functie, bijv. Verpleegkundige">' +
        '<button type="button" class="btn ghost small danger" data-remove="deelnemers" data-i="' + i + '" aria-label="Deelnemer verwijderen">✕</button></div>';
    }).join('');
  }
  function actiesHTML(t, i) {
    return t.acties.map(function (a, j) {
      return '<div class="row-fields acties" data-list="onderwerpen" data-i="' + i + '" data-sub="acties" data-j="' + j + '">' +
        '<input type="text" aria-label="Actie" data-key="tekst" value="' + esc(a.tekst) + '" placeholder="Wat moet er gebeuren?">' +
        '<input type="text" aria-label="Verantwoordelijke" data-key="verantwoordelijke" value="' + esc(a.verantwoordelijke) + '" placeholder="Wie? (mag leeg)">' +
        '<input type="text" aria-label="Deadline" data-key="deadline" value="' + esc(a.deadline) + '" placeholder="dd-mm-jjjj" maxlength="10">' +
        '<button type="button" class="btn ghost small danger" data-remove-sub="' + i + ':' + j + '" aria-label="Actie verwijderen">✕</button></div>';
    }).join('');
  }
  function onderwerpenHTML() {
    if (!m.onderwerpen.length) return '<p class="muted">Nog geen onderwerpen. Voeg er een toe.</p>';
    return m.onderwerpen.map(function (t, i) {
      return '<fieldset class="subcard" data-list="onderwerpen" data-i="' + i + '">' +
        '<legend>Onderwerp ' + (i + 1) + '</legend>' +
        '<button type="button" class="btn ghost small danger remove-card" data-remove="onderwerpen" data-i="' + i + '">Onderwerp verwijderen</button>' +
        '<label>Titel<input type="text" data-key="titel" value="' + esc(t.titel) + '" placeholder="Bijvoorbeeld: Nachtelijke onrust"></label>' +
        '<label>Probleem<span class="hint">Eén of twee zinnen</span><textarea rows="2" data-key="probleem">' + esc(t.probleem) + '</textarea></label>' +
        '<label>Inbreng<span class="hint">Eén regel per persoon: <code>Achternaam: wat die persoon inbracht</code></span><textarea rows="3" data-key="inbreng">' + esc(t.inbreng) + '</textarea></label>' +
        '<label>Besluit<span class="hint">Mag leeg blijven als er niets besloten is</span><textarea rows="2" data-key="besluit">' + esc(t.besluit) + '</textarea></label>' +
        '<div class="field-group"><span class="group-label">Acties</span>' + actiesHTML(t, i) +
        '<button type="button" class="btn ghost small" data-add-sub="' + i + '">+ Actie toevoegen</button></div>' +
        '<div class="grid3">' +
        '<label>Fragment: van<span class="hint">mm:ss</span><input type="text" data-key="van" value="' + esc(t.van) + '" placeholder="00:15" maxlength="8"></label>' +
        '<label>Fragment: tot<span class="hint">mm:ss</span><input type="text" data-key="tot" value="' + esc(t.tot) + '" placeholder="02:40" maxlength="8"></label>' +
        '<label>SNOMED-zoekterm<span class="hint">Kies uit de lijst</span><input type="text" list="snomed-terms" data-key="snomed" value="' + esc(t.snomed) + '" placeholder="nachtelijke onrust"></label>' +
        '</div></fieldset>';
    }).join('');
  }
  function voorstellenHTML() {
    if (!m.voorstellen.length) return '<p class="muted">Nog geen voorstellen. Voeg er een toe.</p>';
    return m.voorstellen.map(function (v, i) {
      var needsOld = v.type !== 'nieuw';
      return '<fieldset class="subcard" data-list="voorstellen" data-i="' + i + '"><legend>Voorstel ' + (i + 1) + '</legend>' +
        '<button type="button" class="btn ghost small danger remove-card" data-remove="voorstellen" data-i="' + i + '">Voorstel verwijderen</button>' +
        '<div class="grid2"><label>Soort<select data-key="type" data-rerender="1">' +
        ['nieuw', 'vervangt', 'tegenstrijdig'].map(function (o) { return '<option value="' + o + '"' + (v.type === o ? ' selected' : '') + '>' + { nieuw: 'Nieuw', vervangt: 'Vervangt', tegenstrijdig: 'Tegenstrijdig' }[o] + '</option>'; }).join('') +
        '</select></label>' +
        '<label>Bron in het gesprek<span class="hint">mm:ss (mag leeg)</span><input type="text" data-key="bron" value="' + esc(v.bron) + '" placeholder="01:58" maxlength="8"></label></div>' +
        (needsOld ? '<label>Bestaande zin<span class="hint">Precies zoals die in het levensverhaal staat</span><input type="text" data-key="oud" value="' + esc(v.oud) + '"></label>' : '') +
        '<label>' + (needsOld ? 'Nieuwe zin' : 'Zin') + '<input type="text" data-key="nieuw" value="' + esc(v.nieuw) + '" placeholder="Zong vroeger in het kerkkoor."></label></fieldset>';
    }).join('');
  }
  function renderLists() {
    $('#deelnemers').innerHTML = deelnemersHTML();
    $('#onderwerpen').innerHTML = onderwerpenHTML();
    $('#voorstellen').innerHTML = voorstellenHTML();
  }

  // ---------- stappen ----------
  function showStep(n, focus) {
    step = Math.max(0, Math.min(3, n));
    $$('.form-step').forEach(function (s) { s.hidden = +s.dataset.step !== step; });
    $$('#form-tabs button').forEach(function (b) { var on = +b.dataset.step === step; b.classList.toggle('active', on); b.setAttribute('aria-selected', on); });
    $('#prev').style.visibility = step === 0 ? 'hidden' : 'visible';
    $('#next').hidden = step === 3;
    if (focus) window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  // ---------- transcript ----------
  function updateTranscriptCount() {
    var n = (m.transcript || '').split(/\n/).filter(function (l) { return l.trim(); }).length;
    $('#transcript-count').textContent = n ? n + ' regels' : '';
  }
  function addTimes() {
    var prev = -20, out = [];
    String(m.transcript || '').split(/\n/).forEach(function (line) {
      var t = line.trim();
      if (!t) return;
      var mm = /^\[(\d{1,3}):([0-5]\d)\]/.exec(t);
      var sec = mm ? (+mm[1]) * 60 + (+mm[2]) : prev + 20;
      prev = sec;
      out.push(mm ? t : '[' + ('0' + Math.floor(sec / 60)).slice(-2) + ':' + ('0' + (sec % 60)).slice(-2) + '] ' + t);
    });
    m.transcript = out.join('\n');
    $('#transcript').value = m.transcript;
    updateTranscriptCount();
  }

  // ---------- gebeurtenissen ----------
  document.addEventListener('input', function (ev) {
    var el = ev.target;
    if (el.dataset.path) { setPath(m, el.dataset.path, el.value); if (el.id === 'transcript') updateTranscriptCount(); return; }
    var card = el.closest('[data-list]');
    if (!card || !el.dataset.key) return;
    var list = m[card.dataset.list], item = list[+card.dataset.i];
    if (card.dataset.sub) item = item[card.dataset.sub][+card.dataset.j];
    item[el.dataset.key] = el.value;
    if (el.dataset.rerender) { renderLists(); }
  });
  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('button');
    if (!el) return;
    if (el.dataset.add) {
      var kind = el.dataset.add;
      if (kind === 'deelnemer') m.deelnemers.push({ naam: '', rol: '' });
      if (kind === 'onderwerp') m.onderwerpen.push({ titel: '', probleem: '', inbreng: '', besluit: '', acties: [], van: '', tot: '', snomed: '' });
      if (kind === 'voorstel') m.voorstellen.push({ type: 'nieuw', oud: '', nieuw: '', bron: '' });
      renderLists();
      var target = kind === 'deelnemer' ? $$('#deelnemers [data-key="naam"]').pop() : kind === 'onderwerp' ? $$('#onderwerpen [data-key="titel"]').pop() : $$('#voorstellen [data-key="nieuw"]').pop();
      if (target) target.focus();
    } else if (el.dataset.addSub !== undefined) {
      m.onderwerpen[+el.dataset.addSub].acties.push({ tekst: '', verantwoordelijke: '', deadline: '' });
      renderLists();
      var rows = $$('#onderwerpen [data-i="' + el.dataset.addSub + '"][data-sub="acties"] [data-key="tekst"]');
      if (rows.length) rows[rows.length - 1].focus();
    } else if (el.dataset.remove) {
      m[el.dataset.remove].splice(+el.dataset.i, 1); renderLists();
    } else if (el.dataset.removeSub) {
      var p = el.dataset.removeSub.split(':');
      m.onderwerpen[+p[0]].acties.splice(+p[1], 1); renderLists();
    } else if (el.id === 'add-times') {
      addTimes();
    } else if (el.id === 'next') {
      showStep(step + 1, true);
    } else if (el.id === 'prev') {
      showStep(step - 1, true);
    } else if (el.id === 'fill-example') {
      if (F.example && (!m.titel || window.confirm('Dit vervangt wat u nu hebt ingevuld. Doorgaan?'))) {
        m = JSON.parse(JSON.stringify(F.example));
        m.titel = F.example.titel + ' (kopie)';
        m.patient.dossiernummer = 'DEMO-90001';
        fillStatic(); renderLists(); showStep(0, true);
        var d = $('#form-done'); d.hidden = false; d.textContent = 'Voorbeeld ingevuld. Pas het aan en sla het op, of bekijk eerst de andere stappen.';
      }
    } else if (el.closest('#form-tabs')) {
      showStep(+el.dataset.step, true);
    }
  });

  // ---------- opslaan ----------
  function showList(box, items, intro) {
    if (!items || !items.length) { box.hidden = true; box.innerHTML = ''; return; }
    box.innerHTML = (intro ? '<b>' + esc(intro) + '</b>' : '') + '<ul>' + items.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>';
    box.hidden = false;
  }
  $('#scenario-form').addEventListener('submit', function (ev) {
    ev.preventDefault();
    var btn = $('#save');
    btn.disabled = true; btn.textContent = 'Opslaan…';
    $('#form-done').hidden = true;
    fetch(F.endpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ slug: F.slug, data: m }) })
      .then(function (r) { return r.json().then(function (j) { return { ok: r.ok, j: j }; }); })
      .then(function (res) {
        showList($('#form-warnings'), res.j.warnings, 'Let op (het scenario is wel opgeslagen):');
        if (!res.ok) {
          showList($('#form-errors'), res.j.errors, 'Nog niet opgeslagen. Dit moet nog aangepast worden:');
          window.scrollTo({ top: 0, behavior: 'smooth' });
          return;
        }
        showList($('#form-errors'), []);
        F.slug = res.j.slug;
        F.endpoint = 'nieuw.php?s=' + encodeURIComponent(res.j.slug);
        var d = $('#form-done');
        d.innerHTML = '✓ Opgeslagen als <code>scenarios/' + esc(res.j.slug) + '.md</code>. ' +
          '<a class="btn small" href="' + esc(res.j.open) + '">Bekijk in de demo →</a> <a class="btn small ghost" href="index.php">Naar de startpagina</a>';
        d.hidden = false;
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
      .catch(function () {
        showList($('#form-errors'), ['Opslaan is niet gelukt. Draait de demo nog (php -S)?']);
      })
      .then(function () { btn.disabled = false; btn.textContent = 'Opslaan & bekijken in de demo'; });
  });

  fillStatic(); renderLists(); showStep(0);
})();
