<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

$s = View::scenario();

// POST met het resultaat van de controle → JSON terug (zo ziet het API-contract naar het EPD eruit).
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    $raw = file_get_contents('php://input', false, null, 0, 500_000);
    $in = json_decode((string) $raw, true);
    header('Content-Type: application/json; charset=utf-8');
    if (!is_array($in)) {
        http_response_code(400);
        echo View::json(['fout' => 'Geen geldig resultaat ontvangen.']);
        exit;
    }
    $clean = Fhir::cleanResult($in);
    echo View::json(['fhir' => Fhir::bundle($s, $clean), 'json' => Fhir::simple($s, $clean)]);
    exit;
}

View::header('Afronden – ' . $s['patient']['naam'], 4, $s);
?>
<main class="page wide" id="done" hidden>
  <div class="done-head">
    <h1>Klaar: dit gaat naar het EPD</h1>
    <p class="muted"><?= View::e($s['patient']['naam']) ?> · <?= View::e($s['titel']) ?></p>
    <ul class="stats" id="stats"></ul>
  </div>

  <div class="epd-grid">
    <section class="panel">
      <p class="eyebrow">Wordt opgeslagen in</p>
      <h2>MDO-rapport <small class="muted">(notitie bij het overleg)</small></h2>
      <div id="out-mdo"></div>
    </section>
    <section class="panel">
      <p class="eyebrow">Wordt opgeslagen in</p>
      <h2>Tabblad “Levensverhaal”</h2>
      <ul class="bio" id="out-bio"></ul>
      <p class="legend"><span class="tag tag-new">✦ Nieuw</span> <span class="tag tag-repl">↻ Vervangen</span> <span class="tag tag-edit">✎ Aangepast</span></p>
    </section>
  </div>

  <section class="panel">
    <h2>Gestructureerde export</h2>
    <p class="muted">Dit is wat het EPD zou ontvangen. Het is een voorbeeld, niet gevalideerd, met alleen verzonnen gegevens.</p>
    <div class="tabs-inline" role="tablist">
      <button type="button" role="tab" class="active" data-fmt="fhir">FHIR-bundel</button>
      <button type="button" role="tab" data-fmt="json">Eenvoudige JSON</button>
    </div>
    <pre class="code-block" id="out-code" tabindex="0" aria-label="Export">Laden…</pre>
    <p class="row">
      <button type="button" class="btn secondary" id="copy">Kopieer</button>
      <button type="button" class="btn secondary" id="download">Download .json</button>
      <a class="btn ghost" href="<?= View::e(View::url('controle.php', ['s' => $s['slug']])) ?>">← Terug naar controle</a>
      <a class="btn" href="index.php">Klaar · naar de startpagina</a>
    </p>
  </section>
</main>

<main class="page narrow center" id="empty" hidden>
  <h1>Er is nog niets gecontroleerd</h1>
  <p>Start bij het controlescherm en kom na het afronden hier terug.</p>
  <p><a class="btn" href="<?= View::e(View::url('controle.php', ['s' => $s['slug']])) ?>">Naar het controlescherm</a></p>
</main>

<script>window.MDO = { slug: <?= View::json($s['slug']) ?>, endpoint: <?= View::json(View::url('afronden.php', ['s' => $s['slug']])) ?> };</script>
<?php View::footer('assets/afronden.js'); ?>
