<?php
declare(strict_types=1);

/** Nagebootste SNOMED-terminologieserver op basis van data/snomed-mock.md. */
final class Snomed
{
    private const FILE = __DIR__ . '/../data/snomed-mock.md';

    /** @return array<string, array<int, array{code:string,display:string}>> */
    private static function all(): array
    {
        static $cache = null;
        if ($cache !== null) {
            return $cache;
        }
        $cache = [];
        $current = null;
        $text = is_file(self::FILE) ? (string) file_get_contents(self::FILE) : '';
        $text = preg_replace('/<!--.*?-->/s', '', $text) ?? $text;
        foreach (preg_split('/\R/u', $text) ?: [] as $line) {
            $line = trim($line);
            if (preg_match('/^##\s+(.+)$/u', $line, $m)) {
                $current = ScenarioParser::normalize($m[1]);
                $cache[$current] = [];
            } elseif ($current !== null && preg_match('/^-\s*([^|]+?)\s*\|\s*(.+)$/u', $line, $m)) {
                $cache[$current][] = ['code' => $m[1], 'display' => $m[2]];
            }
        }
        return $cache;
    }

    /** @return array<int, array{code:string,display:string}> maximaal 3 suggesties */
    public static function lookup(string $term): array
    {
        $key = ScenarioParser::normalize($term);
        return array_slice(self::all()[$key] ?? [], 0, 3);
    }

    public static function knownTerms(): array
    {
        return array_keys(self::all());
    }
}
