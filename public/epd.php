<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

$s = View::scenario();
$p = $s['patient'];
$slug = $s['slug'];
$last = $s['transcript'] ? end($s['transcript']) : null;

View::header('EPD – ' . $p['naam'], 1, $s);
?>
<div class="epd">
  <aside class="epd-nav" aria-label="Dossier (nagebouwd)">
    <p class="epd-logo">EPD <small>nagebouwd</small></p>
    <ul>
      <li>Overzicht</li>
      <li>Rapportage</li>
      <li class="active">Multidisciplinair overleg</li>
      <li>Levensverhaal</li>
      <li>Medicatie</li>
      <li>Zorgplan</li>
    </ul>
  </aside>

  <main class="epd-main">
    <section class="patient-head">
      <div>
        <h1><?= View::e($p['naam']) ?></h1>
        <p class="muted">
          geb. <?= View::e($p['geboortedatum']) ?> (<?= View::age($p['geboortedatum']) ?> jaar)
          · dossier <?= View::e($p['dossiernummer']) ?>
          <?= $p['afdeling'] !== '' ? '· ' . View::e($p['afdeling']) : '' ?>
        </p>
      </div>
      <ul class="chips">
        <?php foreach ($p['diagnoses'] as $d): ?><li class="chip"><?= View::e($d) ?></li><?php endforeach; ?>
      </ul>
    </section>

    <div class="epd-grid">
      <section class="panel mdo-panel">
        <p class="eyebrow">Multidisciplinair overleg<?= $s['datum'] !== '' ? ' · ' . View::e($s['datum']) : '' ?></p>
        <h2><?= View::e($s['titel']) ?></h2>

        <h3>Deelnemers <small class="muted">(uit de agenda)</small></h3>
        <ul class="people">
          <?php foreach ($s['deelnemers'] as $d): ?>
            <li><span class="avatar" aria-hidden="true"><?= View::e(mb_strtoupper(mb_substr(preg_replace('/^(Dr\.|Drs\.|Prof\.)\s*/u', '', $d['naam']) ?? $d['naam'], 0, 1))) ?></span>
                <span><b><?= View::e($d['naam']) ?></b><br><span class="muted"><?= View::e($d['rol']) ?></span></span></li>
          <?php endforeach; ?>
        </ul>

        <h3>Transcript</h3>
        <p class="status-line">
          <span class="dot ok" aria-hidden="true"></span>
          Ontvangen van het opname-/transcribeersysteem:
          <b><?= count($s['transcript']) ?> regels</b><?= $last ? ', duur ' . View::e($last['tijd']) : '' ?>.
          Er wordt geen audio opgeslagen.
        </p>

        <div class="cta">
          <a class="btn big" href="<?= View::e(View::url('verwerken.php', ['s' => $slug])) ?>">✦ Start MDO-assistent</a>
          <p class="muted">De assistent maakt een <b>voorstel</b>. Er komt niets in het dossier zonder uw akkoord.</p>
        </div>
      </section>

      <section class="panel">
        <h3>Levensverhaal <small class="muted">(zoals nu in het EPD)</small></h3>
        <ul class="bio">
          <?php foreach ($s['biografie'] as $b): ?><li><?= View::e($b) ?></li><?php endforeach; ?>
          <?php if (!$s['biografie']): ?><li class="muted">Nog geen levensverhaal vastgelegd.</li><?php endif; ?>
        </ul>

        <details class="exchange">
          <summary>Welke gegevens gaan naar de assistent?</summary>
          <table>
            <tr><th>Naam, geboortedatum, dossiernummer</th><td>Voor het koppelen van het resultaat aan het juiste dossier</td></tr>
            <tr><th>Diagnoses</th><td>Context bij het begrijpen van het gesprek</td></tr>
            <tr><th>Bestaand levensverhaal</th><td>Om nieuwe zinnen te vergelijken met wat er al staat</td></tr>
            <tr><th>Deelnemerslijst</th><td>Om spreker en functie bij uitspraken te tonen</td></tr>
            <tr><th>Transcript (tekst)</th><td>De kern: tijd, spreker en tekst</td></tr>
            <tr><th class="no">Geen audio</th><td>Alleen tekst, geen opnames</td></tr>
          </table>
        </details>
      </section>
    </div>
  </main>
</div>
<?php View::footer(); ?>
