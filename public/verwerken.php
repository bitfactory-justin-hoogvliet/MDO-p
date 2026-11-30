<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

$s = View::scenario();
$slug = $s['slug'];
$n = count($s['onderwerpen']);
$stappen = [
    ['Transcript ontvangen', count($s['transcript']) . ' regels van ' . count($s['deelnemers']) . ' deelnemers'],
    ['Onderwerpen herkennen', $n . ' onderwerpen gevonden'],
    ['Besluiten en acties zoeken', 'Per onderwerp: probleem, inbreng, besluit en actie'],
    ['Levensverhaal vergelijken', count($s['voorstellen']) . ' voorstellen voor het levensverhaal'],
    ['SNOMED-suggesties zoeken', 'Per onderwerp maximaal drie suggesties'],
];

View::header('Verwerken', 2, $s);
?>
<main class="page narrow center">
  <h1>De assistent verwerkt het gesprek</h1>
  <p class="muted"><?= View::e($s['patient']['naam']) ?> · <?= View::e($s['titel']) ?></p>

  <ol class="process" id="process">
    <?php foreach ($stappen as $i => [$titel, $detail]): ?>
      <li data-step="<?= $i ?>"><span class="tick" aria-hidden="true"></span>
        <span><b><?= View::e($titel) ?></b><br><span class="muted detail"><?= View::e($detail) ?></span></span></li>
    <?php endforeach; ?>
  </ol>

  <p class="muted" id="process-note">Dit is een demonstratie: de uitkomst is vooraf ingevuld.</p>
  <p><a class="btn" id="process-next" href="<?= View::e(View::url('controle.php', ['s' => $slug])) ?>" hidden>Naar het controlescherm →</a></p>
</main>
<script>window.MDO = { slug: <?= View::json($slug) ?>, next: <?= View::json(View::url('controle.php', ['s' => $slug])) ?> };</script>
<?php View::footer('assets/verwerken.js'); ?>
