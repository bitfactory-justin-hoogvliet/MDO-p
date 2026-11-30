<?php
declare(strict_types=1);

// Gebruik:  php tests/parse-test.php
require __DIR__ . '/../src/ScenarioParser.php';
require __DIR__ . '/../src/ScenarioWriter.php';
require __DIR__ . '/../src/Snomed.php';

$fail = 0;
function check(bool $ok, string $label): void
{
    global $fail;
    echo ($ok ? '  ok    ' : '  FOUT  ') . $label . "\n";
    if (!$ok) {
        $fail++;
    }
}

echo "Alle scenario's parsen en round-trip:\n";
foreach (ScenarioParser::slugs() as $slug) {
    try {
        $s = ScenarioParser::load($slug);
        check(true, "$slug leest in (" . count($s['onderwerpen']) . ' onderwerpen, ' . count($s['transcript']) . ' regels, ' . count($s['voorstellen']) . ' voorstellen)');
        $again = ScenarioParser::parseString(ScenarioWriter::toMarkdown($s), $slug);
        check($again === $s, "$slug: writer → parser geeft identieke data");
        foreach ($s['onderwerpen'] as $t) {
            if ($t['snomed'] !== '') {
                check(count(Snomed::lookup($t['snomed'])) > 0, "$slug / {$t['titel']}: SNOMED-zoekterm \"{$t['snomed']}\" heeft suggesties");
            }
        }
    } catch (ScenarioException $e) {
        check(false, "$slug: " . implode(' | ', $e->errors));
    }
}

echo "\nSjabloon moet ook geldig zijn:\n";
try {
    ScenarioParser::parseString((string) file_get_contents(ScenarioParser::DIR . '/_sjabloon.md'), '_sjabloon');
    check(true, '_sjabloon.md leest in');
} catch (ScenarioException $e) {
    check(false, '_sjabloon.md: ' . implode(' | ', $e->errors));
}

echo "\nFoute invoer geeft duidelijke meldingen:\n";
$kapot = <<<MD
# Scenario: Kapot
## Patient
- Naam: Test
- Gebortedatum: 01-01-1950
## Onderwerpen
- Probleem: x
## Onderwerp: A
Probleem zonder streepje
- Actie: doen | Wie: ik
MD;
try {
    ScenarioParser::parseString($kapot);
    check(false, 'kapot bestand werd ten onrechte geaccepteerd');
} catch (ScenarioException $e) {
    foreach ($e->errors as $msg) {
        echo "        $msg\n";
    }
    $all = implode("\n", $e->errors);
    check(str_contains($all, 'Regel 4') && str_contains($all, 'Geboortedatum'), 'typefout in veldnaam: regelnummer + suggestie');
    check(str_contains($all, 'Regel 5') && str_contains($all, 'Onderwerp: '), 'verkeerd kopje: suggestie voor ## Onderwerp:');
    check(str_contains($all, 'Regel 8') && str_contains($all, '"- "'), 'regel zonder streepje');
    check(str_contains($all, 'Regel 9'), 'onbekend onderdeel bij actie');
    check(str_contains($all, 'Transcript') && str_contains($all, 'Dossiernummer'), 'ontbrekende verplichte onderdelen');
}

echo "\nBeveiliging:\n";
foreach (['../etc/passwd', 'a/b', 'A', '.hidden', '', '_sjabloon'] as $bad) {
    check(!ScenarioParser::exists($bad), 'slug "' . $bad . '" wordt geweigerd');
}
check(ScenarioWriter::slugify('Mevr. Pietersen – pijn bij lopen') === 'mevr-pietersen-pijn-bij-lopen', 'slugify maakt veilige bestandsnaam');
check(ScenarioWriter::slugify('../../x') === 'x', 'slugify verwijdert padtekens');

echo "\n" . ($fail === 0 ? "Alles in orde.\n" : "$fail test(s) mislukt.\n");
exit($fail === 0 ? 0 : 1);
