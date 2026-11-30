<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

// ---- Opslaan (POST met JSON) ----
if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    header('Content-Type: application/json; charset=utf-8');
    // Alleen echte fetch()-aanroepen van deze pagina: een formulier van een andere site kan dit type niet sturen.
    if (stripos($_SERVER['CONTENT_TYPE'] ?? '', 'application/json') !== 0) {
        http_response_code(415);
        echo View::json(['errors' => ['Ongeldig verzoek.']]);
        exit;
    }
    $in = json_decode((string) file_get_contents('php://input', false, null, 0, 400_000), true);
    if (!is_array($in) || !is_array($in['data'] ?? null)) {
        http_response_code(400);
        echo View::json(['errors' => ['Het formulier kon niet worden gelezen.']]);
        exit;
    }
    [$scenario, $errors, $warnings] = ScenarioWriter::fromForm($in['data']);
    $edit = is_string($in['slug'] ?? null) && ScenarioParser::exists($in['slug']) ? $in['slug'] : null;
    $slug = $edit ?? ScenarioWriter::slugify($scenario['titel']);
    if (!$errors && $edit === null && ScenarioParser::exists($slug)) {
        $errors[] = 'Er bestaat al een scenario met deze titel. Kies een andere titel, of open het bestaande scenario via "Bewerken" op de startpagina.';
    }
    if ($errors) {
        http_response_code(422);
        echo View::json(['errors' => $errors, 'warnings' => $warnings]);
        exit;
    }
    try {
        $saved = ScenarioWriter::save($scenario, $slug);
    } catch (ScenarioException $ex) {
        http_response_code(422);
        echo View::json(['errors' => $ex->errors]);
        exit;
    }
    echo View::json(['ok' => true, 'slug' => $saved, 'warnings' => $warnings, 'open' => View::url('epd.php', ['s' => $saved])]);
    exit;
}

// ---- Formulier tonen ----
$edit = (string) ($_GET['s'] ?? '');
$prefill = null;
if ($edit !== '') {
    $prefill = View::scenario();   // toont een nette foutpagina als het scenario niet bestaat
}

// Voorbeeld: het eerste scenario (de hoofdcasus) als "Voorbeeld invullen".
$voorbeeldSlug = ScenarioParser::exists('de-vries-nachtelijke-onrust') ? 'de-vries-nachtelijke-onrust' : (ScenarioParser::slugs()[0] ?? null);
$voorbeeld = null;
if ($voorbeeldSlug !== null) {
    try {
        $voorbeeld = ScenarioParser::load($voorbeeldSlug);
    } catch (ScenarioException) {
        $voorbeeld = null;
    }
}

/** Scenario-array → het formuliermodel dat nieuw.js gebruikt. */
function toFormModel(?array $s): array
{
    if ($s === null) {
        return [
            'titel' => '', 'datum' => '', 'patient' => ['naam' => '', 'geboortedatum' => '', 'dossiernummer' => 'DEMO-', 'afdeling' => '', 'diagnoses' => ''],
            'deelnemers' => [['naam' => '', 'rol' => ''], ['naam' => '', 'rol' => '']], 'transcript' => '', 'biografie' => '',
            'onderwerpen' => [], 'voorstellen' => [],
        ];
    }
    return [
        'titel' => $s['titel'], 'datum' => $s['datum'],
        'patient' => [
            'naam' => $s['patient']['naam'], 'geboortedatum' => $s['patient']['geboortedatum'], 'dossiernummer' => $s['patient']['dossiernummer'],
            'afdeling' => $s['patient']['afdeling'], 'diagnoses' => implode('; ', $s['patient']['diagnoses']),
        ],
        'deelnemers' => $s['deelnemers'],
        'transcript' => implode("\n", array_map(
            static fn($l) => '[' . $l['tijd'] . '] ' . ($l['spreker'] !== '' ? $l['spreker'] . ': ' : '') . $l['tekst'],
            $s['transcript']
        )),
        'biografie' => implode("\n", $s['biografie']),
        'onderwerpen' => array_map(static fn($t) => [
            'titel' => $t['titel'], 'probleem' => $t['probleem'],
            'inbreng' => implode("\n", array_map(static fn($i) => ($i['spreker'] !== '' ? $i['spreker'] . ': ' : '') . $i['tekst'], $t['inbreng'])),
            'besluit' => $t['besluit'], 'acties' => $t['acties'],
            'van' => $t['van'] !== null ? ScenarioParser::fromSeconds((int) $t['van']) : '',
            'tot' => $t['tot'] !== null ? ScenarioParser::fromSeconds((int) $t['tot']) : '',
            'snomed' => $t['snomed'],
        ], $s['onderwerpen']),
        'voorstellen' => array_map(static fn($v) => ['type' => $v['type'], 'oud' => $v['oud'], 'nieuw' => $v['nieuw'], 'bron' => $v['bron']], $s['voorstellen']),
    ];
}

View::header($prefill ? 'Scenario bewerken' : 'Nieuw scenario');
?>
<main class="page form-page">
  <div class="form-intro">
    <h1><?= $prefill ? 'Scenario bewerken' : 'Nieuw scenario invullen' ?></h1>
    <p class="lead">
      Vul de gegevens van een <b>verzonnen</b> overleg in. Daarna kunt u het direct in de demo bekijken.
      U hoeft geen bestanden te bewerken: de pagina maakt het scenario zelf aan.
    </p>
    <p class="row">
      <?php if ($voorbeeld): ?><button type="button" class="btn secondary" id="fill-example">Voorbeeld invullen</button><?php endif; ?>
      <span class="muted">Alle namen moeten verzonnen zijn. Dossiernummers beginnen met <code>DEMO-</code>.</span>
    </p>
  </div>

  <div id="form-errors" class="alert error" role="alert" hidden></div>
  <div id="form-warnings" class="alert warn" hidden></div>
  <div id="form-done" class="alert ok" hidden></div>

  <div class="tabs-form" role="tablist" id="form-tabs">
    <button type="button" role="tab" data-step="0" class="active"><span>1</span> Patiënt &amp; deelnemers</button>
    <button type="button" role="tab" data-step="1"><span>2</span> Transcript</button>
    <button type="button" role="tab" data-step="2"><span>3</span> Onderwerpen</button>
    <button type="button" role="tab" data-step="3"><span>4</span> Levensverhaal</button>
  </div>

  <form id="scenario-form" autocomplete="off" novalidate>
    <!-- Stap 1 -->
    <section class="form-step" data-step="0">
      <h2>Patiënt &amp; deelnemers</h2>
      <div class="grid2">
        <label>Titel van het scenario<span class="hint">Bijvoorbeeld: Mevr. Pietersen – pijn bij lopen</span>
          <input type="text" data-path="titel" maxlength="150"></label>
        <label>Datum van het overleg<span class="hint">dd-mm-jjjj</span>
          <input type="text" data-path="datum" placeholder="09-10-2026" maxlength="10"></label>
        <label>Naam van de cliënt (verzonnen)
          <input type="text" data-path="patient.naam" placeholder="Mevr. A. Pietersen"></label>
        <label>Geboortedatum<span class="hint">dd-mm-jjjj</span>
          <input type="text" data-path="patient.geboortedatum" placeholder="14-03-1941" maxlength="10"></label>
        <label>Dossiernummer<span class="hint">moet met DEMO- beginnen</span>
          <input type="text" data-path="patient.dossiernummer" placeholder="DEMO-00789"></label>
        <label>Afdeling
          <input type="text" data-path="patient.afdeling" placeholder="Somatiek, afdeling De Linde"></label>
      </div>
      <label>Diagnoses<span class="hint">Meerdere? Zet er een puntkomma tussen.</span>
        <input type="text" data-path="patient.diagnoses" placeholder="Dementie (vasculair); Hypertensie"></label>

      <h3>Deelnemers aan het overleg</h3>
      <div id="deelnemers"></div>
      <button type="button" class="btn ghost small" data-add="deelnemer">+ Deelnemer toevoegen</button>
    </section>

    <!-- Stap 2 -->
    <section class="form-step" data-step="1" hidden>
      <h2>Transcript</h2>
      <p class="hint block">Plak of typ het gesprek. <b>Eén regel per keer dat iemand iets zegt</b>, in de vorm
        <code>Achternaam: wat er gezegd wordt</code>. Een tijd mag erbij (<code>[01:25] De Wit: ...</code>), maar hoeft niet.</p>
      <textarea id="transcript" rows="14" data-path="transcript" placeholder="Bakker: Goedemiddag allemaal, we bespreken vandaag mevrouw Pietersen.&#10;Yilmaz: Ik zie dat ze 's nachts onrustig is."></textarea>
      <p class="row">
        <button type="button" class="btn secondary small" id="add-times">Tijden automatisch toevoegen</button>
        <span class="muted" id="transcript-count"></span>
      </p>
      <p class="hint block">Tip: met de tijden kunt u in stap 3 aangeven welk stuk van het gesprek bij welk onderwerp hoort.</p>
    </section>

    <!-- Stap 3 -->
    <section class="form-step" data-step="2" hidden>
      <h2>Onderwerpen</h2>
      <p class="hint block">Wat de assistent als uitkomst zou tonen. Maak per besproken onderwerp een blok. Besluit mag leeg blijven.</p>
      <div id="onderwerpen"></div>
      <button type="button" class="btn ghost" data-add="onderwerp">+ Onderwerp toevoegen</button>
      <datalist id="snomed-terms"><?php foreach (Snomed::knownTerms() as $term): ?><option value="<?= View::e($term) ?>"><?php endforeach; ?></datalist>
    </section>

    <!-- Stap 4 -->
    <section class="form-step" data-step="3" hidden>
      <h2>Levensverhaal</h2>
      <label>Bestaand levensverhaal in het EPD<span class="hint">Eén zin per regel.</span>
        <textarea rows="6" data-path="biografie" placeholder="Geboren in 1941 in Zwolle.&#10;Werkte dertig jaar als naaister."></textarea></label>

      <h3>Voorstellen van de assistent</h3>
      <p class="hint block"><b>Nieuw</b> = een zin die er nog niet in staat · <b>Vervangt</b> = verbetert een bestaande zin ·
        <b>Tegenstrijdig</b> = spreekt een bestaande zin tegen. Bij de laatste twee de bestaande zin precies overnemen.</p>
      <div id="voorstellen"></div>
      <button type="button" class="btn ghost" data-add="voorstel">+ Voorstel toevoegen</button>
    </section>

    <div class="form-nav">
      <button type="button" class="btn ghost" id="prev">← Vorige</button>
      <span class="spacer"></span>
      <button type="button" class="btn secondary" id="next">Volgende →</button>
      <button type="submit" class="btn" id="save">Opslaan &amp; bekijken in de demo</button>
    </div>
  </form>
</main>

<script>window.FORM = {
  slug: <?= View::json($prefill ? $prefill['slug'] : null) ?>,
  model: <?= View::json(toFormModel($prefill)) ?>,
  example: <?= View::json($voorbeeld ? toFormModel($voorbeeld) : null) ?>,
  endpoint: <?= View::json($prefill ? View::url('nieuw.php', ['s' => $prefill['slug']]) : 'nieuw.php') ?>
};</script>
<?php View::footer('assets/nieuw.js'); ?>
