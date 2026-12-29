# V2.15.0 · Observer une œuvre au piano

**Proposition pour revue · 29 décembre 2026**

Référence figée en lecture seule · V2.14.1 validée, `07ebc674cabbb5706e3669047cd7f32ab63d7e97`. Les chemins locaux renvoient à cette arborescence. Les évolutions de V2.14.2 devront être rapprochées de ce cadrage après sa revue.

**Choix proposé** — Donner à voir le [Prélude en mi mineur, op. 28 nº 4 de Chopin](sources.md) entier, sur le piano à queue de Jouer. Les accords répétés permettent de suivre plusieurs marteaux ensemble, de voir leur retour pendant la tenue et de distinguer touche relâchée et corde encore libre. Le nº 15 prolongerait l’observation des résonances mais allongerait les essais à froid. Le nº 16 éprouverait mieux les répétitions rapides, plus difficiles à suivre pour une première découverte.

La pièce sollicite une partie du clavier. **Les 88 touches doivent toutes fonctionner**, vérifiées séparément. Éviter de transposer le morceau pour remplir le clavier. Priorité à la justesse des gestes et à la lisibilité au ralenti. Une lecture pédagogique ne prétend pas restituer le jeu de Chopin.

## Aperçu du parcours

Depuis [Jouer](../../../studies/piano-v2/V2141.md), ouvrir **Options → Observer une œuvre**. Aucun cinquième mode dans le bandeau. Présenter une seule fiche avec titre, compositeur, édition et accès aux crédits. Garder la vue courante et suggérer **Mécanique** pour voir les marteaux. Aucun démarrage au chargement.

| Moment | Commandes visibles et effet |
|---|---|
| Fiche | **Écouter et observer** active le son depuis le geste dans le cadre. **Observer sans son** ne charge aucune prise. Retour sans effet sur le jeu libre. |
| Préparation | Après choix, libérer les notes manuelles, Maintien et Forte. Afficher les prises prêtes sur le total visé et **Annuler**. Démarrer dès que le départ est sûr. |
| Lecture | Remplacer les commandes de jeu libre par **Pause · Mesure courante / total · 1× · Passage · Tout arrêter**. Le clavier indique les gestes. Caméras et plein écran restent disponibles sans réinitialisation. |
| Pause | Examiner la pose figée, **Reprendre**, choisir 0,5×, 0,75× ou 1×, ou ouvrir **Passage**. Changer de vitesse en lecture applique une courte pause technique avec reprise automatique si tout est prêt. |
| Passage | Mettre en pause. Choisir première et dernière mesures incluses avec deux sélecteurs, puis **Lire une fois** ou **Répéter**. Afficher les bornes actives et offrir **Œuvre entière**. Annuler retrouve la position en pause. |
| Fin | Relâcher, laisser décroître, afficher **Rejouer** et **Retour au jeu libre**. **Tout arrêter** reste immédiat à tout moment, efface le passage et rend le clavier libre. |

**Un seul pilote à la fois.** Pendant la préparation, la lecture et la pause, bloquer les attaques manuelles à leur entrée commune, y compris les raccourcis et toute entrée MIDI future. Signaler « Pour jouer, quittez la lecture ». Ignorer les relâchements hérités et attendre un nouvel appui. Réutiliser le contrôle sonore du [bandeau](../../../studies/piano-v2/PlayTools.tsx). Couper le son fige la position, purge l’audio et propose de continuer en silence. Quitter Jouer détruit la session. Ne rien relancer au retour.

**Petit écran.** Dans l’espace des commandes remplacées, garder Pause et Tout arrêter accessibles même en paysage. Regrouper vitesse et passage dans un volet refermable. Ne masquer ni les touches ni la rangée de marteaux par une barre flottante. Pas de caméra qui poursuit la dernière note d’un accord. Si la vue est étroite, proposer Piano entier et signaler les attaques hors champ de chaque côté.

**Accessibilité.** Cibles de 44 px si possible, focus visible et restitué à la fermeture, commandes natives, libellés FR/EN selon l’hôte. Échap ferme d’abord le volet dans le respect du plein écran. Ne pas détourner Espace sur les boutons. Annoncer préparation, pause, erreur et fin, jamais chaque frappe. En mouvement réduit, indiquer discrètement touches tenues, étouffoirs levés et pédales sans flash ni trajet animé. Si le rendu 3D échoue, proposer l’état textuel et l’arrêt, sans promettre de vue mécanique de remplacement.

## Décisions à valider avant réalisation

1. Retenir [le témoin allemand de 1839 et une saisie interne](sources.md), sans fichier d’interprétation tiers. Valider séparément les ajouts pédagogiques, en particulier la pédalisation.
2. Accepter une première version avec forte binaire, les deux autres pédales au repos sauf indication justifiée, et des reprises sans nouvelle frappe. Voir les [règles mécaniques et temporelles](lecture.md).
3. Conserver les limites audio actuelles tant que la mesure de la pièce ne justifie pas de les revoir. Une impossibilité de jouer un accord entier bloque la version sonore.

## Feuille de route conditionnelle

| Étape future | Preuve attendue avant de poursuivre |
|---|---|
| 1 · Source et contenu | Identifier matériellement le témoin, vérifier les conditions d’usage, faire relire la saisie et les choix d’exécution. Produire le relevé des pics de voix et de mémoire. |
| 2 · Mécanique silencieuse | Vérifier les 88 trajectoires, les pédales, la reconstruction à une mesure et les transitions sur des scénarios techniques isolés. |
| 3 · Son local | Établir la synchronisation en sortie, l’intégrité des accords, le coût à froid et les reprises sous forte avant d’intégrer la pièce entière. |
| 4 · Parcours | Confronter les commandes à la V2.14.2 validée, intégrer sans doubler les contrôles, revoir bureau, mobile et accessibilité. |
| 5 · Revue | Exécuter la [grille de validation](lecture.md#validation-proposée), joindre captures représentatives, mesures et limites. Décider séparément de toute diffusion. |

Hors lot proposé · catalogue, import de fichiers, édition de partition, enregistrement, accompagnement interactif, comparaison avec le droit, simulation acoustique de résonance sympathique et demi-pédale. Aucun développement ni contenu musical produit à ce stade. Timeline reste suspendue.
