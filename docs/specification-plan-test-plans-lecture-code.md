# EGC - Spécification et plan de test du module Plans de lecture

## 1. Objet

Ce document décrit le comportement observable du module Plans de lecture tel qu'implémenté dans le code EGC, et propose un plan de vérification adapté à cette implémentation.

Sources analysées :
- plan général : `src/plan_lecture.json`
- écran du plan général : `src/components/Plandelecture.jsx`
- écran des plans personnalisés : `src/components/PersonalizedReadingPlan.jsx`
- historique : `src/components/Historique.jsx`
- routage : `src/App.jsx`
- stockage hors ligne : `src/services/offlineStorage.js`

## 2. Périmètre actuel

Dans le périmètre :
- accès au plan général depuis le hub Bible ;
- affichage du verse Psaumes 119:105 ;
- lecture du jour courante en deux créneaux, matin et soir ;
- validation séquentielle du plan général ;
- historique des journées complétées ;
- persistance locale web et Capacitor ;
- plans personnalisés sélectionnés par thème ;
- ouverture des passages dans la Bible locale ;
- réinitialisation du plan général depuis l'historique.

Hors périmètre confirmé par le code :
- synchronisation du compte ou entre appareils ;
- API pour lire ou sauvegarder la progression ;
- administration ou édition des plans.

## 3. Fonctionnement effectivement implémenté

### 3.1 Plan général

- Le fichier embarqué contient **334 jours**, chacun avec un passage matin et un passage soir.
- La progression commence au jour 1 si aucune donnée exploitable n'est trouvée.
- Les créneaux sont indépendants et enregistrés dès leur modification.
- Le bouton de validation exige que les deux créneaux soient cochés.
- La validation ajoute une entrée à l'historique et passe au jour suivant.
- Au dernier jour, le bouton affiche « Plan terminé » et ajoute le jour 334 à l'historique.
- L'historique est stocké séparément de la progression courante.
- Plusieurs mécanismes de stockage sont utilisés : IndexedDB, localStorage et SQLite lorsque disponible.

### 3.2 Plans personnalisés

- 16 thèmes sont proposés :
  Amour, Guérison, Espoir, Peur, Stress, Perte, Joie, Orgueil,
  Anxiété, Colère, Dépression, Paix, Patience, Jalousie, Tentation,
  Doute.
- Chaque thème contient 3 passages versifiés.
- Les thèmes sont indépendants de la sélection visuelle, mais la progression des lectures cochées est enregistrée dans une liste globale.
- Le système ne présente pas de notion de jour 1 à 7, ni de verrouillage.
- Une lecture peut être décochée à tout moment.
- Le thème actif est enregistré séparément.

### 3.3 Stockage actuel

Le plan général utilise principalement :
- `plan_lecture_progression`
- `plan_lecture_historique`

Structure observée :

```json
{
  "jourActuel": 12,
  "matinLu": true,
  "soirLu": false
}
```

Historique observé :

```json
[
  {
    "jour": 11,
    "matin_lu": 1,
    "soir_lu": 1,
    "date_completion": "2026-11-04T21:12:00.000Z"
  }
]
```

Les plans personnalisés utilisent :
- `egc_personalized_reading_progress`
- `egc_personalized_reading_theme`

## 4. Exigences fonctionnelles à vérifier

| ID | Exigence | Priorité |
|---|---|---|
| EF-01 | Les liens Bible ouvrent le plan général et le plan personnalisé | Haute |
| EF-02 | Le plan général affiche Psaumes 119:105 | Haute |
| EF-03 | Sans progression, le plan général démarre au jour 1 | Haute |
| EF-04 | Le jour courant affiche ses deux passages | Haute |
| EF-05 | Chaque créneau peut être coché et sauvegardé | Haute |
| EF-06 | La validation reste inactive sans les deux coches | Haute |
| EF-07 | La validation ajoute au jour suivant | Haute |
| EF-08 | L'historique est ordonné et compteur correctement | Moyenne |
| EF-09 | Un passage ouvre la Bible puis conserve l'état au retour | Haute |
| EF-10 | La progression persiste après fermeture et redémarrage | Haute |
| EF-11 | Les thèmes personnalisés s'affichent et un seul est actif | Haute |
| EF-12 | La liste affichée correspond exclusivement au thème actif | Haute |
| EF-13 | Les coches personnalisées persistent hors ligne | Moyenne |
| EF-14 | La réinitialisation générale remet jour 1 sans erreur | Moyenne |
| EF-15 | Une donnée locale illisible revient sans erreur au jour 1 | Haute |

## 5. Règles de gestion

| ID | Règle |
|---|---|
| RG-01 | Une journée générale ne peut être validée que si matin et soir sont cochés |
| RG-02 | Une journée validée ne reste pas dans une séquence modifiable : elle passe au jour suivant |
| RG-03 | Une coche peut être décochée avant validation |
| RG-04 | Après le jour 334, l'écran indique que le plan est terminé |
| RG-05 | Une donnée absente ou invalide doit donner une progression saine au jour 1 |
| RG-06 | Plusieurs sources locales doivent rester cohérentes : priorité au stockage hors ligne, puis SQLite, puis localStorage |

## 6. Exigences non fonctionnelles

| ID | Exigence | Cible |
|---|---|---|
| ENF-01 | Plan général et personnalisés utilisables hors ligne | 100 % des écrans disponibles |
| ENF-02 | Affichage du plan sur smartphone | Cible < 1,5 s |
| ENF-03 | Retour visuel d'une coche | Cible < 200 ms |
| ENF-04 | Compatibilité | Android 10+, Chrome/Safari récents, largeur >= 360 px |
| ENF-05 | Accessibilité | Zones tactiles >= 44 px, contraste >= 4,5:1, cases accessibles |
| ENF-06 | Taille de stockage | Progression générale limitée et historique compact |
| ENF-07 | Confidentialité | Aucun envoi réseau de la progression |

## 7. Écarts détectés avec la spécification PDF

| Point | Spécification PDF | Implémentation actuelle | Gravité |
|---|---|---|---|
| Durée du plan général | 365 jours | 334 jours | Bloquante |
| Thèmes personnalisés | 4 : Amour, Guérison, Espoir, Peur/Anxiété | 16 thèmes | Majeure |
| Plan thématique | 7 jours avec matin/soir | 3 passages libres, sans jour ni séquence | Bloquante |
| Clé/progression générale | `egc.readingPlan.general` | `plan_lecture_progression` | Majeure |
| Format de progression | `currentDay`, `today`, `completed`, `validatedAt`, `version` | `jourActuel`, `matinLu`, `soirLu`; historique séparé | Majeure |
| Route personnalisée | `/planlecture-personnalise` | `/plan-lecture-personnalise` | Majeure |
| Bouton « Recommencer » | Sur l'écran terminé | Réinitialisation depuis l'historique | Majeure |
| Séparation des plans personnalisés | Progression propre par thème | Liste globale de références cochées | Majeure |
| Jours verrouillés | Jour N+1 seul consultable | Aucun verrouillage explicite des journées | Majeure |

## 8. Plan de test

### 8.1 Stratégie

- tests unitaires Vitest : utilitaires de progression, migration de stockage, format d'historique ;
- tests React Testing Library : coches, bouton, thèmes, données invalides ;
- tests Playwright : navigation, validation, persistance, responsive ;
- recette APK Capacitor : mode avion, redémarrage, retour arrière, Android 10+ ;
- audit Lighthouse/TalkBack : accessibilité et absence de requêtes réseau pour la progression.

L'état actuel du dépôt ne contient pas de dépendance Vitest, React Testing Library ou Playwright dans `package.json`. Ces outils doivent être ajoutés avant l'automatisation.

### 8.2 Jeux de données

- stockage général absent ;
- général au jour 12 avec matin coché ;
- général au jour 334 ;
- JSON invalide dans les clés locales ;
- historique vide, puis 11 entrées ;
- chacun des 16 thèmes ;
- progression personnalisée vide et déjà cochée.

### 8.3 Cas de test

| ID | Exigence | Préconditions | Étapes | Résultat attendu |
|---|---|---|---|---|
| CT-01 | EF-01 | App ouverte | Ouvrir Bible, toucher le plan de l'église puis le plan personnalisé | Les deux écrans s'affichent |
| CT-02 | EF-02 | Stockage général absent | Ouvrir le plan général | Psaumes 119:105 est visible avec son texte |
| CT-03 | EF-03, EF-04 | Stockage général absent | Ouvrir le plan général | Jour 1, matin et soir, aucune coche |
| CT-04 | EF-05 | Jour 1 | Cocher matin, recharger | Matin reste coché, soir reste vide |
| CT-05 | EF-06 | Jour 1 | Observer puis cocher seulement matin ou soir | Bouton désactivé |
| CT-06 | EF-07 | Jour 1 | Cocher matin et soir, valider | Jour 2, coches effacées |
| CT-07 | EF-08 | Jour 1 validé | Ouvrir l'historique | Jour 1 visible, date présente, compteur 1 |
| CT-08 | EF-09 | Jour 1 | Toucher matin puis revenir | Bible au bon chapitre, état conservé |
| CT-09 | EF-10 | Jour 12, matin coché | Fermer/recharger l'onglet | Jour 12 et matin coché sont restaurés |
| CT-10 | EF-10 | Même état sur APK | Forcer l'arrêt puis redémarrer | Même progression |
| CT-11 | EF-11 | App ouverte | Ouvrir les plans personnalisés | 16 thèmes sont visibles |
| CT-12 | EF-12 | Écran thèmes | Choisir Guérison puis Espoir | Une seule liste correspond au thème actif |
| CT-13 | EF-13 | Thème actif | Cocher les passages, recharger | Progression personnalisée restaurée |
| CT-14 | EF-14 | Plan général validé | Ouvrir l'historique et confirmer la reprise | Jour 1, historique vide |
| CT-15 | EF-15 | Clés locales contenant du JSON invalide | Ouvrir le plan général | Jour 1 sans exception visible |
| CT-16 | RG-01 | Jour 334 | Cocher les deux créneaux, valider | Plan terminé |
| CT-17 | RG-02 | Plusieurs jours disponibles | Valider plusieurs jours consécutifs | Historique croît et jour courant avance sans saut |
| CT-18 | RG-03 | Jour courant | Cocher puis décocher matin | Matin devient vide, bouton reste désactivé |
| CT-19 | RG-06 | IndexedDB, SQLite et localStorage différents | Recharger | Une priorité de stockage déterministe est appliquée |
| CT-20 | ENF-01 | APK hors ligne | Parcourir plan, Bible et thèmes | Tout reste utilisable |
| CT-21 | ENF-02 | Tecno Camon | Mesurer 10 ouvertures | Médiane d'ouverture < 1,5 s |
| CT-22 | ENF-03 | Web mobile | Mesurer 10 coches | Médiane du retour visuel < 200 ms |
| CT-23 | ENF-04 | Chrome, Safari, APK | Tester 360 px puis Android 10+ | Mise en page et actions utilisables |
| CT-24 | ENF-05 | Web et APK | Audit Lighthouse/TalkBack | Cases annoncées, zones >= 44 px |
| CT-25 | ENF-07 | Réseau ouvert dans les outils navigateur | Valider une journée | Aucune requête contenant la progression |

## 9. Points bloquant la conformité avant recette

1. Corriger ou documenter officiellement le nombre de jours : 334 contre 365.
2. Aligner les thèmes, le nombre de jours et la route avec la spécification.
3. Ajouter une progression thématique propre si les 7 jours sont requis.
4. Rendre les jours débloqués réellement verrouillés.
5. Proposer clairement « Recommencer » à la fin du plan général.
6. Corriger la réinitialisation vers la route réelle `/PlanDeLecture`.
7. Ajouter une gestion explicite de la version du format de stockage.
8. Ajouter les tests automatisés et les outils de test indiqués.

## 10. Critères de sortie

- tous les cas Haute réussis ;
- aucun défaut bloquant ou majeur ouvert ;
- 334 ou 365 jours confirmé officiellement ;
- modèles de stockage documentés ;
- route personnalisée confirmée ;
- test hors ligne validé sur APK ;
- procès-verbal indiquant appareil, OS, navigateur, date, résultat et preuve.
