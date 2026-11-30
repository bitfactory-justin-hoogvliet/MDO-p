<?php
declare(strict_types=1);
require __DIR__ . '/../src/View.php';

// Voorbeeld van het transcript-formaat, gehaald uit het eerste scenario (zo blijft het altijd kloppen).
$example = null;
foreach (ScenarioParser::summaries() as $it) {
    if ($it['scenario']) {
        $example = $it['scenario'];
        break;
    }
}
$input = $example ? [
    'patient' => ['naam' => $example['patient']['naam'], 'geboortedatum' => $example['patient']['geboortedatum'], 'dossiernummer' => $example['patient']['dossiernummer']],
    'deelnemers' => array_slice($example['deelnemers'], 0, 2),
    'transcript' => array_map(
        static fn($l) => ['tijd' => $l['tijd'], 'spreker' => $l['spreker'], 'tekst' => $l['tekst']],
        array_slice($example['transcript'], 0, 3)
    ),
] : [];

View::header('Over het idee');
?>
<main class="page about">
  <h1>Over het idee</h1>
  <p class="lead">Dit prototype laat zien <em>hoe</em> de MDO-assistent zou werken. Hieronder staat wat er achter de schermen bij hoort.</p>

  <section class="panel">
    <h2>1. Het MDO-proces: nu en straks</h2>
    <div class="compare">
      <div>
        <h3>Nu</h3>
        <ol>
          <li>Het MDO wordt gepland; deelnemers staan in de agenda.</li>
          <li>Tijdens het overleg maakt iemand aantekeningen.</li>
          <li>Na afloop typt iemand de samenvatting en acties in het EPD.</li>
          <li>Het levensverhaal van de cliënt wordt zelden bijgewerkt.</li>
        </ol>
      </div>
      <div>
        <h3>Straks</h3>
        <ol>
          <li>Het MDO wordt gepland zoals altijd.</li>
          <li>Het gesprek wordt getranscribeerd door het bestaande systeem.</li>
          <li><b>Start MDO-assistent</b> in het EPD: voorstel voor samenvatting, acties, SNOMED en levensverhaal.</li>
          <li>De zorgverlener controleert in één scherm en rondt af. Het EPD wordt bijgewerkt.</li>
        </ol>
      </div>
    </div>
    <p class="muted">De knop staat in het MDO-blok van het patiëntdossier (zie de EPD-pagina van de demo).</p>
  </section>

  <section class="panel">
    <h2>2. Wat doet de assistent?</h2>
    <ol class="tiles">
      <li><b>Onderwerpen</b><span>Zinnen over hetzelfde thema worden gegroepeerd, bijvoorbeeld nachtelijke onrust.</span></li>
      <li><b>Besluiten &amp; acties</b><span>Per onderwerp: probleem, inbreng, besluit en actie met verantwoordelijke.</span></li>
      <li><b>Levensverhaal</b><span>Nieuwe informatie over levensloop, voorkeuren en familie, vergeleken met wat er al staat. Dubbel of tegenstrijdig wordt gemarkeerd.</span></li>
      <li><b>SNOMED</b><span>Per probleem één tot drie suggesties. De zorgverlener kiest of slaat over.</span></li>
    </ol>
    <p class="note"><b>De zorgverlener beslist altijd.</b> Niets gaat naar het EPD zonder dat het is geaccepteerd of aangepast.</p>
  </section>

  <section class="panel">
    <h2>3. Beveiliging en rechten <span class="tag tag-draft">voorstel</span></h2>
    <ul>
      <li><b>Alleen tekst, geen audio</b> wordt verwerkt en bewaard.</li>
      <li>Versleuteld opgeslagen en versleuteld verzonden.</li>
      <li>Elke inzage en wijziging wordt gelogd.</li>
      <li>De bewaartermijn volgt die van het MDO-verslag in het EPD.</li>
    </ul>
    <table class="matrix">
      <thead><tr><th>Wie</th><th>Transcript zien</th><th>Samenvatting bewerken</th><th>Naar EPD schrijven</th></tr></thead>
      <tbody>
        <tr><td>Zorgverlener in het team</td><td>Ja</td><td>Ja</td><td>Ja</td></tr>
        <tr><td>Zorgverlener buiten het team</td><td>Nee</td><td>Nee</td><td>Nee</td></tr>
        <tr><td>Beheerder (technisch)</td><td>Nee</td><td>Nee</td><td>Nee, alleen logging</td></tr>
      </tbody>
    </table>
    <p class="muted">Dit zijn uitgangspunten om te bespreken, geen vastgesteld beleid. Afstemming met de functionaris gegevensbescherming is nodig.</p>
  </section>

  <section class="panel">
    <h2>4. Van prototype naar echte koppeling</h2>
    <ol class="roadmap">
      <li class="now"><b>Nu: demo</b><span>Dit prototype met verzonnen data. Doel: het idee laten zien en feedback ophalen.</span></li>
      <li><b>MVP: losse webtool</b><span>Zonder EPD-koppeling. Invoer: JSON met patiënt en transcript. Uitvoer: pagina met samenvatting en levensverhaal. Test met gesimuleerde transcripten en vraag zorgverleners of het klopt.</span></li>
      <li><b>Iteratie</b><span>Feedback verwerken: duidelijkere acties, minder tekst, betere structuur.</span></li>
      <li><b>Integratie</b><span>Pas na bewezen waarde koppelen met een testomgeving van het EPD via de officiële API's.</span></li>
    </ol>
  </section>

  <section class="panel">
    <h2>5. API-contract (voorbeeld)</h2>
    <p>Invoer: patiënt, deelnemers en transcript als JSON.</p>
    <pre class="code-block"><?= View::e(json_encode($input, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES)) ?></pre>
    <p>Uitvoer: patiënt, beslissingen, acties en SNOMED-codes, als eenvoudige JSON of FHIR-bundel. Het voorbeeld ziet u aan het einde van de demo, op de afrondpagina.</p>
  </section>

  <p><a class="btn" href="index.php">← Naar de demo</a></p>
</main>
<?php View::footer(); ?>
