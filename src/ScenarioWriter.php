<?php
declare(strict_types=1);

/** Schrijft een scenario-array terug naar hetzelfde .md-formaat dat de parser leest. */
final class ScenarioWriter
{
    private const MAX_BYTES = 200_000;

    /** Maak van een formulierwaarde één nette regel zonder tekens die het formaat breken. */
    private static function one(mixed $v): string
    {
        $v = trim((string) $v);
        $v = preg_replace('/\s*\R\s*/u', ' ', $v) ?? $v;
        $v = str_replace('=>', '→', $v);
        $v = str_replace('|', '/', $v);
        return str_replace(['<!--', '-->'], '', $v);
    }

    public static function toMarkdown(array $s): string
    {
        $o = [];
        $o[] = '# Scenario: ' . self::one($s['titel']);
        $o[] = '';
        $o[] = '## Overleg';
        $o[] = '- Datum: ' . self::one($s['datum'] ?? '');
        $o[] = '';
        $p = $s['patient'];
        $o[] = '## Patiënt';
        $o[] = '- Naam: ' . self::one($p['naam']);
        $o[] = '- Geboortedatum: ' . self::one($p['geboortedatum']);
        $o[] = '- Dossiernummer: ' . self::one($p['dossiernummer']);
        $o[] = '- Afdeling: ' . self::one($p['afdeling']);
        $o[] = '- Diagnoses: ' . implode('; ', array_map([self::class, 'one'], $p['diagnoses']));
        $o[] = '';
        $o[] = '## Deelnemers';
        foreach ($s['deelnemers'] as $d) {
            $o[] = '- ' . self::one($d['naam']) . ($d['rol'] !== '' ? ' — ' . self::one($d['rol']) : '');
        }
        $o[] = '';
        $o[] = '## Transcript';
        foreach ($s['transcript'] as $l) {
            $o[] = '[' . $l['tijd'] . '] ' . ($l['spreker'] !== '' ? self::one($l['spreker']) . ': ' : '') . self::one($l['tekst']);
        }
        $o[] = '';
        $o[] = '## Biografie (bestaand)';
        foreach ($s['biografie'] as $b) {
            $o[] = '- ' . self::one($b);
        }
        foreach ($s['onderwerpen'] as $t) {
            $o[] = '';
            $o[] = '## Onderwerp: ' . self::one($t['titel']);
            $o[] = '- Probleem: ' . self::one($t['probleem']);
            foreach ($t['inbreng'] as $i) {
                $o[] = '- Inbreng: ' . ($i['spreker'] !== '' ? self::one($i['spreker']) . ': ' : '') . self::one($i['tekst']);
            }
            if (trim($t['besluit']) !== '') {
                $o[] = '- Besluit: ' . self::one($t['besluit']);
            }
            foreach ($t['acties'] as $a) {
                $line = '- Actie: ' . self::one($a['tekst']);
                if (trim($a['verantwoordelijke']) !== '') {
                    $line .= ' | Verantwoordelijke: ' . self::one($a['verantwoordelijke']);
                }
                if (trim($a['deadline']) !== '') {
                    $line .= ' | Deadline: ' . self::one($a['deadline']);
                }
                $o[] = $line;
            }
            if ($t['van'] !== null && $t['tot'] !== null) {
                $o[] = '- Transcript: ' . ScenarioParser::fromSeconds((int) $t['van']) . '-' . ScenarioParser::fromSeconds((int) $t['tot']);
            }
            if (trim($t['snomed']) !== '') {
                $o[] = '- SNOMED-zoekterm: ' . self::one($t['snomed']);
            }
        }
        $o[] = '';
        $o[] = '## Biografie-voorstel';
        foreach ($s['voorstellen'] as $v) {
            $label = ['nieuw' => 'Nieuw', 'vervangt' => 'Vervangt', 'tegenstrijdig' => 'Tegenstrijdig'][$v['type']];
            $body = $v['type'] === 'nieuw' ? self::one($v['nieuw']) : self::one($v['oud']) . ' => ' . self::one($v['nieuw']);
            $o[] = '- ' . $label . ': ' . $body . ($v['bron'] !== '' ? ' | Bron: ' . self::one($v['bron']) : '');
        }
        $o[] = '';
        return implode("\n", $o);
    }

    /**
     * Zet de ingevulde formulierdata om naar een scenario-array en controleert die.
     * Meldingen zijn bedoeld voor zorgpersoneel: geen regelnummers, wel "waar" en "wat".
     *
     * @return array{0:array,1:string[],2:string[]} [scenario, fouten, waarschuwingen]
     */
    public static function fromForm(array $in): array
    {
        $str = static fn(mixed $v, int $max = 4000): string => is_scalar($v) ? mb_substr(trim((string) $v), 0, $max) : '';
        $list = static fn(mixed $v): array => is_array($v) ? array_slice(array_values($v), 0, 100) : [];
        $errors = [];
        $warnings = [];

        $p = is_array($in['patient'] ?? null) ? $in['patient'] : [];
        $s = [
            'slug' => '',
            'titel' => $str($in['titel'] ?? '', 150),
            'datum' => $str($in['datum'] ?? '', 10),
            'patient' => [
                'naam' => $str($p['naam'] ?? '', 100),
                'geboortedatum' => $str($p['geboortedatum'] ?? '', 10),
                'dossiernummer' => $str($p['dossiernummer'] ?? '', 40),
                'afdeling' => $str($p['afdeling'] ?? '', 100),
                'diagnoses' => array_values(array_filter(array_map('trim', explode(';', $str($p['diagnoses'] ?? '', 500))), 'strlen')),
            ],
            'deelnemers' => [],
            'transcript' => ScenarioParser::parseTranscriptText($str($in['transcript'] ?? '', 100_000)),
            'biografie' => [],
            'onderwerpen' => [],
            'voorstellen' => [],
        ];

        if ($s['datum'] !== '' && !preg_match('/^\d{2}-\d{2}-\d{4}$/', $s['datum'])) {
            $errors[] = 'Patiënt & deelnemers: schrijf de datum van het overleg als dd-mm-jjjj, bijvoorbeeld 09-10-2026.';
        }

        foreach ($list($in['deelnemers'] ?? []) as $d) {
            $d = is_array($d) ? $d : [];
            if ($str($d['naam'] ?? '') !== '') {
                $s['deelnemers'][] = ['naam' => $str($d['naam'] ?? '', 100), 'rol' => $str($d['rol'] ?? '', 100)];
            }
        }

        foreach (preg_split('/\R/u', $str($in['biografie'] ?? '', 20_000)) ?: [] as $line) {
            $line = trim(preg_replace('/^[-•*]\s*/u', '', trim($line)) ?? '');
            if ($line !== '') {
                $s['biografie'][] = $line;
            }
        }

        foreach ($list($in['onderwerpen'] ?? []) as $n => $t) {
            $t = is_array($t) ? $t : [];
            $titel = $str($t['titel'] ?? '', 150);
            $probleem = $str($t['probleem'] ?? '');
            if ($titel === '' && $probleem === '' && $str($t['besluit'] ?? '') === '') {
                continue; // helemaal leeg blok: negeren
            }
            $label = 'Onderwerp ' . ($n + 1) . ($titel !== '' ? " (\"$titel\")" : '');
            if ($titel === '') {
                $errors[] = "$label: geef het onderwerp een titel.";
            }
            $inbreng = [];
            foreach (preg_split('/\R/u', $str($t['inbreng'] ?? '')) ?: [] as $line) {
                $line = trim($line);
                if ($line === '') {
                    continue;
                }
                $inbreng[] = preg_match('/^([^:]{1,40}):\s*(.+)$/u', $line, $m)
                    ? ['spreker' => trim($m[1]), 'tekst' => trim($m[2])]
                    : ['spreker' => '', 'tekst' => $line];
            }
            $acties = [];
            foreach ($list($t['acties'] ?? []) as $a) {
                $a = is_array($a) ? $a : [];
                if ($str($a['tekst'] ?? '') === '') {
                    continue;
                }
                $dl = $str($a['deadline'] ?? '', 10);
                if ($dl !== '' && !preg_match('/^\d{2}-\d{2}-\d{4}$/', $dl)) {
                    $errors[] = "$label: schrijf de deadline \"$dl\" als dd-mm-jjjj, bijvoorbeeld 16-10-2026.";
                }
                $acties[] = ['tekst' => $str($a['tekst']), 'verantwoordelijke' => $str($a['verantwoordelijke'] ?? '', 100), 'deadline' => $dl];
            }
            $van = $str($t['van'] ?? '', 8);
            $tot = $str($t['tot'] ?? '', 8);
            $vanS = $van === '' ? null : ScenarioParser::toSeconds($van);
            $totS = $tot === '' ? null : ScenarioParser::toSeconds($tot);
            if (($van !== '' && $vanS === null) || ($tot !== '' && $totS === null)) {
                $errors[] = "$label: schrijf de tijden van het fragment als mm:ss, bijvoorbeeld 00:15.";
                $vanS = $totS = null;
            } elseif (($vanS === null) !== ($totS === null)) {
                $errors[] = "$label: vul bij het fragment zowel \"van\" als \"tot\" in, of laat beide leeg.";
            }
            $snomed = $str($t['snomed'] ?? '', 100);
            if ($snomed !== '' && !Snomed::lookup($snomed)) {
                $warnings[] = "$label: voor de zoekterm \"$snomed\" zijn geen SNOMED-suggesties. Kies een term uit de lijst, of voeg hem toe in data/snomed-mock.md.";
            }
            $s['onderwerpen'][] = [
                'id' => 't' . (count($s['onderwerpen']) + 1),
                'titel' => $titel,
                'probleem' => $probleem,
                'inbreng' => $inbreng,
                'besluit' => $str($t['besluit'] ?? ''),
                'acties' => $acties,
                'van' => $vanS,
                'tot' => $totS,
                'snomed' => $snomed,
            ];
        }

        foreach ($list($in['voorstellen'] ?? []) as $n => $v) {
            $v = is_array($v) ? $v : [];
            $type = $str($v['type'] ?? 'nieuw', 20);
            $oud = $str($v['oud'] ?? '');
            $nieuw = $str($v['nieuw'] ?? '');
            if ($oud === '' && $nieuw === '') {
                continue;
            }
            $label = 'Biografie-voorstel ' . ($n + 1);
            if (!in_array($type, ['nieuw', 'vervangt', 'tegenstrijdig'], true)) {
                $errors[] = "$label: kies Nieuw, Vervangt of Tegenstrijdig.";
                continue;
            }
            if ($nieuw === '') {
                $errors[] = "$label: vul de nieuwe zin in.";
            }
            if ($type !== 'nieuw' && $oud === '') {
                $errors[] = "$label: vul in welke bestaande zin dit vervangt of tegenspreekt.";
            }
            if ($type !== 'nieuw' && $oud !== '' && !in_array(ScenarioParser::normalize($oud), array_map([ScenarioParser::class, 'normalize'], $s['biografie']), true)) {
                $warnings[] = "$label: de oude zin staat niet letterlijk in het bestaande levensverhaal; het voorstel komt dan los te staan in de demo.";
            }
            $s['voorstellen'][] = [
                'id' => 'v' . (count($s['voorstellen']) + 1),
                'type' => $type,
                'oud' => $type === 'nieuw' ? '' : $oud,
                'nieuw' => $nieuw,
                'bron' => $str($v['bron'] ?? '', 8),
            ];
        }

        return [$s, array_merge($errors, ScenarioParser::validate($s)), $warnings];
    }

    /** Slug van een titel: kleine letters, cijfers en streepjes. */
    public static function slugify(string $titel): string
    {
        $t = mb_strtolower($titel);
        $t = strtr($t, ['ë' => 'e', 'é' => 'e', 'è' => 'e', 'ï' => 'i', 'ö' => 'o', 'ü' => 'u', 'á' => 'a', 'à' => 'a', 'ç' => 'c']);
        $t = preg_replace('/^scenario\s*:\s*/u', '', $t) ?? $t;
        $t = trim(preg_replace('/[^a-z0-9]+/', '-', $t) ?? '', '-');
        return substr($t !== '' ? $t : 'scenario', 0, 70);
    }

    /**
     * Valideert, schrijft naar scenarios/ en geeft de slug terug.
     * @throws ScenarioException
     */
    public static function save(array $s, ?string $slug = null): string
    {
        $md = self::toMarkdown($s);
        if (strlen($md) > self::MAX_BYTES) {
            throw new ScenarioException(['Het scenario is te groot (maximaal 200 kB).']);
        }
        // Eerst terug-parsen: alles wat we opslaan moet ook weer te lezen zijn.
        ScenarioParser::parseString($md);

        $slug = $slug !== null && ScenarioParser::isValidSlug($slug) ? $slug : self::slugify($s['titel']);
        if ($slug === '' || $slug[0] === '_') {
            $slug = 'scenario';
        }
        if (!is_dir(ScenarioParser::DIR) || !is_writable(ScenarioParser::DIR)) {
            throw new ScenarioException(['De map "scenarios" is niet beschrijfbaar.']);
        }
        file_put_contents(ScenarioParser::path($slug), $md, LOCK_EX);
        return $slug;
    }
}
