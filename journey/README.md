# Patiëntjourney – Vue-frontend

De patiëntjourney van een cliënt in de dementiezorg, gebaseerd op de biografie. De app is alleen een
frontend: alle gegevens komen uit **één GET-call** die de hele journey als JSON teruggeeft. Zolang de
echte API er nog niet is, leest de app een mockbestand.

Bovenaan elke pagina staat het blok **MDO-voorbereiding**, zodat de voorbereiding van het volgende MDO
snel gaat. Het blok toont:

- wat er in het laatste MDO is besproken;
- wat er sindsdien gebeurde (acties, gebeurtenissen, nieuwe metingen);
- welke zorgplandoelen nu geëvalueerd moeten worden;
- het levensverhaal, met de voorstellen ter bespreking.

Daaronder is de journey in **drie varianten** uitgewerkt, om verschillende benaderingen naast elkaar te
laten zien. Wisselen gaat met de kleine knop rechtsonder:

| Variant | Idee |
|---|---|
| **Levensboek** | De journey als boek: per fase een hoofdstuk, om van begin tot nu te lezen. Daarna het zorgplan en een terugblik. |
| **Tijdlijn** | Alle gebeurtenissen, fasen en zorgplan-evaluaties op één horizontale tijdas, met filters en zoom. |
| **Dashboard** | Overzicht in één oogopslag: huidige fase, zorgplan, metingen, veranderingen, afspraken, MDO en levensverhaal. |

Details openen altijd in hetzelfde zijpaneel rechts.

Rechtsboven schakel je tussen **Zorg** (volledige weergave, met vaktermen) en **Familie** (verhalend, in
begrijpelijke taal, zonder klinische details). De gekozen variant, de weergave en of het voorbereidingsblok open staat, worden in de browser
onthouden.

Bovenaan elke pagina staat altijd de melding dat de getoonde informatie **met behulp van AI** is
samengesteld uit het dossier, met het advies belangrijke zaken bij het zorgteam te controleren.

**Alle gegevens zijn verzonnen. Niet voor klinisch gebruik.**

## Starten

Vereist: Node.js 22.12 of nieuwer (`node -v`). Vanuit deze map (`journey/`):

```bash
npm install
```

```bash
npm run dev
```

Open <http://localhost:8001>. Stoppen kan met `Ctrl+C`. De MDO-assistent in de hoofdmap draait op
poort 8000 en kan er tegelijk naast.

## Data: mock of echte API

De app haalt de journey één keer op bij het starten en bewaart die globaal (Pinia). Wisselen van
variant of weergave haalt niets opnieuw op.

- **Zonder instelling** wordt de mock gebruikt: `public/mock/journey.json` (Mevr. De Vries).
- **Echte API:** zet de URL in `.env` in de hoofdmap van de repository (één `.env` voor de hele
  applicatie; kopieer `.env.example` als `.env` nog niet bestaat). Herstart daarna `npm run dev`.

  ```bash
  VITE_JOURNEY_URL=https://api.example.nl/journey
  ```

  De API moet een GET-request met `Accept: application/json` beantwoorden. Staat de API op een ander
  domein, dan moet die CORS toestaan voor de origin van deze app.

Elke response wordt gecontroleerd tegen het contract (`src/api/validate.ts`). Klopt er iets niet, dan
toont de app een foutmelding in gewoon Nederlands met de gevonden problemen en een knop
**Opnieuw proberen**.

## Het API-contract

Het volledige contract staat als TypeScript-types in [`src/api/types.ts`](src/api/types.ts). Afspraken:

- **Veldnamen zijn Engels, waarden zijn Nederlands**, ook de vaste waarden zoals `"gebeurd"` of
  `"pijn-mobiliteit"`.
- **Datums** zijn ISO-strings: `"2021-03"` betekent maandprecisie, `"2026-10-09"` dagprecisie.
- **`referenceDate`** is de peildatum ("Nu"). Alles erna is gepland of verwacht. De app rekent vanaf
  deze datum, niet vanaf vandaag.
- Wat de app zelf **afleidt** en dus niet in de JSON hoeft:
  - de status van een fase (afgerond, huidig of verwacht);
  - in welke fase een gebeurtenis valt;
  - de "van → naar" per onderwerp;
  - trends en dagen tot een deadline;
  - het volgende MDO (de eerstvolgende gebeurtenis van type `MDO` na de peildatum);
  - wat er sinds het laatste MDO gebeurde;
  - welke zorgplandoelen bij het volgende MDO geëvalueerd moeten worden (evaluatiedatum op of vóór dat MDO).

In grote lijnen:

```jsonc
{
  "client": { "name": "…", "birthDate": "1941-03-14", "recordNumber": "…", "ward": "…", "diagnoses": ["…"] },
  "admissionDate": "2023-05-15",
  "referenceDate": "2026-10-09",
  "lifeStory": [{ "id": "ls01", "text": "…", "eventId": "e05" }],
  "phases": [{ "id": "p1", "title": "…", "from": "2021-03-01", "to": "2023-05-14", "careLevel": 2, "careNeed": "…", "summary": "…" }],
  "measurements": [{ "id": "gewicht", "name": "Gewicht", "unit": "kg", "explanation": "…", "values": [{ "date": "2023-05-15", "value": 64 }] }],
  "carePlan": {
    "updatedOn": "2026-10-15",
    "items": [{
      "id": "zp1", "domain": "gedrag", "status": "bijgesteld", "owner": "S. Yilmaz",
      "problem": "…", "cause": "…", "signs": ["…"],
      "goal": "…",
      "interventions": [{ "description": "…", "by": "Verzorgenden", "frequency": "dagelijks om 20.00 uur" }],
      "evaluation": { "date": "2026-10-23", "criteria": "…", "result": "…" },
      "origin": { "eventId": "e17", "kind": "aangepast", "note": "…" }
    }]
  },
  "events": [{
    "id": "e17", "date": "2026-10-09", "title": "…", "type": "MDO", "status": "gebeurd",
    "domains": ["gedrag", "voeding"], "description": "…", "involved": ["…"],
    "changes": [{ "from": "…", "to": "…", "domain": "levensverhaal" }],
    "decisions": [],
    "mdo": {
      "participants": [{ "name": "…", "role": "…" }],
      "topics": [{ "title": "…", "problem": "…", "contributions": [], "decision": "…",
                   "actions": [{ "description": "…", "owner": "…", "deadline": "2026-10-16",
                                "status": "afgerond", "completedOn": "2026-10-15" }],
                   "transcriptRange": "00:15-02:40", "snomed": [{ "code": "…", "term": "…" }] }],
      "lifeStoryProposals": [{ "kind": "vervangt", "current": "…", "proposed": "…", "source": "01:20" }]
    }
  }]
}
```

Vaste waarden:

| Veld | Waarden |
|---|---|
| `events[].type` | Opname, Diagnose, Gesprek, MDO, Evaluatie, Incident, Verandering, Gepland, Einde |
| `events[].status` | gebeurd, gepland, verwacht |
| `domains`, `changes[].domain` | gedrag, voeding, pijn-mobiliteit, adl, welzijn, medisch, familie, levensverhaal |
| `phases[].careLevel` | 1 (zeer licht) tot en met 5 (zeer zwaar) |
| `lifeStoryProposals[].kind` | nieuw, vervangt, tegenstrijdig |
| `actions[].status` | open, afgerond |
| `carePlan.items[].status` | actief, bijgesteld, behaald |
| `carePlan.items[].origin.kind` | nieuw, aangepast |

### Het zorgplan (STIP)

Elk doel in `carePlan.items` volgt de STIP-methode:

| STIP | Velden |
|---|---|
| **S**: specifieke probleemomschrijving | `problem` (probleem), `cause` (oorzaak of etiologie), `signs` (signalen en symptomen) |
| **T**: toetsbaar doel | `goal` |
| **I**: interventies | `interventions[]`: `description`, `by` (wie), `frequency` (hoe vaak) |
| **P**: programmeren van de evaluatie | `evaluation`: `date`, `criteria` (hoe gemeten), `result` (na evaluatie) |

Daarnaast heeft elk doel deze velden:

- `status`;
- `owner`: de verantwoordelijke;
- `domain`: koppelt het doel aan de onderwerpen, voor de kleuren en filters;
- `origin` (optioneel): het MDO dat het doel aanmaakte of aanpaste.

`lifeStory[].eventId` koppelt een zin aan de gebeurtenis waarbij die is toegevoegd. Levensverhaal-voorstellen
uit het MDO worden alleen **getoond**; de app slaat niets op.

## Zorg en Familie

**Familie krijgt begrijpelijke taal.** De API kan bij elk object met tekst een optioneel veld `family`
meesturen, met dezelfde tekstvelden in begrijpelijke taal (straks door AI geschreven). In Familie-modus
gebruikt de app die teksten; ontbreekt er een, dan toont de app de gewone tekst. Voorbeeld:

```jsonc
{
  "title": "Diagnose vasculaire dementie",
  "description": "Na een CT-scan en neuropsychologisch onderzoek stelt de geriater …",
  "family": {
    "title": "Diagnose dementie",
    "description": "Na een hersenscan en geheugentesten stelt de ouderenarts …"
  }
}
```

Objecten met een `family`-veld, en welke velden erin mogen:

| Object | Velden in `family` |
|---|---|
| `client` | `ward`, `diagnoses` |
| `phases[]` | `title`, `summary`, `careNeed` |
| `measurements[]` | `name`, `unit`, `explanation` |
| `events[]` | `title`, `description`, `involved`, `decisions` |
| `events[].changes[]` | `from`, `to` |
| `mdo.participants[]` | `role` |
| `mdo.topics[]` | `title`, `problem`, `decision` |
| `mdo.topics[].actions[]` | `description` |
| `carePlan.items[]` | `problem`, `cause`, `signs`, `goal` |
| `carePlan.items[].interventions[]` | `description`, `by`, `frequency` |
| `carePlan.items[].evaluation` | `criteria`, `result` |
| `carePlan.items[].origin` | `note` |

Het levensverhaal en de levensverhaal-voorstellen zijn al in gewone taal en hebben geen `family`-veld.

De omzetting gebeurt op één plek (`src/lib/family.ts`, toegepast in `JourneyPage.vue`), in het geheugen,
dus zonder nieuwe API-call. De vaste teksten van de app zelf staan per doelgroep in `src/lib/wording.ts`
(bijv. "MDO" wordt "teamoverleg", "Peildatum" wordt "Stand van zaken op", de STIP-kopjes worden "Wat
speelt er", "Wat we willen bereiken", …). Een test (`tests/family.test.ts`) controleert dat er in de
familieweergave van de mock en in die vaste teksten geen vakjargon staat.

**Familie verbergt daarnaast:**

- SNOMED-codes en transcriptverwijzingen;
- de inbreng per persoon in het MDO;
- zorgniveau-cijfers;
- het dossiernummer en de diagnoses;
- de MMSE- en Katz-ADL-metingen.

Welke metingen familie wel ziet, staat in `FAMILY_MEASUREMENT_IDS` in `src/lib/derive.ts` en is gekoppeld
aan het `id` van de meting (nu alleen `gewicht`).

## Opbouw van de map

```
src/
  main.ts, App.vue        Opstart; App doet de ene API-call en bevat de globale CSS-variabelen
  JourneyPage.vue         Het ene bestand dat de gekozen variant inlaadt
  api/                    Contract (types.ts), ophalen (journey.ts), controle (validate.ts)
  stores/                 Pinia: journey (data, één keer opgehaald), settings (variant, weergave,
                          voorbereidingsblok) en detail (het ene zijpaneel)
  lib/                    Pure functies: afleiden, opmaak, labels, tijdlijn- en dashboardberekeningen
  components/prep/        Het blok MDO-voorbereiding bovenaan elke variant
  components/shared/      Onderdelen die overal terugkomen (zijpaneel, zorgplan, grafiek, MDO, details, …)
  components/book/        Onderdelen van het Levensboek
  components/timeline/    Onderdelen van de Tijdlijn
  components/dashboard/   Tegels en detailinhoud van het Dashboard
  views/                  BookView, TimelineView, DashboardView: alleen samenstelling
public/mock/journey.json  De mock-response
tests/                    Vitest-tests
```

Afspraken in de code:

- Componenten gebruiken `<script setup lang="ts">` met getypte props.
- Styling staat per component in `<style scoped>` en gebruikt de CSS-variabelen uit `App.vue`.
- Namen in de code zijn Engels; de teksten in de app zijn Nederlands.
- Vaste labels staan in `src/lib/labels.ts`.
- Imports gebruiken `@/` voor `src/`.

## Scripts

| Commando | Wat het doet |
|---|---|
| `npm run dev` | Dev-server op poort 8001 met hot reload |
| `npm run typecheck` | Typecontrole met vue-tsc |
| `npm test` | Vitest: contract van de mock, afgeleide data, stores (één API-call), tijdlijn, dashboard, MDO en zorgplan, familieteksten (geen vakjargon) |
| `npm run lint` | ESLint (Vue + TypeScript) |
| `npm run format` | Prettier op `src/` en `tests/` |
| `npm run build` | Productie-build naar `dist/` (nog niet in gebruik) |

## Herkomst van de mockdata

`public/mock/journey.json` is omgezet uit de vorige PHP-versie van deze journey en het scenario
`../scenarios/de-vries-nachtelijke-onrust.md`, met de SNOMED-suggesties uit `../data/snomed-mock.md`.

Aangevuld en ook verzonnen:

- het zorgplan;
- de status van de MDO-acties;
- het verloop tussen het MDO van 9 oktober en de peildatum van 22 oktober 2026, de dag vóór het
  evaluatie-MDO;
- de familieteksten (`family`), zoals de AI ze straks zou leveren.
Codes die met `DEMO-` beginnen zijn verzonnen. Het verloop na de peildatum is indicatief, geen
voorspelling.
