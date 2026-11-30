<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

$s = View::scenario();
// SNOMED-suggesties per onderwerp ophalen bij de (nagebootste) terminologieserver.
foreach ($s['onderwerpen'] as &$t) {
    $t['snomedOpties'] = Snomed::lookup($t['snomed']);
}
unset($t);

View::header('Controleren – ' . $s['patient']['naam'], 3, $s, 'controle');
?>
<div class="subbar">
  <div class="subbar-patient">
    <b><?= View::e($s['patient']['naam']) ?></b>
    <span class="muted">· <?= View::e($s['patient']['dossiernummer']) ?> · <?= View::e($s['titel']) ?></span>
  </div>
  <div class="subbar-progress" aria-live="polite">
    <span id="progress-count">0 van 0 beoordeeld</span>
    <span class="bar" aria-hidden="true"><span id="progress-bar"></span></span>
  </div>
  <div class="subbar-actions">
    <button type="button" class="btn ghost small" data-act="all-accept" title="Handig tijdens een demo">Alles accepteren</button>
    <button type="button" class="btn ghost small" data-act="reset">Opnieuw beginnen</button>
    <button type="button" class="btn" id="finish" data-act="finish">Afronden →</button>
  </div>
</div>

<div class="tabs" role="tablist" aria-label="Kolommen">
  <button type="button" role="tab" data-tab="transcript">Transcript</button>
  <button type="button" role="tab" data-tab="summary" class="active">Samenvatting</button>
  <button type="button" role="tab" data-tab="bio">Levensverhaal</button>
</div>

<div class="columns" data-tab="summary">
  <section class="col col-transcript" aria-labelledby="h-transcript">
    <div class="col-head">
      <h2 id="h-transcript">Transcript</h2>
      <label class="search"><span class="sr">Zoeken in transcript</span>
        <input type="search" id="tsearch" placeholder="Zoeken in transcript…" autocomplete="off">
      </label>
    </div>
    <div class="col-body" id="transcript" tabindex="0" aria-label="Transcript van het overleg"></div>
  </section>

  <section class="col col-summary" aria-labelledby="h-summary">
    <div class="col-head">
      <h2 id="h-summary">MDO-samenvatting</h2>
      <nav class="topic-nav" id="topic-nav" aria-label="Onderwerpen"></nav>
    </div>
    <div class="col-body" id="summary"></div>
  </section>

  <section class="col col-bio" aria-labelledby="h-bio">
    <div class="col-head">
      <h2 id="h-bio">Levensverhaal</h2>
      <p class="legend"><span class="tag tag-new">✦ Nieuw</span> <span class="tag tag-repl">↻ Vervangt</span> <span class="tag tag-conf">⚠ Tegenstrijdig</span></p>
    </div>
    <div class="col-body" id="bio"></div>
  </section>
</div>

<script>window.MDO = { slug: <?= View::json($s['slug']) ?>, scenario: <?= View::json($s) ?>, next: <?= View::json(View::url('afronden.php', ['s' => $s['slug']])) ?> };</script>
<?php View::footer('assets/controle.js'); ?>
