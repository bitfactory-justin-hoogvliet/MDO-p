<?php
declare(strict_types=1);

/**
 * Leest een scenario (.md) en geeft een array terug.
 * Alle foutmeldingen zijn in gewoon Nederlands, met regelnummer.
 */
class ScenarioException extends RuntimeException
{
    /** @param string[] $errors */
    public function __construct(public array $errors)
    {
        parent::__construct(implode("\n", $errors));
    }
}

final class ScenarioParser
{
    public const DIR = __DIR__ . '/../scenarios';

    private const SECTIONS = ['overleg', 'patient', 'deelnemers', 'transcript', 'biografie', 'biografie-voorstel'];
    private const PATIENT_KEYS = ['naam', 'geboortedatum', 'dossiernummer', 'afdeling', 'diagnoses'];
    private const TOPIC_KEYS = ['probleem', 'inbreng', 'besluit', 'actie', 'transcript', 'snomed-zoekterm'];
    private const PROPOSAL_KEYS = ['nieuw', 'vervangt', 'tegenstrijdig'];

    // ---------- scenario's vinden ----------

    public static function isValidSlug(string $slug): bool
    {
        return preg_match('/^[a-z0-9][a-z0-9-]{0,80}$/', $slug) === 1;
    }

    /** @return string[] slugs van alle scenario's (zonder sjabloon) */
    public static function slugs(): array
    {
        $slugs = [];
        foreach (glob(self::DIR . '/*.md') ?: [] as $file) {
            $slug = basename($file, '.md');
            if (self::isValidSlug($slug)) {
                $slugs[] = $slug;
            }
        }
        sort($slugs);
        return $slugs;
    }

    public static function path(string $slug): string
    {
        return self::DIR . '/' . $slug . '.md';
    }

    public static function exists(string $slug): bool
    {
        return self::isValidSlug($slug) && is_file(self::path($slug));
    }

    public static function load(string $slug): array
    {
        if (!self::exists($slug)) {
            throw new ScenarioException(['Scenario "' . $slug . '" bestaat niet.']);
        }
        return self::parseString((string) file_get_contents(self::path($slug)), $slug);
    }

    // ---------- helpers ----------

    public static function normalize(string $s): string
    {
        $s = mb_strtolower(trim($s));
        $s = strtr($s, ['ë' => 'e', 'é' => 'e', 'è' => 'e', 'ï' => 'i', 'ö' => 'o', 'ü' => 'u', 'á' => 'a', 'à' => 'a']);
        return preg_replace('/\s+/', ' ', $s) ?? $s;
    }

    public static function toSeconds(string $t): ?int
    {
        if (preg_match('/^\s*(\d{1,3}):([0-5]\d)\s*$/', $t, $m)) {
            return (int) $m[1] * 60 + (int) $m[2];
        }
        return null;
    }

    public static function fromSeconds(int $s): string
    {
        return sprintf('%02d:%02d', intdiv($s, 60), $s % 60);
    }

    /** Vervang commentaarblokken door lege regels, zodat regelnummers kloppen. */
    private static function stripComments(string $md): string
    {
        return preg_replace_callback(
            '/<!--.*?-->/s',
            static fn(array $m) => str_repeat("\n", substr_count($m[0], "\n")),
            $md
        ) ?? $md;
    }

    private static function suggest(string $given, array $options): string
    {
        $best = null;
        $bestScore = 99;
        $g = self::normalize($given);
        foreach ($options as $opt) {
            $score = levenshtein($g, $opt);
            if ($score < $bestScore) {
                $bestScore = $score;
                $best = $opt;
            }
        }
        return ($best !== null && $bestScore <= 4) ? ' Bedoelde u "' . $best . '"?' : '';
    }

    /**
     * Zet geplakte transcripttekst om naar regels. Tijd tussen [ ] is optioneel;
     * ontbreekt hij, dan telt hij 20 seconden bij de vorige regel op.
     *
     * @return array<int, array{id:string,tijd:string,sec:int,spreker:string,tekst:string}>
     */
    public static function parseTranscriptText(string $text): array
    {
        $lines = [];
        $prev = -20;
        foreach (preg_split('/\R/u', $text) ?: [] as $raw) {
            $raw = trim($raw);
            if ($raw === '') {
                continue;
            }
            $sec = null;
            if (preg_match('/^\[(\d{1,3}:[0-5]\d)\]\s*(.*)$/u', $raw, $m)) {
                $sec = self::toSeconds($m[1]);
                $raw = $m[2];
            }
            $sec ??= $prev + 20;
            $prev = $sec;
            $spreker = '';
            if (preg_match('/^([^:\[\]]{1,40}):\s+(.+)$/u', $raw, $m)) {
                $spreker = trim($m[1]);
                $raw = trim($m[2]);
            }
            $lines[] = [
                'id' => 'l' . (count($lines) + 1),
                'tijd' => self::fromSeconds($sec),
                'sec' => $sec,
                'spreker' => $spreker,
                'tekst' => $raw,
            ];
        }
        return $lines;
    }

    // ---------- hoofdfunctie ----------

    /** @throws ScenarioException */
    public static function parseString(string $md, string $slug = ''): array
    {
        $md = str_replace("\r\n", "\n", $md);
        $lines = explode("\n", self::stripComments($md));

        $errors = [];
        $s = [
            'slug' => $slug,
            'titel' => '',
            'datum' => '',
            'patient' => ['naam' => '', 'geboortedatum' => '', 'dossiernummer' => '', 'afdeling' => '', 'diagnoses' => []],
            'deelnemers' => [],
            'transcript' => [],
            'biografie' => [],
            'onderwerpen' => [],
            'voorstellen' => [],
        ];

        $section = null;       // huidige sectie
        $topic = null;         // index in onderwerpen
        $transcriptBuffer = [];
        $seen = [];

        foreach ($lines as $i => $line) {
            $nr = $i + 1;
            $trim = trim($line);
            if ($trim === '') {
                continue;
            }

            // Titel
            if (preg_match('/^#\s+(?!#)(.+)$/u', $trim, $m)) {
                $t = trim($m[1]);
                $s['titel'] = trim(preg_replace('/^scenario\s*:\s*/iu', '', $t) ?? $t);
                continue;
            }

            // Kopje
            if (preg_match('/^##\s+(.+)$/u', $trim, $m)) {
                $head = trim($m[1]);
                $topic = null;
                if (preg_match('/^onderwerp\s*:\s*(.+)$/iu', $head, $mm)) {
                    $section = 'onderwerp';
                    $s['onderwerpen'][] = [
                        'id' => 't' . (count($s['onderwerpen']) + 1),
                        'titel' => trim($mm[1]),
                        'probleem' => '',
                        'inbreng' => [],
                        'besluit' => '',
                        'acties' => [],
                        'van' => null,
                        'tot' => null,
                        'snomed' => '',
                    ];
                    $topic = count($s['onderwerpen']) - 1;
                    $seen['onderwerp'] = true;
                    continue;
                }
                $key = self::normalize(preg_replace('/\s*\(.*\)\s*$/u', '', $head) ?? $head);
                $key = str_replace(' ', '-', $key);
                if ($key === 'biografie-bestaand') {
                    $key = 'biografie';
                }
                if (!in_array($key, self::SECTIONS, true)) {
                    $hint = str_starts_with($key, 'onderwerp')
                        ? ' Bedoelde u "## Onderwerp: naam van het onderwerp"?'
                        : self::suggest($key, self::SECTIONS);
                    $errors[] = "Regel $nr: het kopje \"## $head\" is onbekend.$hint";
                    $section = null;
                    continue;
                }
                $section = $key;
                $seen[$key] = true;
                continue;
            }

            if ($section === null) {
                $errors[] = "Regel $nr: deze tekst staat buiten een kopje. Zet er een kopje (## ...) boven.";
                continue;
            }

            if ($section === 'transcript') {
                $transcriptBuffer[] = $trim;
                continue;
            }

            // Alle overige secties: lijstregels "- ..."
            if (!str_starts_with($trim, '-')) {
                $errors[] = "Regel $nr: begin deze regel met \"- \" (streepje en spatie).";
                continue;
            }
            $item = trim(substr($trim, 1));
            if ($item === '') {
                continue;
            }

            switch ($section) {
                case 'overleg':
                    [$k, $v] = self::keyValue($item);
                    if ($k === 'datum') {
                        $s['datum'] = $v;
                    } else {
                        $errors[] = "Regel $nr: onbekend veld \"$k\" bij Overleg. Gebruik alleen \"Datum\".";
                    }
                    break;

                case 'patient':
                    [$k, $v] = self::keyValue($item);
                    if (!in_array($k, self::PATIENT_KEYS, true)) {
                        $errors[] = "Regel $nr: onbekend veld \"$k\" bij Patiënt." . self::suggest($k, self::PATIENT_KEYS);
                    } elseif ($k === 'diagnoses') {
                        $s['patient']['diagnoses'] = array_values(array_filter(array_map('trim', explode(';', $v)), 'strlen'));
                    } else {
                        $s['patient'][$k] = $v;
                    }
                    break;

                case 'deelnemers':
                    $parts = preg_split('/\s+[—–-]\s+/u', $item, 2) ?: [$item];
                    $s['deelnemers'][] = ['naam' => trim($parts[0]), 'rol' => trim($parts[1] ?? '')];
                    break;

                case 'biografie':
                    $s['biografie'][] = $item;
                    break;

                case 'onderwerp':
                    self::parseTopicLine($s['onderwerpen'][$topic], $item, $nr, $errors);
                    break;

                case 'biografie-voorstel':
                    self::parseProposalLine($s, $item, $nr, $errors);
                    break;
            }
        }

        $s['transcript'] = self::parseTranscriptText(implode("\n", $transcriptBuffer));

        foreach (self::validate($s) as $msg) {
            $errors[] = $msg;
        }
        if ($errors) {
            throw new ScenarioException($errors);
        }
        return $s;
    }

    /** @return array{0:string,1:string} */
    private static function keyValue(string $item): array
    {
        $pos = strpos($item, ':');
        if ($pos === false) {
            return [self::normalize($item), ''];
        }
        return [str_replace(' ', '-', self::normalize(substr($item, 0, $pos))), trim(substr($item, $pos + 1))];
    }

    private static function parseTopicLine(array &$t, string $item, int $nr, array &$errors): void
    {
        [$k, $v] = self::keyValue($item);
        if (!in_array($k, self::TOPIC_KEYS, true) && $k !== 'snomed') {
            $errors[] = "Regel $nr: onbekend veld \"$k\" in onderwerp \"{$t['titel']}\"." . self::suggest($k, self::TOPIC_KEYS);
            return;
        }
        switch ($k) {
            case 'probleem':
                $t['probleem'] = $v;
                break;
            case 'besluit':
                $t['besluit'] = $v;
                break;
            case 'inbreng':
                if (preg_match('/^([^:]{1,40}):\s*(.+)$/u', $v, $m)) {
                    $t['inbreng'][] = ['spreker' => trim($m[1]), 'tekst' => trim($m[2])];
                } else {
                    $t['inbreng'][] = ['spreker' => '', 'tekst' => $v];
                }
                break;
            case 'actie':
                $parts = array_map('trim', explode('|', $v));
                $actie = ['tekst' => array_shift($parts) ?? '', 'verantwoordelijke' => '', 'deadline' => ''];
                foreach ($parts as $p) {
                    [$pk, $pv] = self::keyValue($p);
                    if ($pk === 'verantwoordelijke') {
                        $actie['verantwoordelijke'] = $pv;
                    } elseif ($pk === 'deadline') {
                        $actie['deadline'] = $pv;
                    } elseif ($p !== '') {
                        $errors[] = "Regel $nr: \"$p\" is bij een actie niet bekend. Gebruik \"| Verantwoordelijke: ...\" en \"| Deadline: ...\".";
                    }
                }
                if ($actie['tekst'] === '') {
                    $errors[] = "Regel $nr: bij de actie ontbreekt wat er moet gebeuren.";
                } else {
                    $t['acties'][] = $actie;
                }
                break;
            case 'transcript':
                if (preg_match('/^(\d{1,3}:[0-5]\d)\s*[-–]\s*(\d{1,3}:[0-5]\d)$/', $v, $m)) {
                    $t['van'] = self::toSeconds($m[1]);
                    $t['tot'] = self::toSeconds($m[2]);
                } elseif ($v !== '') {
                    $errors[] = "Regel $nr: schrijf het fragment als \"van-tot\", bijvoorbeeld \"00:20-01:30\".";
                }
                break;
            default: // snomed-zoekterm / snomed
                $t['snomed'] = $v;
        }
    }

    private static function parseProposalLine(array &$s, string $item, int $nr, array &$errors): void
    {
        [$k, $v] = self::keyValue($item);
        if (!in_array($k, self::PROPOSAL_KEYS, true)) {
            $errors[] = "Regel $nr: een biografie-voorstel begint met \"Nieuw:\", \"Vervangt:\" of \"Tegenstrijdig:\"." . self::suggest($k, self::PROPOSAL_KEYS);
            return;
        }
        $parts = array_map('trim', explode('|', $v));
        $body = array_shift($parts) ?? '';
        $bron = '';
        foreach ($parts as $p) {
            [$pk, $pv] = self::keyValue($p);
            if ($pk === 'bron') {
                $bron = $pv;
            } elseif ($p !== '') {
                $errors[] = "Regel $nr: \"$p\" is niet bekend. Gebruik \"| Bron: mm:ss\".";
            }
        }
        $oud = '';
        $nieuw = $body;
        if ($k !== 'nieuw') {
            if (!str_contains($body, '=>')) {
                $errors[] = "Regel $nr: bij \"$k\" hoort \"oude zin => nieuwe zin\" (met => ertussen).";
                return;
            }
            [$oud, $nieuw] = array_map('trim', explode('=>', $body, 2));
        }
        if ($nieuw === '') {
            $errors[] = "Regel $nr: het voorstel is leeg.";
            return;
        }
        $s['voorstellen'][] = [
            'id' => 'v' . (count($s['voorstellen']) + 1),
            'type' => $k,
            'oud' => $oud,
            'nieuw' => $nieuw,
            'bron' => $bron,
        ];
    }

    /**
     * Controleert of het scenario compleet is.
     * @return string[] meldingen in gewoon Nederlands
     */
    public static function validate(array $s): array
    {
        $e = [];
        if (trim((string) $s['titel']) === '') {
            $e[] = 'De titel ontbreekt (eerste regel: "# Scenario: ...").';
        }
        foreach (['naam' => 'Naam', 'geboortedatum' => 'Geboortedatum', 'dossiernummer' => 'Dossiernummer'] as $k => $label) {
            if (trim((string) $s['patient'][$k]) === '') {
                $e[] = "Patiënt: \"$label\" is niet ingevuld.";
            }
        }
        if ($s['patient']['geboortedatum'] !== '' && !preg_match('/^\d{2}-\d{2}-\d{4}$/', $s['patient']['geboortedatum'])) {
            $e[] = 'Patiënt: schrijf de geboortedatum als dd-mm-jjjj, bijvoorbeeld 14-03-1941.';
        }
        if ($s['patient']['dossiernummer'] !== '' && !str_starts_with($s['patient']['dossiernummer'], 'DEMO-')) {
            $e[] = 'Patiënt: het dossiernummer moet met "DEMO-" beginnen, zodat het nooit voor echt wordt aangezien.';
        }
        if (count($s['deelnemers']) < 1) {
            $e[] = 'Deelnemers: voeg minstens één deelnemer toe.';
        }
        if (count($s['transcript']) < 1) {
            $e[] = 'Transcript: er staat nog geen gesprek in.';
        }
        if (count($s['onderwerpen']) < 1) {
            $e[] = 'Onderwerpen: voeg minstens één onderwerp toe (## Onderwerp: ...).';
        }
        foreach ($s['onderwerpen'] as $t) {
            if (trim($t['probleem']) === '') {
                $e[] = "Onderwerp \"{$t['titel']}\": het probleem is niet ingevuld.";
            }
            if (($t['van'] === null) !== ($t['tot'] === null) || ($t['van'] !== null && $t['van'] > $t['tot'])) {
                $e[] = "Onderwerp \"{$t['titel']}\": het fragment (van-tot) klopt niet.";
            }
        }
        foreach ($s['voorstellen'] as $v) {
            if ($v['bron'] !== '' && self::toSeconds($v['bron']) === null) {
                $e[] = "Biografie-voorstel \"{$v['nieuw']}\": schrijf de bron als mm:ss, bijvoorbeeld 01:05.";
            }
        }
        return $e;
    }

    /** Korte samenvatting voor de startpagina; geeft bij fouten een foutregel terug. */
    public static function summaries(): array
    {
        $out = [];
        foreach (self::slugs() as $slug) {
            try {
                $s = self::load($slug);
                $out[] = ['slug' => $slug, 'scenario' => $s, 'fout' => null];
            } catch (ScenarioException $ex) {
                $out[] = ['slug' => $slug, 'scenario' => null, 'fout' => $ex->errors];
            }
        }
        return $out;
    }
}
