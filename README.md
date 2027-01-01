# Pioche

Une carte à la fois, sans jamais savoir ce qui vient après.

**Jouer : https://yahdhih.github.io/pioche/**

Pioche est un site de révision inspiré de [keybr](https://www.keybr.com) : des tâches de quelques secondes, tirées au hasard, qui s'adaptent à ce que tu sais. Il couvre les six cours de la phase 2 du master de calcul haute performance : optimisation de code (AOC), compilation, méthodes numériques (MPNA), paradigmes de programmation (PPCS), calcul quantique et simulation moléculaire.

126 notions, 708 questions écrites, 125 générateurs d'exercices et 187 missions (vidéos, pages à lire, labos dans le navigateur, passages de cours).

## Les règles

- **La carte suivante est cachée.** On ne voit que le cours, jamais la notion. Le hasard mélange trois sources : les notions en cours, les rappels du jour et les vieux souvenirs.
- **L'inconnue.** De trois à huit notions sont en cours. Quand l'une est sue, une inconnue prend sa place, et une autre peut surgir à tout moment. À la première rencontre, on devine avant d'apprendre.
- **Le pari.** À chaque réponse, on dit si on est sûr. Se tromper en étant sûr coûte plus que cela ne rapporte : le mieux est d'être honnête.
- **Les rappels.** Une notion sue revient le lendemain, puis à 3, 7, 21 et 45 jours. Retrouvée trois jours différents, elle est acquise.
- **Les surprises.** Coffres, quitte ou double, éclairs de 45 secondes, examen de la semaine, et des missions scellées : partir lire ou regarder quelque chose, puis revenir répondre à des questions dessus.
- **L'objectif du jour.** Une barre se remplit avec le temps passé, corrections et missions comprises. Un clic dessus change la durée, de 1 à 600 minutes. Une fois l'objectif atteint, le jeu propose de se reposer.
- **Le couvre-feu.** Un rappel, à l'heure de son choix. Le jeu ne pousse pas à veiller.

La page *Avancement* montre la progression par cours, la justesse et la vitesse dans le temps, le calendrier, les rappels à venir, et si les « sûr » sont mérités.

## Les données

Tout reste dans le navigateur : pas de compte, pas de serveur, pas de mesure d'audience. La sauvegarde s'exporte et s'importe dans *Réglages*. Le site marche hors ligne après la première visite et s'installe sur un téléphone.

## Le contenu

Les questions sont rédigées à partir de cours de master ; chaque notion cite sa source. Les supports de cours eux-mêmes ne sont pas dans ce dépôt : les missions « passage de ton cours » donnent seulement un nom de fichier et des pages. Une erreur ? Ouvre une *issue*.

Ajouter une question, c'est ajouter quelques lignes dans `cours/<cours>.txt` :

```text
# ident | Nom de la notion
une: L'idée en une phrase.
casse: Le cas où elle ne marche plus.
ref: Cours 3, p. 12-18

? Une question à choix. Le premier signe dit si l'option est juste.
+ la bonne réponse
- une mauvaise réponse
- une autre
> L'explication, montrée après la réponse. Formules en $\LaTeX$, code entre `accents graves`.

? Une réponse en nombre.
= 0,125 ; tol=0.02 ; u=flop/octet

! V Une affirmation vraie.
! F Une affirmation fausse.

% nomDuGenerateur
```

Les autres formes :

| Forme | Écriture |
|---|---|
| Plusieurs bonnes réponses | plusieurs lignes `+` |
| Texte court | `~ réponse \| autre réponse acceptée` |
| Remettre dans l'ordre | `1) …`, `2) …`, dans le bon ordre |
| Associer | `& gauche => droite` |
| Trouver la ligne fautive | `\| ligne de code` et `\|> ligne fautive` |
| Réciter | `* point à retrouver` |

Trois règles d'écriture :

- **Une question se comprend seule**, puisque la notion reste cachée.
- **La bonne réponse n'est pas la plus longue.** Sinon, on gagne sans rien savoir.
- **Une explication cite la réponse, jamais sa place** : les réponses sont mélangées à l'écran.

Les pages citées sont celles du fichier PDF, qui diffèrent parfois du numéro imprimé en bas.

### Choisir les cours en jeu

La liste `ORDRE`, dans `js/moteur.js`, décide des cours en jeu. Sept autres cours, déjà écrits, attendent en réserve dans `cours/` : `cuda`, `par`, `csc`, `edp`, `dda`, `immc` et `qiskit`. Pour en remettre un, ajouter son nom à `ORDRE` et ses exercices dans `js/gen/index.js`, puis lancer `npm run version`. La progression faite sur un cours en réserve est gardée, et revient avec lui.

Le calcul quantique suit le cours du master. Jusqu'à fin 2026, il suivait Qiskit : ce contenu est devenu `cours/qiskit.txt`, et la progression faite dessus reste dans la réserve de la sauvegarde sous ses anciens noms, `quant.patron`, `quant.portes`, etc. Pour la reprendre avec ce cours, il faudra y remplacer `quant.` par `qiskit.`.

### Les autres fichiers

Les missions sont dans `cours/missions.txt`, les anecdotes des coffres dans `cours/eclats.txt`, et les exercices calculés dans `js/gen/`.

## Le code

HTML, CSS et JavaScript, sans outil de construction. Pour l'essayer chez soi, il faut un petit serveur, car un navigateur refuse les modules d'un fichier ouvert depuis le disque (`index.html` renvoie alors vers le site) :

```bash
python3 -m http.server 8000
```

Les tests demandent Node 20 ou plus :

```bash
npm test
```

Ils vérifient la forme de chaque question et de chaque formule, tirent des centaines de variantes de chaque générateur et simulent trois joueurs pendant 60 jours.

Après toute modification, relancer `npm run version` : il met à jour la liste des fichiers dans `index.html`, `sw.js`, qui garde le site hors ligne, et `css/repli.css`, les couleurs pour les navigateurs d'avant 2024.

Après avoir ajouté ou renommé un fichier, lancer `npm run bloqueurs` : il cherche son nom dans les listes des bloqueurs de publicité. Un fichier appelé `quant.js`, comme le mouchard de Quantcast, a déjà empêché le jeu de démarrer.

Si un fichier se perd en route, la garde écrite dans `index.html` recharge la page, puis refait la copie hors ligne, puis dit ce qui bloque. Elle ne touche jamais à la progression.

## Merci à

- [KaTeX](https://katex.org) pour les formules (licence MIT, dans `lib/katex/`)
- [IBM Plex](https://github.com/IBM/plex) pour les caractères (licence OFL, dans `polices/`)
- [keybr](https://www.keybr.com) pour l'idée des petites tâches qui s'adaptent
