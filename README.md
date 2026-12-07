# Patiëntjourney – demo

Een prototype van de patiëntjourney van een cliënt in de dementiezorg, gebaseerd op de biografie.
De Vue-app staat in `journey/`; zie `journey/README.md` voor het starten en de details.

**Alle gegevens zijn verzonnen.** Codes die met `DEMO-` beginnen, zijn ook verzonnen.
**Niet voor klinisch gebruik.**

## Opbouw

| Map | Wat staat er |
|---|---|
| `journey/` | De Vue 3 + Vite-app (de patiëntjourney) |
| `scenarios/` | De casussen als `.md`, gedeeld met de app |
| `data/` | De SNOMED-mock (`snomed-mock.md`), gedeeld met de app |

## Omgevingsvariabelen

Er is één `.env` in de hoofdmap voor de hele applicatie. Die staat in `.gitignore` en komt nooit in git.
Het voorbeeld met alle variabelen staat in `.env.example`; voeg daar elke nieuwe variabele aan toe
(zonder echte waarde). Eerste keer:

```bash
cp .env.example .env
```

## Starten

Zie `journey/README.md`. Vereist: Node.js 22.12 of nieuwer.
