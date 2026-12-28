# Patiëntjourney – demo

Een demo-applicatie die de patiëntjourney van een cliënt in de dementiezorg laat zien. De app haalt de
patiëntdata op bij een AI-flow en toont die als Levensboek, Tijdlijn of Dashboard.

**De demodata is verzonnen. Niet voor klinisch gebruik.**

**Alleen frontend, geen opslag.** De app is bewust alleen met frontend-code gemaakt, zodat we in deze demo geen
patiëntdata opslaan. De data staat alleen in het geheugen van de browser en is weg na het verversen van de
pagina. De browser onthoudt alleen schermvoorkeuren, zoals de gekozen weergave.

**Voor het eerst hier?** Volg de onderdelen 1 tot en met 3 op volgorde.

1. [Installeren](#1-installeren)
2. [De `.env` invullen](#2-de-env-invullen)
3. [Starten](#3-starten)
4. [Hoe de dataflow werkt](#4-hoe-de-dataflow-werkt)
5. [Problemen oplossen](#5-problemen-oplossen)
6. [Meer informatie](#6-meer-informatie)

## 1. Installeren

Je hebt [Git](https://git-scm.com) en [Node.js](https://nodejs.org) 22.12 of nieuwer nodig. npm wordt met Node.js
meegeleverd. Open een terminal en controleer je versie:

```bash
node -v
```

Download het project en ga naar de map:

```bash
git clone https://github.com/bitfactory-justin-hoogvliet/MDO-p.git
cd MDO-p
```

Installeer de benodigde pakketten. De app staat in de map `journey`:

```bash
cd journey
npm install
cd ..
```

Je staat nu weer in de hoofdmap van het project.

## 2. De `.env` invullen

In `.env` staan het adres en de sleutel van de AI-flow. **Wil je alleen de demodata bekijken? Sla dit onderdeel dan
over.**

Maak in de hoofdmap (dus niet in `journey`) een kopie van het voorbeeldbestand:

```bash
cp .env.example .env
```

Open `.env` in een teksteditor en vul deze twee regels in:

```bash
AI_FLOW_URL=https://<host>/api/v1/run/<flow-id>
AI_FLOW_API_KEY=<jouw-api-key>
```

| Variabele | Wat vul je in? |
|---|---|
| `AI_FLOW_URL` | Het volledige adres van de AI-flow, inclusief `https://` |
| `AI_FLOW_API_KEY` | De toegangssleutel van de AI-flow |

Vraag beide waarden op bij de beheerder van de AI-flow. De andere variabelen in het bestand worden nu niet gebruikt
en mogen leeg blijven.

> Zet `.env` nooit in git en deel de sleutel niet. Zet ook geen `VITE_` voor deze namen: dan kan de waarde in de
> browser terechtkomen.

## 3. Starten

Start de app vanuit de hoofdmap:

```bash
cd journey
npm run dev
```

Laat de terminal open staan en open een van deze pagina's in je browser:

| Pagina | Wat zie je? | `.env` nodig? |
|---|---|---|
| <http://localhost:8001/demo-data> | Direct een verzonnen patiënt, zonder AI | Nee |
| <http://localhost:8001> | Een startscherm. Klik op **Patiëntdata ophalen** om de AI-flow aan te roepen | Ja |

Stoppen doe je met `Ctrl+C` in de terminal. Heb je `.env` aangepast? Stop de app dan en start hem opnieuw.

## 4. Hoe de dataflow werkt

Klik op de knop → POST naar `/api/flow` → Vite-proxy voegt de sleutel toe → AI-flow → JSON terug → controleren →
tonen

Er is één call naar de AI-flow. Hoe de AI de data samenstelt, valt buiten deze README. De codevoorbeelden zijn
ingekort; het volledige bestand staat er steeds bij.

### Stap 1: De call voorbereiden

Na de klik maakt de browser een bericht met de opdracht en een nieuw, willekeurig sessienummer. De opdracht
(`PATIENT_DATA_INPUT`) is nu nog een vaste testtekst. Er gaan geen patiëntgegevens mee.

[`journey/src/api/flow.ts`](journey/src/api/flow.ts)

```ts
const payload: FlowRequest = {
  output_type: 'chat',
  input_type: 'text',
  input_value: inputValue, // de opdracht: PATIENT_DATA_INPUT
  session_id: sessionId, // standaard crypto.randomUUID()
}
```

### Stap 2: De call versturen

De browser verstuurt het bericht naar het lokale adres `/api/flow`. Ondertussen ziet de gebruiker een laadscherm.

[`journey/src/api/flow.ts`](journey/src/api/flow.ts)

```ts
response = await fetch('/api/flow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
  body: JSON.stringify(payload),
})
```

### Stap 3: De sleutel toevoegen en doorsturen

De Vite-server is het doorgeefluik (proxy). Die voegt de sleutel uit `.env` toe en stuurt de aanvraag door naar
`AI_FLOW_URL`. Zo komt de sleutel nooit in de browser.

[`journey/vite.config.ts`](journey/vite.config.ts)

```ts
'/api/flow': {
  target: target.origin, // het domein uit AI_FLOW_URL
  changeOrigin: true,
  rewrite: () => `${target.pathname}${target.search}`, // het pad uit AI_FLOW_URL
  headers: apiKey ? { 'x-api-key': apiKey } : {},
}
```

### Stap 4: Het antwoord verwerken

De AI-flow stuurt de hele journey in één keer terug als JSON. De browser controleert die voordat er iets op het
scherm komt.

[`journey/src/stores/journey.ts`](journey/src/stores/journey.ts)

```ts
const body = await loader.fetch() // het antwoord ophalen
const checked = checkJourneyData(body, loader.name) // controleren en herstellen
data.value = checked.journey // de journey, alleen in het geheugen
issues.value = checked.issues // wat is weggelaten of aangepast
status.value = 'ready' // de pagina verschijnt
```

`checkJourneyData()` in [`journey/src/lib/dataCheck.ts`](journey/src/lib/dataCheck.ts) doet het volgende:

1. **Zoeken:** de journey uit het antwoord halen.
2. **Aanvullen:** lege en ontbrekende velden markeren en een veilige beginwaarde geven.
3. **Controleren:** kijken of de data aan de afgesproken structuur voldoet.
4. **Herstellen:** onbruikbare onderdelen weglaten of aanpassen. De rest blijft staan.

### Stap 5: De journey tonen

De app toont de journey. Wat ontbrak, leeg was of is aangepast, staat onderaan de pagina. Wisselen tussen
Levensboek, Tijdlijn en Dashboard of tussen Zorg en Familie geeft geen nieuwe call.

Lukt het ophalen niet, dan verschijnt er een foutmelding met de knop **Opnieuw proberen**. Die begint opnieuw bij
stap 1.

## 5. Problemen oplossen

| Probleem | Oplossing |
|---|---|
| `AI_FLOW_URL ontbreekt of is ongeldig in .env` | Controleer of `.env` in de hoofdmap staat en of het adres met `https://` begint. Start de app daarna opnieuw. |
| Foutmelding met `HTTP 401` of `HTTP 403` | De AI-flow weigert de toegang. Controleer `AI_FLOW_API_KEY` en start de app opnieuw. |
| `Port 8001 is already in use` | De app draait al in een andere terminal, of een ander programma gebruikt deze poort. Stop dat eerst. |
| `npm` geeft aan dat `package.json` niet gevonden is | Je staat in de verkeerde map. Ga eerst naar `journey`. |
| De AI-flow is niet bereikbaar | Gebruik <http://localhost:8001/demo-data>. Die pagina werkt zonder AI. |

## 6. Meer informatie

| Map | Wat staat er? |
|---|---|
| `journey/` | De app, gemaakt met Vue 3 en Vite |
| `scenarios/` | De uitgeschreven casussen |
| `data/` | De voorbeeldlijst met SNOMED-codes. Codes die met `DEMO-` beginnen, zijn verzonnen. |

De volledige datastructuur, de opbouw van de code en de testcommando's staan in
[`journey/README.md`](journey/README.md).

De proxy werkt alleen als de app via Vite draait (`npm run dev` of `npm run preview`). Voor een productieomgeving is
een eigen backend nodig die deze taak overneemt.
