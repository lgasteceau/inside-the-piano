# Inside the Piano · Atelier d’écoute V2.10.1

**Essai privé dans ce dossier de travail.** Le [bilan](../piano-v2/V2101.md) compare quatre prises originales d’un Yamaha C5, leur copie légère et le Do4 de la visite. La visite et les cinq parcours restent autonomes.

## Écouter en local

Depuis la racine du dépôt, avec Node 22.21 ou plus récent, lancer la commande suivante.

```sh
node studies/acoustique/serve.mjs
```

Ouvrir [La0 et La5](http://127.0.0.1:5721/?note=La0&version=A&vue=decroissance&autre=A5-flac), [Do3 en AAC et FLAC](http://127.0.0.1:5721/?note=Do3&version=B&vue=timbre&autre=C3-flac), [l’attaque de Do4](http://127.0.0.1:5721/?note=Do4&version=B&vue=attaque&autre=C4-flac) ou [le Do4 de la visite](http://127.0.0.1:5721/?note=Do4&version=temoin&vue=timbre&autre=C4-flac). `Ctrl+C` ferme le serveur. Si nécessaire, `ACOUSTIQUE_PORT` change le port sur la boucle locale.

1. Commencer à faible volume. La page s’ouvre en silence. Choisir une note pour démarrer sa lecture à vitesse 1. Utiliser **Arrêter** ou **Échap** pour couper le son ou annuler une préparation.
2. Choisir une deuxième prise dans la légende. Alterner les deux petits boutons de lecture, puis inverser l’ordre sans toucher au volume. Pour isoler le codage, comparer la même note en **A** puis **B**. Le témoin MP3 a une couche inconnue.
3. Déplacer le trait de lecture au doigt, à la souris ou avec les flèches. Le point mobile de la décroissance suit la sortie estimée. Le texte et les valeurs restent disponibles en mouvement réduit et sans écouter.
4. **Préparer sans jouer** décode le lot actif. **Jouer les quatre** les déclenche ensemble. **Mesures et mémoire** affiche les délais de cette session et permet de libérer les tampons.

## Périmètre et provenance

Les huit fichiers d’essai, leur notice et les rapports numériques sont locaux, dans `build/acoustique-v2101/` ignoré par Git. Conserver ce dossier pour la revue. Un clone du code seul ne contient pas l’essai. Le serveur lit les quatre FLAC et les quatre M4A dans `prives/` et le MP3 existant dans `public/audio/salamander/`. Il ne télécharge rien, vérifie les empreintes du [manifeste](prises.json) et ne sert que les ressources prévues sur `127.0.0.1`. Ne pas publier le dossier privé.

**Salamander Grand Piano V3**, [Alexander Holm](https://rytmenpinne.wordpress.com/sounds-and-such/salamander-grandpiano/), édition FLAC de kinwie chez [sfzinstruments, révision 3382bf9](https://github.com/sfzinstruments/SalamanderGrandPiano/tree/3382bf9496bba2486f5ab0de55a264d1dfc38404), [CC BY 3.0 Unported](https://creativecommons.org/licenses/by/3.0/). Le 27 décembre 2026, conversion locale de chaque FLAC v8 en AAC-LC stéréo à 48 kHz et 112 kbit/s avec Apple afconvert 2.0. Niveaux, début et fin conservés. [Do4 témoin de Tonejs/audio](https://github.com/Tonejs/audio/blob/efd8296360f9526e379bfbe5c1698ff54d6a1d34/salamander/README), Alexander Holm, CC BY 3.0, lu à sec. Voir les [crédits et réserves par édition](../piano-v2/V2100-droits.md).

## Refaire les contrôles

Chrome installé et dépendances de développement du dépôt requises. Chaque test ouvre un profil temporaire sans fenêtre, avec sortie muette, puis le ferme. Les bancs démarrent leur propre serveur éphémère. Ils ne nécessitent pas le serveur de revue.

| Commande depuis la racine                    | Résultat dans `build/acoustique-v2101/`                                                                                         |
| -------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `node studies/acoustique/mesurer.mjs`        | Recalcule `mesures.json` à partir des neuf fichiers vérifiés, sans les modifier. Redémarrer le serveur de revue après recalcul. |
| `node studies/acoustique/verifier.mjs`       | Vérifie les empreintes, les mesures et les interactions sur quatre formats.                                                     |
| `node studies/acoustique/banc.mjs`           | Actualise `banc.json` pour les trois états de cache, A/B puis B/A.                                                              |
| `node studies/acoustique/banc.mjs --reseau`  | Actualise `reseau.json` pour le premier AAC sous deux débits simulés.                                                           |
| `node studies/acoustique/banc-interface.mjs` | Actualise `interface.json` pour les boutons et le repère à chaud.                                                               |

Avec `--images-espacees`, le dernier banc ajoute un rappel graphique d’attente à chaque image, sans modifier l’audio, et écrit `interface-espacee.json`.

Les tests mesurent le logiciel. L’écoute comparative, les sorties physiques et les autres navigateurs restent à valider avant de choisir un format.
