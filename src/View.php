<?php
declare(strict_types=1);

require_once __DIR__ . '/ScenarioParser.php';
require_once __DIR__ . '/ScenarioWriter.php';
require_once __DIR__ . '/Snomed.php';
require_once __DIR__ . '/Fhir.php';

/** Kleine helpers voor de pagina's: escapen, kop/voet, en het laden van het gekozen scenario. */
final class View
{
    public const STEPS = [1 => 'EPD', 2 => 'Verwerken', 3 => 'Controleren', 4 => 'Afronden'];

    public static function e(mixed $v): string
    {
        return htmlspecialchars((string) $v, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
    }

    public static function url(string $page, array $query = []): string
    {
        return $page . ($query ? '?' . http_build_query($query) : '');
    }

    /** JSON dat veilig in een <script>-blok kan staan. */
    public static function json(mixed $v): string
    {
        return json_encode($v, JSON_UNESCAPED_UNICODE | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT | JSON_THROW_ON_ERROR);
    }

    /** Laadt ?s=<slug>. Bij een fout: nette foutpagina in plaats van een crash. */
    public static function scenario(): array
    {
        $slug = (string) ($_GET['s'] ?? '');
        try {
            return ScenarioParser::load($slug);
        } catch (ScenarioException $ex) {
            http_response_code(404);
            self::header('Scenario niet gevonden');
            echo '<main class="page narrow"><h1>Dit scenario kan niet worden geopend</h1><ul class="errors">';
            foreach ($ex->errors as $m) {
                echo '<li>' . self::e($m) . '</li>';
            }
            echo '</ul><p><a class="btn" href="index.php">← Terug naar de startpagina</a></p></main>';
            self::footer();
            exit;
        }
    }

    public static function header(string $title, int $step = 0, ?array $scenario = null, string $bodyClass = ''): void
    {
        echo '<!doctype html><html lang="nl"><head><meta charset="utf-8">'
            . '<meta name="viewport" content="width=device-width, initial-scale=1">'
            . '<title>' . self::e($title) . ' · MDO-assistent demo</title>'
            . '<link rel="stylesheet" href="assets/app.css"></head>'
            . '<body class="' . self::e($bodyClass) . '">';
        echo '<div class="demo-banner" role="note">DEMO · alle gegevens in dit prototype zijn fictief</div>';
        echo '<header class="topbar"><a class="brand" href="index.php"><span class="brand-mark" aria-hidden="true">✦</span> MDO-assistent</a>';
        if ($step > 0) {
            echo '<ol class="steps" aria-label="Voortgang">';
            foreach (self::STEPS as $n => $label) {
                $cls = $n < $step ? 'done' : ($n === $step ? 'current' : '');
                echo '<li class="' . $cls . '"' . ($n === $step ? ' aria-current="step"' : '') . '><span class="num">' . ($n < $step ? '✓' : $n) . '</span> ' . self::e($label) . '</li>';
            }
            echo '</ol>';
        }
        echo '<nav class="topnav"><a href="index.php">Start</a><a href="nieuw.php">Nieuw scenario</a><a href="over.php">Over het idee</a></nav></header>';
    }

    public static function footer(string ...$scripts): void
    {
        foreach ($scripts as $src) {
            echo '<script src="' . self::e($src) . '"></script>';
        }
        echo '</body></html>';
    }

    public static function age(string $ddmmyyyy): int
    {
        $d = DateTime::createFromFormat('d-m-Y', $ddmmyyyy);
        return $d ? (int) $d->diff(new DateTime('now'))->y : 0;
    }
}
