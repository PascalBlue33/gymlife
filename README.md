# GymLife

Mobile Gym-Tracking-App auf Basis von Expo SDK 54 und Expo Router. Das Produkt ist konsequent auf Krafttraining, Trainingsplanung und messbaren Fortschritt ausgerichtet.

## Funktionen

- Aufgeräumtes Home-Dashboard mit heutigem Trainingsplan, Wochenfortschritt und letzter Einheit
- Erststart-Onboarding mit Zielrichtung, bekanntem Trainingssplit, frei anpassbaren Wochentagen sowie Übungen und Satzanzahl pro Einheit
- Ganzkörper-, Push/Pull/Legs-, Ober-/Unterkörper-, Arnold- und Bro-Split
- Lokal gespeichertes Profil für Trainingsplan, Zielrichtung und Zielgewicht
- Tagesbezogene Workouts mit den geplanten Übungen sowie Eingaben für Gewicht und Wiederholungen je Satz
- Gewichtsziel mit klarer Richtung: Zunehmen oder Abnehmen
- Dauerhafter Gewichts- und Volumenverlauf mit Fortschrittsgraphen für einzelne Übungen
- Bottom-Navigation für Home, Training, Körper und Statistics

## Lokal starten

```bash
npm install
npm start
```

Danach kann die App im Browser, in Expo Go oder in einem Android-/iOS-Simulator geöffnet werden.

## Prüfung

```bash
npx tsc --noEmit
npm run lint
npx expo export --platform web
```
