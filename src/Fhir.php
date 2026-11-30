<?php
declare(strict_types=1);

/**
 * Zet het resultaat van de controle om in een (vereenvoudigde, niet-gevalideerde) FHIR-bundel.
 * Alleen bedoeld om te laten zien WAT er naar het EPD gaat (PDF-stap 23 en 30).
 */
final class Fhir
{
    private static function str(mixed $v, int $max = 2000): string
    {
        return is_scalar($v) ? mb_substr(trim((string) $v), 0, $max) : '';
    }

    private static function uuid(string $seed): string
    {
        $h = md5('mdo-demo|' . $seed);
        return 'urn:uuid:' . substr($h, 0, 8) . '-' . substr($h, 8, 4) . '-' . substr($h, 12, 4) . '-' . substr($h, 16, 4) . '-' . substr($h, 20, 12);
    }

    private static function isoDate(string $d): ?string
    {
        $dt = DateTime::createFromFormat('d-m-Y', $d);
        return $dt ? $dt->format('Y-m-d') : null;
    }

    private static function coding(array $sn): array
    {
        $code = self::str($sn['code'] ?? '', 40);
        // Verzonnen demo-codes mogen nooit voor echte SNOMED-codes doorgaan.
        $system = ctype_digit($code) ? 'http://snomed.info/sct' : 'urn:demo:snomed-mock';
        return ['system' => $system, 'code' => $code, 'display' => self::str($sn['display'] ?? '', 200)];
    }

    /** Maak het binnenkomende resultaat veilig en volledig: alleen bekende velden, alleen tekst. */
    public static function cleanResult(array $r): array
    {
        $out = ['topics' => [], 'biografie' => []];
        foreach (array_slice((array) ($r['topics'] ?? []), 0, 50) as $t) {
            $t = (array) $t;
            $out['topics'][] = [
                'id' => self::str($t['id'] ?? '', 20),
                'titel' => self::str($t['titel'] ?? '', 200),
                'probleem' => self::str($t['probleem'] ?? ''),
                'inbreng' => array_map(
                    static fn($i) => ['spreker' => self::str(((array) $i)['spreker'] ?? '', 60), 'tekst' => self::str(((array) $i)['tekst'] ?? '')],
                    array_slice((array) ($t['inbreng'] ?? []), 0, 50)
                ),
                'besluit' => self::str($t['besluit'] ?? ''),
                'acties' => array_map(
                    static fn($a) => [
                        'tekst' => self::str(((array) $a)['tekst'] ?? ''),
                        'verantwoordelijke' => self::str(((array) $a)['verantwoordelijke'] ?? '', 100),
                        'deadline' => self::str(((array) $a)['deadline'] ?? '', 20),
                    ],
                    array_slice((array) ($t['acties'] ?? []), 0, 50)
                ),
                'snomed' => isset($t['snomed']) && is_array($t['snomed']) ? self::coding($t['snomed']) : null,
            ];
        }
        foreach (array_slice((array) ($r['biografie'] ?? []), 0, 200) as $b) {
            $b = (array) $b;
            $herkomst = self::str($b['herkomst'] ?? '', 20);
            $out['biografie'][] = [
                'tekst' => self::str($b['tekst'] ?? ''),
                'herkomst' => in_array($herkomst, ['bestaand', 'nieuw', 'vervangen', 'aangepast'], true) ? $herkomst : 'bestaand',
            ];
        }
        return $out;
    }

    /** Eenvoudige eigen JSON: patiënt, beslissingen, acties, SNOMED-codes en levensverhaal. */
    public static function simple(array $s, array $clean): array
    {
        return [
            'patient' => [
                'naam' => $s['patient']['naam'],
                'geboortedatum' => $s['patient']['geboortedatum'],
                'dossiernummer' => $s['patient']['dossiernummer'],
            ],
            'overleg' => ['titel' => $s['titel'], 'datum' => $s['datum']],
            'onderwerpen' => $clean['topics'],
            'levensverhaal' => $clean['biografie'],
            'bron' => 'MDO-assistent demo (fictieve data)',
        ];
    }

    public static function bundle(array $s, array $clean): array
    {
        $patientId = self::uuid('patient|' . $s['patient']['dossiernummer']);
        $compId = self::uuid('composition|' . $s['slug']);
        $subject = ['reference' => $patientId, 'display' => $s['patient']['naam']];
        $date = self::isoDate((string) $s['datum']) ?? date('Y-m-d');

        $entries = [];
        $sections = [];

        $patient = [
            'resourceType' => 'Patient',
            'meta' => ['tag' => [['system' => 'urn:demo', 'code' => 'fictief']]],
            'identifier' => [['system' => 'urn:demo:dossiernummer', 'value' => $s['patient']['dossiernummer']]],
            'name' => [['text' => $s['patient']['naam']]],
        ];
        if ($bd = self::isoDate($s['patient']['geboortedatum'])) {
            $patient['birthDate'] = $bd;
        }

        foreach ($clean['topics'] as $t) {
            $refs = [];
            $text = [];
            if ($t['probleem'] !== '') {
                $text[] = '<p><b>Probleem:</b> ' . View::e($t['probleem']) . '</p>';
            }
            foreach ($t['inbreng'] as $i) {
                $text[] = '<p><b>Inbreng ' . View::e($i['spreker']) . ':</b> ' . View::e($i['tekst']) . '</p>';
            }
            if ($t['besluit'] !== '') {
                $text[] = '<p><b>Besluit:</b> ' . View::e($t['besluit']) . '</p>';
            }

            if ($t['snomed'] !== null) {
                $id = self::uuid('condition|' . $s['slug'] . '|' . $t['id']);
                $entries[] = ['fullUrl' => $id, 'resource' => [
                    'resourceType' => 'Condition',
                    'clinicalStatus' => ['coding' => [['system' => 'http://terminology.hl7.org/CodeSystem/condition-clinical', 'code' => 'active']]],
                    'code' => ['coding' => [$t['snomed']], 'text' => $t['titel']],
                    'subject' => $subject,
                    'note' => $t['probleem'] !== '' ? [['text' => $t['probleem']]] : [],
                ]];
                $refs[] = ['reference' => $id];
            }
            foreach ($t['acties'] as $n => $a) {
                $id = self::uuid('task|' . $s['slug'] . '|' . $t['id'] . '|' . $n);
                $task = [
                    'resourceType' => 'Task',
                    'status' => 'requested',
                    'intent' => 'plan',
                    'description' => $a['tekst'],
                    'for' => $subject,
                ];
                if ($a['verantwoordelijke'] !== '') {
                    $task['owner'] = ['display' => $a['verantwoordelijke']];
                }
                if ($dl = self::isoDate($a['deadline'])) {
                    $task['restriction'] = ['period' => ['end' => $dl]];
                }
                $entries[] = ['fullUrl' => $id, 'resource' => $task];
                $refs[] = ['reference' => $id];
                $text[] = '<p><b>Actie:</b> ' . View::e($a['tekst']) . ($a['verantwoordelijke'] !== '' ? ' (' . View::e($a['verantwoordelijke']) . ')' : '') . '</p>';
            }

            $sections[] = [
                'title' => $t['titel'],
                'text' => ['status' => 'generated', 'div' => '<div xmlns="http://www.w3.org/1999/xhtml">' . implode('', $text) . '</div>'],
                'entry' => $refs,
            ];
        }

        if ($clean['biografie']) {
            $li = array_map(
                static fn($b) => '<li' . ($b['herkomst'] !== 'bestaand' ? ' data-herkomst="' . View::e($b['herkomst']) . '"' : '') . '>' . View::e($b['tekst']) . '</li>',
                $clean['biografie']
            );
            $sections[] = [
                'title' => 'Levensverhaal',
                'code' => ['text' => 'Levensverhaal / Sociaal dossier'],
                'text' => ['status' => 'generated', 'div' => '<div xmlns="http://www.w3.org/1999/xhtml"><ul>' . implode('', $li) . '</ul></div>'],
            ];
        }

        $composition = [
            'resourceType' => 'Composition',
            'status' => 'final',
            'type' => ['text' => 'Multidisciplinair overleg'],
            'subject' => $subject,
            'date' => $date,
            'author' => [['display' => 'MDO-assistent (gecontroleerd door zorgverlener)']],
            'title' => $s['titel'],
            'section' => $sections,
        ];

        return [
            'resourceType' => 'Bundle',
            'type' => 'document',
            'timestamp' => $date . 'T12:00:00+02:00',
            'meta' => ['tag' => [['system' => 'urn:demo', 'code' => 'fictief-voorbeeld-niet-gevalideerd']]],
            'entry' => array_merge(
                [['fullUrl' => $compId, 'resource' => $composition], ['fullUrl' => $patientId, 'resource' => $patient]],
                $entries
            ),
        ];
    }
}
