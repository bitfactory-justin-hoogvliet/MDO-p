# MDO-assistent – klikbare demo

Een prototype om het idee van de MDO-assistent te laten zien: van transcript van een
multidisciplinair overleg naar een samenvatting, voorstellen voor het levensverhaal en
SNOMED-suggesties, die de zorgverlener controleert en afrondt.

**Dit is geen werkende applicatie.** Er is geen echte spraak- of tekstverwerking, geen echte
SNOMED-server en geen koppeling met een EPD. De "uitkomst van de assistent" staat vooraf
ingevuld in de scenario's. **Alle gegevens zijn verzonnen.**

## Deze repository

Hier staan twee losse demo's naast elkaar:

| Map | Wat |
|---|---|
| `/` (`public/`, `src/`, …) | De MDO-assistent (PHP), zie hieronder |
| `journey/` | De patiëntjourney (Vue 3 + Vite), zie `journey/README.md` |

**Omgevingsvariabelen:** er is één `.env` in de hoofdmap voor de hele applicatie. Die staat in
`.gitignore` en komt nooit in git. Het voorbeeld met alle variabelen staat in `.env.example`; voeg daar
elke nieuwe variabele aan toe (zonder echte waarde). Eerste keer:

```bash
cp .env.example .env
```

## Starten

Vereist: PHP 8.1 of nieuwer (`php -v`). Daarna, in deze map:

```bash
php -S localhost:8000 -t public
```

Open <http://localhost:8000> in de browser. Stoppen kan met `Ctrl+C`.

## De demo doorlopen

1. **Start**: kies een voorbeeldcasus.
2. **EPD**: het nagebouwde patiëntdossier. Klik op **Start MDO-assistent**.
3. **Verwerken**: korte voortgangsanimatie.
4. **Controleren**: links het transcript, in het midden de samenvatting per onderwerp,
   rechts het levensverhaal. Per blok: Accepteren, Aanpassen of Verwijderen.
5. **Afronden**: wat naar het EPD gaat, met de export (FHIR en eenvoudige JSON).

De pagina **Over het idee** geeft de achtergrond: workflow nu en straks, beveiliging en
rechten, de route naar een echte EPD-koppeling en een voorbeeld van het API-contract.

## Een eigen casus maken (zonder code)

Kies **Nieuw scenario** bovenin. Vul vier tabbladen in en klik op **Opslaan**.
Met **Voorbeeld invullen** ziet u wat er verwacht wordt.

## Een casus als tekstbestand maken (optioneel)

Elk scenario is één leesbaar bestand in `scenarios/`. Kopieer `scenarios/_sjabloon.md`,
geef het een nieuwe naam (kleine letters, geen spaties, eindigend op `.md`) en vul het in.
De uitleg staat in het sjabloon zelf. Foutmeldingen verschijnen op de startpagina,
in gewoon Nederlands met regelnummer.

Regels in het kort:

- Elke regel in een blok begint met `- ` en dan `Veld: waarde`.
- Gebruik alleen verzonnen personen; dossiernummers beginnen met `DEMO-`.
- Transcript: één regel per uitspraak, `[mm:ss] Achternaam: tekst`. De tijd mag ontbreken.
- Biografie-voorstel: `Nieuw:`, `Vervangt:` of `Tegenstrijdig:`; bij de laatste twee schrijft u
  `oude zin => nieuwe zin`.

## SNOMED-suggesties aanpassen

`data/snomed-mock.md` bootst een terminologieserver na: per zoekterm maximaal drie suggesties.
Codes die met `DEMO-` beginnen zijn verzonnen. **Niet voor klinisch gebruik.**

## Opbouw van de map

| Map | Wat staat er |
|---|---|
| `public/` | De pagina's (`*.php`) en `assets/` (CSS en JavaScript) |
| `src/` | PHP-code: scenario lezen/schrijven, SNOMED-mock, FHIR-export |
| `scenarios/` | De casussen als `.md` |
| `data/` | De SNOMED-mock |
| `tests/` | `php tests/parse-test.php` controleert alle scenario's |

## Controleren

```bash
php tests/parse-test.php
```
