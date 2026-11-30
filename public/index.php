<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

$items = ScenarioParser::summaries();

View::header('Start');
?>
<main class="page">
  <section class="hero">
    <h1>Van MDO-gesprek naar dossier, zonder typewerk</h1>
    <p class="lead">
      De MDO-assistent zet het transcript van een multidisciplinair overleg om in een
      <strong>samenvatting per onderwerp</strong> (probleem, inbreng, besluit, actie),
      <strong>voorstellen voor het levensverhaal</strong> van de cliënt en
      <strong>SNOMED-suggesties</strong>. De zorgverlener controleert alles en bepaalt wat in het dossier komt.
    </p>
    <ol class="idea-flow" aria-label="Zo werkt het">
      <li><b>1</b> Start in het EPD</li>
      <li><b>2</b> Assistent verwerkt het transcript</li>
      <li><b>3</b> Zorgverlener controleert</li>
      <li><b>4</b> Terug naar het EPD</li>
    </ol>
  </section>

  <section>
    <div class="section-head">
      <h2>Kies een voorbeeldcasus</h2>
      <a class="btn secondary" href="nieuw.php">+ Nieuw scenario invullen</a>
    </div>

    <div class="cards">
      <?php foreach ($items as $it): ?>
        <?php if ($it['scenario'] === null): ?>
          <article class="card card-error">
            <h3><?= View::e($it['slug']) ?>.md</h3>
            <p>Dit bestand kan niet worden gelezen:</p>
            <ul class="errors">
              <?php foreach (array_slice($it['fout'], 0, 4) as $m): ?><li><?= View::e($m) ?></li><?php endforeach; ?>
            </ul>
          </article>
        <?php else:
            $s = $it['scenario']; ?>
          <article class="card">
            <p class="eyebrow"><?= View::e($s['datum'] !== '' ? 'MDO ' . $s['datum'] : 'MDO') ?></p>
            <h3><?= View::e($s['patient']['naam']) ?></h3>
            <p class="muted"><?= View::e($s['titel']) ?></p>
            <ul class="facts">
              <li><?= count($s['deelnemers']) ?> deelnemers</li>
              <li><?= count($s['onderwerpen']) ?> onderwerpen</li>
              <li><?= count($s['voorstellen']) ?> biografievoorstellen</li>
            </ul>
            <div class="card-actions">
              <a class="btn" href="<?= View::e(View::url('epd.php', ['s' => $it['slug']])) ?>">Start demo →</a>
              <a class="btn ghost" href="<?= View::e(View::url('nieuw.php', ['s' => $it['slug']])) ?>">Bewerken</a>
            </div>
          </article>
        <?php endif; ?>
      <?php endforeach; ?>
      <?php if (!$items): ?>
        <p>Er staan nog geen scenario's in de map <code>scenarios</code>. <a href="nieuw.php">Maak er een.</a></p>
      <?php endif; ?>
    </div>
  </section>
</main>
<?php View::footer(); ?>
