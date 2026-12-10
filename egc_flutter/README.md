# egc_flutter

Application Flutter de l’Église Glorieuse du Christ.

Les visiteurs accèdent à la Bible et à l’accueil. L’accès aux autres rubriques
est accordé après validation de la demande d’adhésion par l’administration.
Les sessions membre déjà établies restent disponibles hors connexion jusqu’à
leur expiration.

## Services utilisés

L’application charge les annonces et l’état des directs depuis l’API Railway.
Les valeurs par défaut sont le site public EGC et son API de production.
Pour les remplacer lors d’un lancement ou d’une compilation :

```shell
flutter run --dart-define=EGC_SITE_URL=https://example.com --dart-define=EGC_API_URL=https://api.example.com
flutter build apk --release --dart-define=EGC_SITE_URL=https://example.com --dart-define=EGC_API_URL=https://api.example.com
```

Les annonces et les informations de vidéos déjà chargées restent consultables
hors connexion. La lecture d’un direct et l’envoi des formulaires à
l’administration nécessitent Internet ; les formulaires ne sont pas mis en
file d’attente hors ligne.

## Générer l’APK Android à télécharger

Générer un APK compatible avec les téléphones ARM 32 et 64 bits, sans changer
les fonctionnalités ni les ressources de l’application :

```shell
flutter build apk --release --target-platform android-arm,android-arm64
```

L’APK est créé dans `build/app/outputs/flutter-apk/app-release.apk`. Le publier
sous le nom `EGC-Flutter.apk` dans une release GitHub permet au bouton du site
de télécharger l’application Flutter.

## Getting Started

This project is a starting point for a Flutter application.

A few resources to get you started if this is your first Flutter project:

- [Learn Flutter](https://docs.flutter.dev/get-started/learn-flutter)
- [Write your first Flutter app](https://docs.flutter.dev/get-started/codelab)
- [Flutter learning resources](https://docs.flutter.dev/reference/learning-resources)

For help getting started with Flutter development, view the
[online documentation](https://docs.flutter.dev/), which offers tutorials,
samples, guidance on mobile development, and a full API reference.
