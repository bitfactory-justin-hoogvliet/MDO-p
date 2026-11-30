// Controlescherm: transcript | MDO-samenvatting | levensverhaal.
// Alles komt uit window.MDO.scenario (mockdata); de keuzes van de zorgverlener staan in sessionStorage.
(function () {
  'use strict';
  var M = window.MDO, S = M.scenario;
  var KEY = 'mdo:' + M.slug;

  // ---------- hulpfuncties ----------
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function fmt(sec) { return ('0' + Math.floor(sec / 60)).slice(-2) + ':' + ('0' + (sec % 60)).slice(-2); }
  function toSec(t) { var m = /^(\d+):(\d\d)$/.exec(t || ''); return m ? (+m[1]) * 60 + (+m[2]) : null; }
  function norm(s) { return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim(); }

  // ---------- blokken die beoordeeld moeten worden ----------
  var blocks = [];       // {id, kind, label, topic, orig}
  var byId = {};
  function addBlock(b) { blocks.push(b); byId[b.id] = b; }

  S.onderwerpen.forEach(function (t) {
    addBlock({ id: t.id + '.probleem', kind: 'text', label: 'Probleem', topic: t.id, orig: t.probleem });
    if (t.inbreng.length) {
      addBlock({
        id: t.id + '.inbreng', kind: 'inbreng', label: 'Inbreng', topic: t.id,
        orig: t.inbreng.map(function (i) { return (i.spreker ? i.spreker + ': ' : '') + i.tekst; }).join('\n')
      });
    }
    if (t.besluit) addBlock({ id: t.id + '.besluit', kind: 'text', label: 'Besluit', topic: t.id, orig: t.besluit });
    t.acties.forEach(function (a, i) {
      addBlock({ id: t.id + '.actie.' + i, kind: 'actie', label: 'Actie', topic: t.id, orig: { tekst: a.tekst, verantwoordelijke: a.verantwoordelijke, deadline: a.deadline } });
    });
    if (t.snomedOpties && t.snomedOpties.length) {
      addBlock({ id: t.id + '.snomed', kind: 'snomed', label: 'SNOMED', topic: t.id, orig: t.snomedOpties });
    }
  });
  S.voorstellen.forEach(function (v) {
    addBlock({ id: v.id, kind: 'bio', label: v.type, topic: null, orig: v.nieuw, voorstel: v });
  });

  // ---------- toestand ----------
  var st = {};
  try { st = JSON.parse(sessionStorage.getItem(KEY) || '{}') || {}; } catch (e) { st = {}; }
  var editing = null, editNote = '', activeLine = null;

  function save() { try { sessionStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* geen opslag: demo werkt gewoon door */ } }
  function status(id) { return (st[id] && st[id].status) || 'pending'; }
  function value(id) { return st[id] && st[id].value !== undefined ? st[id].value : byId[id].orig; }
  function setStatus(id, s, v) {
    if (s === 'pending') { delete st[id]; } else { st[id] = { status: s }; if (v !== undefined) st[id].value = v; }
    save();
  }
  function reviewed(id) { return status(id) !== 'pending'; }

  // ---------- transcript ----------
  var speakers = [];
  function speakerIndex(name) {
    var i = speakers.indexOf(name);
    if (i < 0) { speakers.push(name); i = speakers.length - 1; }
    return i % 8;
  }
  function roleOf(name) {
    var n = norm(name), found = '';
    S.deelnemers.forEach(function (d) { if (n && norm(d.naam).indexOf(n) >= 0) found = d.naam + ' — ' + d.rol; });
    return found;
  }
  function renderTranscript() {
    $('#transcript').innerHTML = S.transcript.map(function (l) {
      var sp = l.spreker ? '<span class="spk sp' + speakerIndex(l.spreker) + '" title="' + esc(roleOf(l.spreker)) + '">' + esc(l.spreker) + '</span>' : '';
      return '<div class="tl" data-sec="' + l.sec + '"><span class="time">' + esc(l.tijd) + '</span>' + sp + '<span class="txt">' + esc(l.tekst) + '</span></div>';
    }).join('');
  }
  function scrollColTo(col, el, offset) {
    if (!col || !el) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    col.scrollTo({ top: Math.max(0, el.offsetTop - (offset || 0)), behavior: reduce ? 'auto' : 'smooth' });
  }
  function clearHl() { $$('#transcript .tl.hl, #transcript .tl.hl-one').forEach(function (e) { e.classList.remove('hl', 'hl-one'); }); }
  function highlightRange(van, tot) {
    clearHl();
    if (van == null || tot == null) return;
    var first = null;
    $$('#transcript .tl').forEach(function (l) {
      var s = +l.dataset.sec;
      if (s >= van && s <= tot) { l.classList.add('hl'); if (!first) first = l; }
    });
    showTab('transcript', true);
    scrollColTo($('#transcript'), first, 60);
  }
  function highlightLine(sec) {
    clearHl();
    var target = null;
    $$('#transcript .tl').forEach(function (l) { if (+l.dataset.sec <= sec) target = l; });
    if (target) { target.classList.add('hl-one'); }
    showTab('transcript', true);
    scrollColTo($('#transcript'), target, 80);
  }

  // ---------- samenvatting (midden) ----------
  function actionButtons(id) {
    var s = status(id);
    if (s === 'pending') {
      return '<button type="button" class="btn small ok" data-act="accept" data-id="' + id + '">✓ Accepteren</button>' +
             '<button type="button" class="btn small ghost" data-act="edit" data-id="' + id + '">✎ Aanpassen</button>' +
             '<button type="button" class="btn small ghost danger" data-act="del" data-id="' + id + '">✕ Verwijderen</button>';
    }
    if (s === 'deleted') return '<button type="button" class="btn small ghost" data-act="undo" data-id="' + id + '">↶ Ongedaan maken</button>';
    return '<button type="button" class="btn small ghost" data-act="edit" data-id="' + id + '">✎ Aanpassen</button>' +
           '<button type="button" class="btn small ghost" data-act="undo" data-id="' + id + '">↶ Ongedaan maken</button>';
  }
  var STATUS_LABEL = { accepted: '✓ Geaccepteerd', edited: '✎ Aangepast', deleted: '✕ Verwijderd', 'kept-old': '✓ Bestaande zin behouden', skipped: 'Overgeslagen', pending: '' };
  function badge(id) {
    var s = status(id);
    return s === 'pending' ? '' : '<span class="status-badge s-' + s + '">' + STATUS_LABEL[s] + '</span>';
  }

  function inbrengHTML(text) {
    return '<ul class="inbreng">' + String(text).split('\n').filter(Boolean).map(function (line) {
      var m = /^([^:]{1,40}):\s*(.*)$/.exec(line);
      return '<li>' + (m ? '<b>' + esc(m[1]) + '</b> ' + esc(m[2]) : esc(line)) + '</li>';
    }).join('') + '</ul>';
  }
  function actieHTML(a) {
    var who = a.verantwoordelijke
      ? '<span class="meta">Verantwoordelijke: <b>' + esc(a.verantwoordelijke) + '</b></span>'
      : '<span class="meta warn">⚠ Verantwoordelijke ontbreekt</span>';
    var dl = a.deadline ? '<span class="meta">Deadline: <b>' + esc(a.deadline) + '</b></span>' : '<span class="meta muted">Geen deadline</span>';
    return '<div class="actie-text">' + esc(a.tekst) + '</div><div class="metas">' + who + dl + '</div>';
  }
  function editHTML(b) {
    var v = value(b.id), id = b.id, note = editNote ? '<p class="edit-note">' + esc(editNote) + '</p>' : '';
    var fields;
    if (b.kind === 'actie') {
      fields = '<label>Wat moet er gebeuren?<input type="text" data-field="tekst" value="' + esc(v.tekst) + '"></label>' +
               '<label>Verantwoordelijke<input type="text" data-field="verantwoordelijke" value="' + esc(v.verantwoordelijke) + '" placeholder="Naam"></label>' +
               '<label>Deadline<input type="text" data-field="deadline" value="' + esc(v.deadline) + '" placeholder="dd-mm-jjjj"></label>';
    } else if (b.kind === 'inbreng') {
      fields = '<label>Eén regel per persoon: "Naam: wat is ingebracht"<textarea rows="4" data-field="tekst">' + esc(v) + '</textarea></label>';
    } else {
      fields = '<textarea rows="3" aria-label="Tekst" data-field="tekst">' + esc(v) + '</textarea>';
    }
    return '<div class="edit" data-edit="' + id + '">' + note + fields +
           '<div class="block-actions"><button type="button" class="btn small" data-act="save" data-id="' + id + '">Opslaan</button>' +
           '<button type="button" class="btn small ghost" data-act="cancel" data-id="' + id + '">Annuleren</button></div></div>';
  }
  function snomedHTML(b) {
    var id = b.id, s = status(id), v = value(id);
    if (s === 'accepted') {
      return '<p><span class="code">' + esc(v.code) + '</span> ' + esc(v.display) + '</p>' +
             '<div class="block-actions"><button type="button" class="btn small ghost" data-act="undo" data-id="' + id + '">Wijzigen</button></div>';
    }
    if (s === 'skipped') {
      return '<p class="muted">Geen SNOMED-code gekoppeld.</p>' +
             '<div class="block-actions"><button type="button" class="btn small ghost" data-act="undo" data-id="' + id + '">Wijzigen</button></div>';
    }
    return '<fieldset class="snomed-opts"><legend class="sr">Kies de passende SNOMED-code</legend>' +
      b.orig.map(function (o) {
        return '<label class="opt"><input type="radio" name="sn-' + id + '" data-act="snomed-pick" data-id="' + id + '" data-code="' + esc(o.code) + '">' +
               '<span class="code">' + esc(o.code) + '</span> <span>' + esc(o.display) + '</span></label>';
      }).join('') + '</fieldset>' +
      '<div class="block-actions"><button type="button" class="btn small ghost" data-act="snomed-skip" data-id="' + id + '">Geen van deze — overslaan</button></div>';
  }
  function blockHTML(b) {
    var id = b.id, s = status(id);
    var body;
    if (editing === id) {
      body = editHTML(b);
    } else if (b.kind === 'snomed') {
      body = snomedHTML(b);
    } else {
      var v = value(id);
      body = '<div class="block-body">' + (b.kind === 'actie' ? actieHTML(v) : b.kind === 'inbreng' ? inbrengHTML(v) : '<p>' + esc(v) + '</p>') + '</div>' +
             '<div class="block-actions">' + actionButtons(id) + '</div>';
    }
    return '<div class="block s-' + s + ' k-' + b.kind + '" data-block="' + id + '" tabindex="-1">' +
           '<div class="block-head"><span class="label">' + esc(b.label) + '</span>' + badge(id) + '</div>' + body + '</div>';
  }
  function topicRemaining(tid) { return blocks.filter(function (b) { return b.topic === tid && !reviewed(b.id); }).length; }

  function renderSummary() {
    var html = S.onderwerpen.map(function (t, i) {
      var hasDecision = !!t.besluit;
      return '<article class="topic" id="topic-' + t.id + '" data-topic="' + t.id + '">' +
        '<header class="topic-head"><h3><span class="topic-num">' + (i + 1) + '</span> ' + esc(t.titel) + '</h3>' +
        (t.van != null ? '<button type="button" class="link" data-act="show-topic" data-topic="' + t.id + '">Toon in transcript (' + fmt(t.van) + '–' + fmt(t.tot) + ')</button>' : '') +
        '</header>' +
        blocks.filter(function (b) { return b.topic === t.id && b.kind !== 'actie' && b.kind !== 'snomed'; }).map(blockHTML).join('') +
        (hasDecision ? '' : '<div class="block k-none"><div class="block-head"><span class="label">Besluit</span></div><p class="muted">Geen besluit genomen in dit overleg.</p></div>') +
        blocks.filter(function (b) { return b.topic === t.id && b.kind === 'actie'; }).map(blockHTML).join('') +
        blocks.filter(function (b) { return b.topic === t.id && b.kind === 'snomed'; }).map(blockHTML).join('') +
        '</article>';
    }).join('');
    $('#summary').innerHTML = html;
  }
  function renderNav() {
    $('#topic-nav').innerHTML = S.onderwerpen.map(function (t, i) {
      var rest = topicRemaining(t.id);
      return '<button type="button" class="chip-btn' + (rest === 0 ? ' done' : '') + '" data-act="goto-topic" data-topic="' + t.id + '">' +
             (rest === 0 ? '✓ ' : '<span class="open-dot" aria-hidden="true"></span>') + (i + 1) + '. ' + esc(t.titel) +
             (rest ? ' <span class="muted">(' + rest + ' open)</span>' : '') + '</button>';
    }).join('');
  }

  // ---------- levensverhaal (rechts) ----------
  function bioCard(b) {
    var v = b.voorstel, id = b.id, s = status(id), cur = value(id), tag, body, btns;
    var src = v.bron ? '<button type="button" class="link" data-act="show-line" data-sec="' + toSec(v.bron) + '">Bron ' + esc(v.bron) + '</button>' : '';
    if (editing === id) {
      return '<div class="bio-card s-' + s + '" data-block="' + id + '" tabindex="-1">' + editHTML(b) + '</div>';
    }
    if (v.type === 'nieuw') {
      tag = '<span class="tag tag-new">✦ Nieuw</span>';
      body = '<p class="bio-new">' + esc(cur) + '</p>';
    } else if (v.type === 'vervangt') {
      tag = '<span class="tag tag-repl">↻ Vervangt</span>';
      body = '<p class="bio-old"><s>' + esc(v.oud) + '</s></p><p class="bio-new">' + esc(cur) + '</p>';
    } else {
      tag = '<span class="tag tag-conf">⚠ Let op: tegenstrijdig</span>';
      body = '<div class="conflict"><div><span class="mini">Nu in het EPD</span><p class="bio-old">' + esc(v.oud) + '</p></div>' +
             '<div><span class="mini">Uit dit overleg</span><p class="bio-new">' + esc(cur) + '</p></div></div>';
    }
    if (v.type === 'tegenstrijdig' && s === 'pending') {
      btns = '<button type="button" class="btn small ghost" data-act="keep-old" data-id="' + id + '">Oud houden</button>' +
             '<button type="button" class="btn small ok" data-act="accept" data-id="' + id + '">Nieuw nemen</button>' +
             '<button type="button" class="btn small ghost" data-act="edit" data-id="' + id + '">✎ Aanpassen</button>';
    } else {
      btns = actionButtons(id);
    }
    return '<div class="bio-card t-' + v.type + ' s-' + s + '" data-block="' + id + '" tabindex="-1">' +
           '<div class="block-head">' + tag + badge(id) + src + '</div>' + body + '<div class="block-actions">' + btns + '</div></div>';
  }
  // Koppelt elke bestaande zin aan het voorstel dat hem vervangt of tegenspreekt; de rest staat los.
  function bioLayout() {
    var props = blocks.filter(function (b) { return b.kind === 'bio'; });
    var used = {};
    var slots = S.biografie.map(function (zin) {
      var p = props.filter(function (b) { return b.voorstel.type !== 'nieuw' && norm(b.voorstel.oud) === norm(zin) && !used[b.id]; })[0];
      if (p) used[p.id] = true;
      return { zin: zin, p: p || null };
    });
    return { slots: slots, rest: props.filter(function (b) { return !used[b.id]; }) };
  }
  function renderBio() {
    var lay = bioLayout();
    var html = '<ul class="bio-list">' + lay.slots.map(function (sl) {
      return sl.p ? '<li class="with-card">' + bioCard(sl.p) + '</li>' : '<li class="bio-existing">' + esc(sl.zin) + '</li>';
    }).join('') + '</ul>';
    var rest = lay.rest;
    if (rest.length) {
      html += '<h3 class="bio-sub">Nieuw voorgesteld uit dit overleg</h3>' + rest.map(bioCard).join('');
    }
    if (!S.biografie.length && !rest.length) html = '<p class="muted">Geen levensverhaal en geen voorstellen.</p>';
    $('#bio').innerHTML = html;
  }

  // ---------- voortgang ----------
  function renderProgress() {
    var total = blocks.length, done = blocks.filter(function (b) { return reviewed(b.id); }).length;
    $('#progress-count').textContent = done + ' van ' + total + ' beoordeeld';
    $('#progress-bar').style.width = (total ? Math.round(done * 100 / total) : 100) + '%';
    var fin = $('#finish');
    fin.classList.toggle('pulse', done === total);
    fin.textContent = done === total ? 'Afronden →' : 'Afronden (' + (total - done) + ' open) →';
  }

  function renderAll() {
    var focusKey = null, ae = document.activeElement;
    if (ae && ae.dataset && ae.dataset.act && ae.dataset.id) focusKey = '[data-act="' + ae.dataset.act + '"][data-id="' + ae.dataset.id + '"]';
    var tops = ['summary', 'bio'].map(function (i) { return $('#' + i).scrollTop; });
    renderSummary(); renderBio(); renderNav(); renderProgress();
    $('#summary').scrollTop = tops[0]; $('#bio').scrollTop = tops[1];
    if (editing) {
      var f = $('[data-edit="' + editing + '"] [data-field]');
      if (f) f.focus();
    } else if (focusKey) {
      var again = $(focusKey);
      if (again) again.focus();
    }
  }

  // ---------- tabs op smalle schermen ----------
  function showTab(name, onlyIfNarrow) {
    if (onlyIfNarrow && window.innerWidth > 1100) return;
    $('.columns').dataset.tab = name;
    $$('.tabs button').forEach(function (b) { b.classList.toggle('active', b.dataset.tab === name); b.setAttribute('aria-selected', b.dataset.tab === name); });
  }

  // ---------- resultaat voor het afrondscherm ----------
  function buildResult() {
    function kept(id) { var s = status(id); return s === 'accepted' || s === 'edited'; }
    var review = [];
    blocks.forEach(function (b) {
      var v = value(b.id), s = status(b.id), tekst;
      if (b.kind === 'actie') tekst = v.tekst + (v.verantwoordelijke ? ' (' + v.verantwoordelijke + ')' : '');
      else if (b.kind === 'snomed') tekst = s === 'accepted' ? v.code + ' ' + v.display : 'Geen code';
      else tekst = String(v).replace(/\n/g, ' · ');
      var t = S.onderwerpen.filter(function (x) { return x.id === b.topic; })[0];
      review.push({
        label: b.kind === 'bio' ? 'Levensverhaal' : b.label, onderwerp: t ? t.titel : '',
        status: s, tekst: tekst, type: b.voorstel ? b.voorstel.type : ''
      });
    });
    var topics = S.onderwerpen.map(function (t) {
      var inbreng = kept(t.id + '.inbreng') ? String(value(t.id + '.inbreng')).split('\n').filter(Boolean).map(function (l) {
        var m = /^([^:]{1,40}):\s*(.*)$/.exec(l); return m ? { spreker: m[1], tekst: m[2] } : { spreker: '', tekst: l };
      }) : [];
      var acties = [];
      t.acties.forEach(function (a, i) { if (kept(t.id + '.actie.' + i)) acties.push(value(t.id + '.actie.' + i)); });
      var sn = byId[t.id + '.snomed'];
      return {
        id: t.id, titel: t.titel,
        probleem: kept(t.id + '.probleem') ? value(t.id + '.probleem') : '',
        inbreng: inbreng,
        besluit: byId[t.id + '.besluit'] && kept(t.id + '.besluit') ? value(t.id + '.besluit') : '',
        acties: acties,
        snomed: sn && status(sn.id) === 'accepted' ? value(sn.id) : null
      };
    }).filter(function (t) { return t.probleem || t.inbreng.length || t.besluit || t.acties.length; });

    var lay = bioLayout(), bio = [];
    lay.slots.forEach(function (sl) {
      if (sl.p && kept(sl.p.id)) bio.push({ tekst: value(sl.p.id), herkomst: status(sl.p.id) === 'edited' ? 'aangepast' : 'vervangen' });
      else bio.push({ tekst: sl.zin, herkomst: 'bestaand' });
    });
    lay.rest.forEach(function (b) { if (kept(b.id)) bio.push({ tekst: value(b.id), herkomst: status(b.id) === 'edited' ? 'aangepast' : 'nieuw' }); });

    var stats = { total: blocks.length, accepted: 0, edited: 0, deleted: 0, open: 0 };
    blocks.forEach(function (b) {
      var s = status(b.id);
      // "Oud houden" en "Overslaan" zijn bewuste keuzes zonder wijziging: ze tellen als geaccepteerd.
      if (s === 'accepted' || s === 'kept-old' || s === 'skipped') stats.accepted++;
      else if (s === 'edited') stats.edited++;
      else if (s === 'deleted') stats.deleted++;
      else stats.open++;
    });
    return { slug: M.slug, topics: topics, biografie: bio, stats: stats, review: review };
  }

  // ---------- acties ----------
  function saveEdit(id) {
    var b = byId[id], root = $('[data-edit="' + id + '"]');
    var val;
    if (b.kind === 'actie') {
      val = {};
      $$('[data-field]', root).forEach(function (f) { val[f.dataset.field] = f.value.trim(); });
      if (!val.tekst) { editNote = 'Vul in wat er moet gebeuren.'; renderAll(); return; }
    } else {
      val = $('[data-field]', root).value.trim();
      if (!val) { editNote = 'De tekst mag niet leeg zijn. Gebruik "Verwijderen" om dit blok weg te laten.'; renderAll(); return; }
    }
    editing = null; editNote = '';
    var same = JSON.stringify(val) === JSON.stringify(b.orig);
    setStatus(id, same ? 'accepted' : 'edited', same ? undefined : val);
    renderAll();
    focusBlock(id);
  }
  function focusBlock(id) { var el = $('[data-block="' + id + '"]'); if (el) el.focus({ preventScroll: true }); }

  function acceptAllOpen() {
    var n = 0;
    blocks.forEach(function (b) {
      if (reviewed(b.id)) return;
      if (b.kind === 'snomed') { setStatus(b.id, 'accepted', b.orig[0]); n++; return; }
      if (b.kind === 'actie' && !value(b.id).verantwoordelijke) return;   // blijft open: eerst invullen
      setStatus(b.id, 'accepted'); n++;
    });
    return n;
  }

  document.addEventListener('click', function (ev) {
    var el = ev.target.closest('[data-act], .tabs button, .topic-head h3');
    if (!el) return;
    if (el.matches('.tabs button')) { showTab(el.dataset.tab); return; }
    if (el.matches('.topic-head h3')) { var t = S.onderwerpen.filter(function (x) { return x.id === el.closest('.topic').dataset.topic; })[0]; if (t) highlightRange(t.van, t.tot); return; }
    var act = el.dataset.act, id = el.dataset.id;

    switch (act) {
      case 'accept':
        if (byId[id].kind === 'actie' && !value(id).verantwoordelijke) {
          editing = id; editNote = 'Vul eerst een verantwoordelijke in; zonder verantwoordelijke blijft de actie liggen.';
          renderAll(); return;
        }
        setStatus(id, 'accepted'); renderAll(); focusBlock(id); break;
      case 'edit': editing = id; editNote = ''; renderAll(); break;
      case 'cancel': editing = null; editNote = ''; renderAll(); focusBlock(id); break;
      case 'save': saveEdit(id); break;
      case 'del': setStatus(id, 'deleted'); renderAll(); focusBlock(id); break;
      case 'undo': setStatus(id, 'pending'); renderAll(); focusBlock(id); break;
      case 'keep-old': setStatus(id, 'kept-old'); renderAll(); focusBlock(id); break;
      case 'snomed-skip': setStatus(id, 'skipped'); renderAll(); focusBlock(id); break;
      case 'goto-topic':
        var card = $('#topic-' + el.dataset.topic);
        showTab('summary', true);
        scrollColTo($('#summary'), card, 8);
        var tp = S.onderwerpen.filter(function (x) { return x.id === el.dataset.topic; })[0];
        if (tp) { clearHl(); if (tp.van != null) { var first = null; $$('#transcript .tl').forEach(function (l) { var s = +l.dataset.sec; if (s >= tp.van && s <= tp.tot) { l.classList.add('hl'); if (!first) first = l; } }); scrollColTo($('#transcript'), first, 60); } }
        break;
      case 'show-topic':
        var t2 = S.onderwerpen.filter(function (x) { return x.id === el.dataset.topic; })[0];
        highlightRange(t2.van, t2.tot); break;
      case 'show-line': highlightLine(+el.dataset.sec); break;
      case 'all-accept':
        var n = acceptAllOpen();
        renderAll();
        break;
      case 'reset':
        if (window.confirm('Alle keuzes wissen en opnieuw beginnen?')) { st = {}; editing = null; save(); renderAll(); clearHl(); }
        break;
      case 'finish':
        var open = blocks.filter(function (b) { return !reviewed(b.id); }).length;
        if (open && !window.confirm('Er zijn nog ' + open + ' blokken niet beoordeeld. Die worden niet overgenomen in het dossier. Toch afronden?')) return;
        try { sessionStorage.setItem(KEY + ':result', JSON.stringify(buildResult())); } catch (e) { /* zonder opslag toont het afrondscherm een melding */ }
        window.location.href = M.next;
        break;
    }
  });
  document.addEventListener('change', function (ev) {
    var el = ev.target.closest('[data-act="snomed-pick"]');
    if (!el) return;
    var b = byId[el.dataset.id];
    var opt = b.orig.filter(function (o) { return o.code === el.dataset.code; })[0];
    setStatus(b.id, 'accepted', opt); renderAll(); focusBlock(b.id);
  });
  document.addEventListener('keydown', function (ev) {
    if (ev.key === 'Escape' && editing) { var id = editing; editing = null; editNote = ''; renderAll(); focusBlock(id); }
    if (ev.key === 'Enter' && editing && ev.target.matches('input[data-field]')) { ev.preventDefault(); saveEdit(editing); }
  });
  $('#tsearch').addEventListener('input', function () {
    var q = norm(this.value);
    $$('#transcript .tl').forEach(function (l) { l.classList.toggle('dim', !!q && norm(l.textContent).indexOf(q) < 0); });
  });

  // ---------- start ----------
  renderTranscript();
  renderAll();
  showTab('summary');
})();
