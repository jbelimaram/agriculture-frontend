# AgriTunisie — Application web et mobile

Application **web et Android** de AgriTunisie, application intelligente d'agriculture 4.0 (IoT et IA), réalisée dans le cadre de mon projet de fin d'études à l'ISI Médenine (2026).

> Back-end : [agriculture-backend](https://github.com/jbelimaram/agriculture-backend) · Chatbot : [agriculture-chatbot](https://github.com/jbelimaram/agriculture-chatbot)

## Fonctionnalités
- **Configuration de la ferme** sur une carte interactive : géolocalisation et dessin des parcelles.
- **Tableau de bord** : données des capteurs, météo et graphiques.
- **Détection des maladies** : photo de la feuille avec l'appareil photo, puis diagnostic par l'IA.
- **Prédiction du rendement** et historique des prédictions.
- **Irrigation intelligente** : état de la pompe et décisions de l'IA.
- **Chatbot agricole** intégré.
- **Forum communautaire**, notifications et historique des opérations.
- **Espace administrateur**.
- **Interface bilingue** français / arabe.
- **Mode démo** pour découvrir l'application sans compte.

## Technologies
Ionic 8 · Angular 20 · TypeScript · Capacitor (Android, caméra, géolocalisation) · Leaflet · Leaflet Draw · Chart.js · ApexCharts · ngx-translate

## Installation
Prérequis : Node.js, Ionic CLI (`npm install -g @ionic/cli`), et le back-end lancé.

    git clone https://github.com/jbelimaram/agriculture-frontend.git
    cd agriculture-frontend
    npm install

L'adresse de l'API se règle dans `src/environments/environment.ts` (`apiUrl`).

## Lancement
    ionic serve                    # version web : http://localhost:8100
    ionic build
    npx cap sync android
    npx cap open android           # ouvre le projet dans Android Studio

## Auteure
[Maram Jbeli](https://github.com/jbelimaram), projet de fin d'études, mention Excellent.
