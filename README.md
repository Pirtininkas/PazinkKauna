# Kauno Tyrinėtojas

Interaktyvus Kauno miesto pažinimo žaidimas su OpenStreetMap žemėlapiu, GPS artėjimo zonomis (`≤ 50 m` fotografavimo riba), lyderių lentele ir mėnesio prizais.

## Reikalavimai

- **Node.js** (18+ arba naujesnė LTS versija) ir **npm** (ateina kartu su Node.js)
- Šiuolaikinė naršyklė (Chrome, Firefox, Edge, Safari)

Pasitikrinti, ar įdiegta:

```bash
node -v
npm -v
```

## Paleidimas nuo nulio

1. Atsisiųskite repozitoriją ir įeikite į projekto aplanką:

```bash
git clone https://github.com/Pirtininkas/PazinkKauna
cd kauno-tyrinetojas
```

2. Įdiekite priklausomybes:

```bash
npm install
```

3. Paleiskite lokalią kūrimo aplinką:

```bash
npm run dev
```

4. Atsidarykite terminale parodytą adresą naršyklėje (dažniausiai `http://localhost:5173`).

## Kitos komandos

- **Gamybinė versija (`dist/`):**
  ```bash
  npm run build
  ```
- **Gamybinės versijos peržiūra lokaliai:**
  ```bash
  npm run preview
  ```

## Naudinga žinoti

- **GPS veikimas:** Naršyklės geolokacija veikia per `http://localhost` arba `https://`. Jei testuojate ne Kaune arba be tikro GPS, žemėlapio apačioje galite įjungti **GPS simuliatorių**.
- **Fotografavimo riba:** Radinio nuotrauką galima įkelti tik priartėjus `≤ 50 m` atstumu iki objekto.
- **Administratoriaus skydelis:** Pasiekiamas tiesioginiu adresu `/admin` (pvz., `http://localhost:5173/admin`, numatytasis PIN kodas: `2026`).
- **Duomenų saugojimas:** Progresas, taškai ir pridėtos vietos saugomi naršyklės `localStorage`.
