# Feuille de route · De la pose à la seconde frappe

[Question et expérience](cadrage-v2-6.md) · [Sources](sources-v2-6.md) · [Inventaire et mesures logicielles](audit-v1-v2-6.md)

**Point d’arrêt actuel, revue documentaire.** Base validée [V2.5.3](https://github.com/lgasteceau/inside-the-piano/commit/56e257c442bf77a52f457b77ce69efd79677bff9). La première décision porte sur le prototype à une note. Les étapes suivantes restent conditionnelles.

## 1 · Référence et faisabilité avant de dessiner

- Choisir une mécanique à queue identifiée. Avec un technicien, consigner modèle, note, état des feutres, réglage, position du doigt, enfoncement au bord de touche, échappement, chute, attrapage et retour du bâton. Réserver un point de vue latéral fixe avec échelle dans le plan mesuré. Distinguer une action de démonstration dépourvue de cordes d’un instrument capable de confirmer un impact.
- Relever simultanément touche, queue de marteau et attrape, tête et cordes, talon et bouton, sommet du bâton, rouleau, levier et vis de chute. Si deux vues sont nécessaires, les synchroniser. Documenter occultations, parallaxe, cadence, taille du pixel et incertitude temporelle. Un contact caché reste indéterminé. [Principe de suivi expérimental, fig. 14 et 15 citées par les auteurs](https://www.sciencedirect.com/science/article/abs/pii/S0094114X21000549).
- Après la même première frappe attrapée, varier séparément remontée, durée d’attente et vitesse de retour. Répéter chaque essai, relever les vitesses réellement obtenues et le nombre de succès sur le total. Ajouter maintien, retour complet et pression lente. Conserver les cas contradictoires. Si les données manquent, rester sur une démonstration qualitative dont chaque pose est identifiée comme schématique.

**Sortie attendue** — planche annotée d’un échec, d’une réussite partielle et d’une réussite depuis le repos. Accord technique sur l’ordre des contacts avant toute calibration. Aucun millimètre ou délai de réarmement attribué au D par analogie avec Kawai.

## 2 · V2.6.0 · Prototype isolé de Do4

| Couche | Informations à conserver | Erreur à prévenir |
|---|---|---|
| Entrée | Temps de l’essai, profondeur du doigt, sens, vitesse prescrite, point d’inversion et maintien | Confondre temps, progression de leçon et distance. Repartir arbitrairement à la phase V1 0,24. |
| Mécanique | Angles et positions, état retenu/libre, appui du levier, jeu talon–bouton, recouvrement utile bâton–rouleau, sens du déplacement et reprise de charge | Déclarer le bâton prêt sur la seule distance au rouleau. Une distance positive peut décrire une pièce déjà sortie. |
| Événements | Libération de l’attrape, retour du bâton, entraînement, échappement, contact, séparation et rebond pour chaque tentative | Créer une frappe au changement de direction, compter deux fois une image de contact ou perdre un choc entre deux images. |
| Restitution | Même trace pour pose 3D, texte, repères et compteur. État de l’étouffoir indépendant. Ralenti appliqué à la lecture seule. | Assimiler étouffoir levé, réarmement et son nouveau. |

Le prototype doit **continuer depuis la pose courante**. Après attrapage, vérifier la libération de la queue et le soutien du rouleau. Vérifier ensuite que le talon peut revenir et que la pointe a réellement retrouvé son côté porteur sous le rouleau, sans traversée. Lors de l’inversion, absorber le jeu avant l’entraînement. Si le bâton reste à côté, conserver ce trajet manqué jusqu’au retour possible. Une fois la mécanique revenue au repos, l’essai ordinaire doit fonctionner indépendamment de l’échec précédent.

Utiliser d’abord le trajet validé jusqu’à la tenue. Contrôler les surfaces réelles du dessin au raccord avec le retour. Les fonctions de jeu et le ressort dessiné de V2.5.3 ne calculent ni frottement ni inertie. Si la géométrie seule ne permet pas de trancher, proposer des arrêts comparatifs validés, sans seuil caché. Un modèle à forces, masses, raideurs et dissipations identifiées exigerait un projet distinct.

## 3 · Recette avant toute intégration

| Contrôle proposé | Critère de passage |
|---|---|
| Ordre et comptage | Maintien et inversion précoce donnent 1 impact. Retour partiel validé et retour complet donnent chacun 2 impacts. Le deuxième suit un nouvel entraînement et un nouvel échappement. Aucune frappe au seul retour. |
| Continuité | Comparer les poses juste avant et juste après chaque inversion et contact, puis densifier le balayage. Aucun saut d’angle ou de position, aucune traversée rigide. Documenter les tolérances numériques selon l’échelle et les contacts souples. |
| Mémoire | Pour une même profondeur à la descente et à la remontée, conserver les états distincts. Inversions multiples, essai raté puis relâchement complet et nouvel essai. Aucun blocage. |
| Horloge | Rejouer les mêmes traces à plusieurs cadences, avec image sautée, pause, ralenti et mouvement réduit. Même ordre et mêmes comptes. Un retour arrière dans la trace ne produit aucun événement de jeu. |
| Navigation | Accès depuis la phase 7, retour à Anatomie et Observer, puis reprise exacte. Vérifier lien direct, historique, perte de focus, onglet masqué, annulation tactile et touche clavier maintenue. Aucun son tardif ni nouvelle pression implicite. |
| Lecture | Sans son, demander de montrer la pièce revenue, d’expliquer l’échec puis d’obtenir deux frappes sans retour complet. Si l’élève ne voit que la couleur du verdict, revoir la coupe. |
| Écrans | PC 1 440 × 900 puis tablette 1 024 × 768 et mobiles 390 × 844 et 320 × 650. Au clavier seul, au toucher et à zoom majoré, conserver accès au curseur, aux pas et au verdict. Vérifier aussi un appareil réel avant conclusion tactile. |
| Non-régression | Repasser les suites existantes, TypeScript, lint et build. Comparer les huit poses, les quatre leçons, C4 interrompu à la sortie, le silence des registres, les neuf familles et les retours. |
| Charge | Comparer témoin 5693 et prototype par paires AB/BA répétées à taille, caméra, matériel et définition identiques. Rapporter médiane et p95 des temps d’image, images/s, passes, charge au repos et hors vue. Éviter une seconde scène permanente pour la loupe. Investiguer toute dégradation reproductible. |

## 4 · Arbitrages ultérieurs

Après validation du prototype, arbitrer entre la suite du Geste et une entrée autonome selon la facilité à retrouver l’expérience dans la galerie. N’ajouter le droit interactif qu’avec une seconde référence et un contrôle de la commande commune. Reporter la pédale douce, la levée collective, la résonance sympathique et les rafales. Pour un éventuel son, vérifier d’abord la reprise d’une note encore vibrante. Deux déclenchements du même échantillon ne constituent pas une mesure de cette interaction.
