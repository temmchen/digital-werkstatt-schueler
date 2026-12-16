# Digital-Werkstatt – Cahier de l’élève

Avec la Digital-Werkstatt (l’atelier numérique), tu étudies des circuits de technique numérique : ET, OU, NON, la bascule RS (un élément de mémoire avec les entrées S = mise à un et R = remise à zéro) et les compteurs. Tu vois tout de suite comment les sorties évoluent au cours du temps, et tu peux résoudre des exercices et te contrôler toi-même.

Ce cahier décrit d’abord les bases (démarrage, chronogramme), puis, pas à pas, les cinq zones du programme.

## Contenu

1. [Premiers pas](#1-premiers-pas)
2. [Lire le chronogramme](#2-lire-le-chronogramme)
3. [L’établi](#3-létabli)
4. [La fonction logique](#4-la-fonction-logique)
5. [L’atelier de circuits](#5-latelier-de-circuits)
6. [Les exercices](#6-les-exercices)
7. [L’export](#7-lexport)
8. [Imprimer et créer un PDF](#8-imprimer-et-créer-un-pdf)
9. [Quand quelque chose ne marche pas](#9-quand-quelque-chose-ne-marche-pas)
10. [Petit lexique](#10-petit-lexique)

---

## 1. Premiers pas

### Démarrer le programme

Ouvre dans un navigateur récent (Safari, Chrome, Edge ou Firefox) l’adresse

**<https://temmchen.github.io/digital-werkstatt-schueler/?lang=fr>**

Tu n’as rien à installer. À la première ouverture, tu te connectes avec l’accès que te donne ton enseignant (invitation par code QR ou identifiant et mot de passe). Le programme n’enregistre rien sur toi ; les réglages comme la langue restent seulement dans ton navigateur.

### La barre du haut

En haut de la fenêtre se trouvent le nom du programme et ces éléments de commande :

| Élément | Effet |
|---|---|
| Langue | Change entre le français et l’allemand. Le programme retient ton choix. |
| Niveaux logiques | `0 / 1` ou `L / H`. Avec `L / H`, les niveaux s’appellent *Low* (bas, 0) et *High* (haut, 1). Le choix vaut pour tous les affichages et pour les fichiers PDF. |
| Présentation | Agrandit l’écriture et les chronogrammes, par exemple pour le projecteur. Un deuxième clic revient à la taille normale. |
| Aide | Affiche un court texte d’aide sur la zone où tu te trouves. |
| Nombre à droite | Le numéro de version du programme. |

### Les cinq zones

Sous la barre du haut, tu choisis la zone en cliquant sur l’onglet :

| Onglet | À quoi il sert |
|---|---|
| **Établi** | Essayer un seul bloc. |
| **Fonction logique** | Créer le circuit à partir d’une équation ou d’une table de vérité et parcourir la table ligne par ligne. |
| **Atelier de circuits** | Dessiner et simuler tes propres circuits. |
| **Exercices** | Résoudre 37 exercices répartis en 5 niveaux et les contrôler. |
| **Export** | Créer des fichiers : compte rendu, fiche de travail, corrigé, chronogramme. |

### Interrupteurs, boutons-poussoirs et horloges

Les entrées d’un circuit existent sous ces formes :

| Type | Comportement |
|---|---|
| **Interrupteur** | Reste dans la position où tu le mets. Un clic fait passer de 0 à 1 et inversement. |
| **Bouton-poussoir à fermeture (NO)** | Niveau de repos 0. Un clic donne une impulsion : le niveau vaut 1 pendant exactement un pas. NO signifie *normalement ouvert*. |
| **Bouton-poussoir à ouverture (NF)** | Niveau de repos 1. Un clic donne une impulsion : le niveau vaut 0 pendant exactement un pas. NF signifie *normalement fermé*. |
| **Horloge** | Passe d’elle-même entre 0 et 1. Tu n’as rien à commander. |
| **Constante** | A toujours le même niveau (0 ou 1). |

---

## 2. Lire le chronogramme

Le chronogramme montre, pour chaque signal, quel niveau il a à quel moment. Tu le trouves dans l’établi, dans l’atelier (simulation), dans les exercices et dans les fichiers PDF.

![L’établi avec le bloc, la table et le chronogramme](../img/etabli.png)

### Le pas k

- Le temps s’écoule en **pas**. Chaque pas a un numéro **k** : k = 0, 1, 2, 3, …
- Une case du chronogramme est un pas. Les numéros des pas sont écrits en bas.
- À l’intérieur d’un pas, un niveau ne change pas. Un changement n’a lieu que d’un pas au suivant.
- Dans l’établi et dans l’atelier, la valeur actuelle est écrite à droite de chaque ligne. Dans la barre de commande au-dessus du chronogramme, `k = …` indique le numéro du dernier pas. Si tu as placé un curseur (voir plus bas), la valeur et `k` correspondent au pas marqué.

### Les lignes

Chaque rangée est une **ligne**. L’ordre est toujours le même :

1. les entrées (par exemple `I1 · A` ; dans l’établi et dans les exercices, seulement le nom),
2. les points de mesure (`M1`, `M2`, …) que tu as placés dans l’atelier,
3. la valeur d’un compteur (ligne `Z`, avec des nombres au lieu de niveaux),
4. les sorties.

Une ligne avec des niveaux trace un trait en haut (1 ou H) ou en bas (0 ou L). La ligne d’un compteur montre deux traits avec des nombres entre eux. À chaque nouvelle valeur du compteur, les traits se croisent. Tu peux afficher les nombres en décimal (`déc`), en binaire (`bin`) ou en hexadécimal (`hex`).

### Les flèches de front

Un **front** est le changement d’un signal : de 0 à 1, c’est le **front montant** ; de 1 à 0, le **front descendant**.

- Un compteur ne compte que lors d’un front sur son entrée d’horloge `C`. Tu règles sur le compteur quel front compte (`montant` ou `descendant`).
- Sur le signal qui alimente l’entrée d’horloge d’un compteur, le chronogramme trace une petite flèche à chaque front correspondant : pointe vers le haut pour un front montant, vers le bas pour un front descendant.
- Au pas k = 0, il n’y a jamais de front. Le compteur commence à sa valeur initiale, même si l’horloge vaut déjà 1. Le premier front ne peut avoir lieu qu’au pas k = 1 au plus tôt.

### Hachures : instable et interdit

Parfois, un pas est **hachuré**, en rouge à l’écran et en noir sur papier. La légende est : *Hachuré : état instable ou interdit.*

- **Instable :** Le circuit ne trouve pas d’état stable à ce pas. Exemple typique : une porte NON dont la sortie est reliée à sa propre entrée. Elle changerait sans cesse entre 0 et 1. La fenêtre indique alors : *instable : le circuit ne trouve pas d’état stable à ce pas.* Le niveau affiché à ce pas n’a aucune valeur.
- **Interdit :** Une bascule RS sans priorité reçoit S = 1 et R = 1 en même temps. La fenêtre indique alors : *état interdit : S et R valent 1 en même temps.* Les deux sorties de la bascule valent 0 à ce pas et sont hachurées.
- **Faux** (dans les exercices) : Après un clic sur « Contrôle », les pas où ta réponse n’est pas juste sont hachurés. Cela n’a rien à voir avec « instable ». Sur la fiche imprimée, la légende est : *Les pas hachurés sont faux.*

### Utiliser le curseur

Dans l’établi ou dans l’atelier (simulation), clique sur un pas du chronogramme. Le pas est marqué, et tous les affichages (lampes, table, logigramme) montrent les valeurs de ce pas. Avec `Sans curseur`, tu supprimes le curseur. Les boutons `◀` et `▶` déplacent la partie visible, `−` et `+` changent le nombre de pas visibles, `Tout afficher` montre tout le tracé.

---

## 3. L’établi

Dans l’établi, tu étudies **un seul** bloc.

### Choisir et régler le bloc

1. Clique sur l’onglet **Établi**.
2. À gauche, dans le cadre **Bloc**, tu choisis le type : `ET`, `OU`, `NON`, `Bascule RS`, `Compteur` ou `Décompteur`.
3. En dessous se trouvent les paramètres du bloc :

| Bloc | Paramètres |
|---|---|
| ET, OU | `Entrées` (2 à 4) ; `inversée` : une case à cocher par entrée. Une entrée inversée agit comme une porte NON placée devant l’entrée. |
| NON | aucun |
| Bascule RS | `Priorité` : `à priorité de remise à zéro` (si S = R = 1, R l’emporte et Q devient 0), `à priorité de mise à un` (si S = R = 1, S l’emporte et Q devient 1) ou `sans priorité` (S = R = 1 est interdit). |
| Compteur, décompteur | `Nombre de bits` (1 à 8), `Front` (`montant` ou `descendant`), `Valeur initiale`, `Modulo` (le compteur compte de 0 à modulo − 1, puis recommence à 0) et `Seuil` (facultatif : coche la case ; il y a alors une sortie supplémentaire `Z≥n`, qui vaut 1 tant que la valeur du compteur est au moins n). |

4. Sous les paramètres, tu choisis le type de chaque entrée du bloc : `Interrupteur`, `Bouton-poussoir à fermeture (NO)`, `Bouton-poussoir à ouverture (NF)` ou `Horloge`. Pour les portes et les bascules, les entrées sont d’abord des interrupteurs ; pour les compteurs, ce sont des boutons-poussoirs.

![L’établi](../img/etabli.png)

### Les affichages

- **Symbole** (au milieu) : le symbole du bloc selon la CEI (*Commission électrotechnique internationale*, organisme de normalisation). Pendant la simulation, tu y vois les niveaux actuels. En dessous se trouve l’équation, par exemple `Q = A ∧ B` (∧ signifie ET, ∨ signifie OU, une barre comme sur A̅ signifie NON).
- **Table** (à droite) : pour les portes, la table de vérité ; pour la bascule RS, la table d’états ; pour le compteur, la table de comptage. Une flèche `◀` marque la ligne qui s’applique en ce moment.
- **Lampes** (dans la rangée au-dessus du chronogramme, à droite des entrées) : une lampe par sortie, jaune quand la sortie vaut 1.
- **Chronogramme** (en bas) : il s’allonge à chaque pas.

### Commander les entrées

Sous **Entrées :**, tu trouves les éléments de commande :

1. **Interrupteur** (`A: 0`) : clique dessus. Il passe de 0 à 1 et inversement.
2. **Bouton-poussoir** (`S ⏷ (0)`) : clique dessus. Il donne une impulsion d’un pas.
3. Une **horloge** n’a pas de bouton. Elle tourne d’elle-même.

### Les trois modes

Au-dessus du chronogramme, tu choisis le **mode** :

**Pas** (réglage de départ)

- Si la case `Pas à chaque clic` est cochée, chaque clic sur une entrée exécute aussitôt un pas. Avec un bouton-poussoir, il y a deux pas : l’impulsion, puis tout de suite le niveau de repos.
- Sans cette case, tu règles d’abord les entrées, puis tu cliques sur `Pas suivant`. C’est pratique quand plusieurs entrées doivent changer **au même pas**.
- `Pas suivant` exécute toujours exactement un pas. Une horloge continue de tourner.

**Marche**

1. Choisis `Marche` et clique sur `Démarrer`.
2. Les pas avancent d’eux-mêmes. Tu règles la cadence dans le champ voisin (`0,2 s`, `0,5 s`, `1 s` ou `2 s` par pas).
3. Pendant la marche, tu commandes les entrées comme d’habitude. `Pause` arrête la marche.
4. Si tu ne fais rien pendant deux minutes, la marche s’arrête d’elle-même. Un message s’affiche.

**Plan**

1. Choisis `Plan`. Le chronogramme montre maintenant au moins 16 pas à l’avance.
2. Dans le chronogramme, clique dans la ligne d’une entrée sur le pas que tu veux modifier. Le niveau change, et les sorties sont recalculées pour tout le tracé.
3. Avec `+ pas` et `− pas`, tu allonges ou tu raccourcis le tracé de 8 pas (au minimum 8, au maximum 512).
4. Les lignes des horloges et des constantes ne se modifient pas.

Avec `Recommencer`, tu effaces le tracé et remets toutes les mémoires à l’état initial.

---

## 4. La fonction logique

Ici, tu fais le chemin inverse : tu donnes une **équation** ou une **table de vérité**, et le programme en construit le circuit. Ensuite, il parcourt la table de vérité ligne par ligne. Tu vois ainsi pour quelle combinaison d’entrées une sortie change.

### Saisir une équation

Choisis `Équation` en haut et écris par exemple

```
Q = A ∧ B̅ ∨ C
```

Les signes se trouvent sur les boutons sous le champ de saisie. Tu peux aussi les taper au clavier :

| Opération | Signe | aussi permis |
|---|---|---|
| NON | A̅ (bouton barre) | `!A`, `¬A`, `~A`, `A'` – devient aussitôt A̅ |
| ET | `A ∧ B` | `A & B`, `A * B`, `A ET B` |
| OU | `A ∨ B` | `A \| B`, `A + B`, `A OU B` |
| OU exclusif (XOR) | `A ⊕ B` | `A ^ B`, `A XOR B` |

NON est prioritaire, puis ET, puis XOR, et OU en dernier. A ∧ B̅ ∨ C veut donc dire (A ∧ B̅) ∨ C. Tu peux toujours mettre des parenthèses. Pour plusieurs sorties, tu écris une équation par ligne (ou tu les sépares par `;`). Au plus 6 entrées.

Tu écris NON comme en classe, avec une **barre** au-dessus de la lettre (B̅) ou d’une partie entière (A̅ ̅∨̅ ̅B̅). Déjà dans le champ de saisie : tape la lettre et appuie sur le bouton avec la barre. Pour une partie entière, marque-la d’abord. Si tu tapes `!B` ou `!(A ∨ B)`, la barre apparaît aussitôt. Tu vois la barre partout – dans les tables, le logigramme, le chronogramme et les fiches.

Clique sur `Créer le circuit`. Une faute de frappe est signalée en rouge, avec l’endroit où elle se trouve.

### Donner une table de vérité

Choisis `Table de vérité` en haut. Règle le nombre d’entrées (1 à 5) et de sorties (1 à 3). Le champ `Nom` contient les noms, par exemple `A B C | Q` : à gauche du trait les entrées, à droite les sorties.

Clique dans les colonnes des sorties pour noter une valeur : `0`, `1` ou `×`. La croix veut dire *indifférent* : cette ligne n’arrive jamais, le programme peut choisir la valeur qui rend l’équation la plus courte.

Pour `Circuit à partir de`, tu choisis :

- **l’équation simplifiée :** l’équation la plus courte, faite de termes ET reliés par OU ;
- **la forme normale (FND) :** la forme normale disjonctive – pour chaque ligne où la sortie vaut 1, un terme ET avec toutes les entrées. Elle est longue, mais on la lit directement dans la table.

### Ce que tu vois

| Partie | Contenu |
|---|---|
| Équations | Pour chaque sortie : l’équation saisie, la forme normale (FND) et l’équation simplifiée. |
| Table de vérité | Toutes les lignes, les sorties en couleur. |
| Logigramme | Le circuit créé avec ET, OU et NON. Les liaisons au niveau 1 sont épaisses et en couleur. |
| Chronogramme | S’allonge d’un pas k à chaque ligne. |

### Parcourir la table

Avec `▶ Lecture`, le programme passe seul par toutes les lignes. Avec `◀` et `▶`, tu recules ou avances d’une ligne ; `⏮` et `⏭` vont au début ou à la fin.

- La ligne actuelle est mise en évidence, les lignes déjà vues sont légèrement colorées.
- Au-dessus du chronogramme, une phrase dit quelles entrées ont changé et quelle sortie bascule.
- `⚡` à côté de la ligne veut dire : ici, une sortie a changé.
- `Vitesse` règle la vitesse.
- `Ordre` : le **comptage binaire** parcourt les lignes de haut en bas. Avec le **code Gray**, une seule entrée change d’une ligne à l’autre. Tu vois ainsi exactement quelle entrée fait basculer la sortie.

`Ouvrir dans l’atelier` reprend le circuit dans l’atelier de circuits. Dans l’autre sens, `Comme fonction logique` dans l’atelier et `Parcourir la table` dans l’établi t’amènent ici avec le circuit actuel (seulement pour les circuits sans mémoire ni compteur).

---

## 5. L’atelier de circuits

Dans l’atelier, tu dessines tes propres circuits sous forme de logigramme (schéma fait de blocs et de liaisons).

![L’atelier de circuits](../img/atelier.png)

### Placer des blocs

1. Clique sur l’onglet **Atelier de circuits**.
2. Choisis un bloc dans la barre du haut : `&` (ET), `≥1` (OU), `1 ○` (NON), `RS` (bascule RS), `CTR +` (compteur) ou `CTR −` (décompteur). CTR est l’abréviation de *counter* (compteur).
3. Clique sur un emplacement libre du logigramme. Le bloc est placé. L’outil reste choisi : tu peux placer tout de suite le bloc suivant.
4. Avec `Entrée I` et `Sortie Q`, tu places des entrées et des sorties. Il y a au maximum 8 entrées, 8 sorties et 60 blocs.
5. Avec `Sélection`, tu arrêtes de placer.

S’il n’y a pas de place, le message *Il n’y a pas de place ici. Choisis un emplacement libre.* s’affiche.

### Tracer des liaisons

1. Clique sur une **sortie** (point de raccordement à droite d’un bloc ou d’un symbole d’entrée `I`).
2. Clique ensuite sur une **entrée** (point de raccordement à gauche d’un bloc ou d’un symbole de sortie `Q`).
3. La liaison est tracée automatiquement.

Tu peux aussi cliquer d’abord sur l’entrée, puis sur la sortie. Une entrée n’accepte qu’une seule liaison. Une nouvelle liaison remplace l’ancienne.

### Régler, déplacer, supprimer

- **Régler :** Clique sur un bloc, une entrée, une sortie ou un point de mesure. Dans le cadre **Propriétés**, à droite, tu le règles. Pour les entrées et les sorties, tu peux changer le nom (16 caractères au maximum) ; pour les entrées, aussi le type (interrupteur, bouton-poussoir, horloge, constante). Pour l’horloge, tu règles la `Période` (nombre de pas d’une période, de 2 à 64) et `dont à 1` (pendant combien de pas de la période le niveau vaut 1).
- **Déplacer :** Clique sur le bloc, puis sur `Déplacer`, puis sur le nouvel emplacement.
- **Supprimer :** Clique sur un bloc ou une liaison, puis sur `Supprimer`. Les liaisons du bloc disparaissent avec lui.
- **Annuler / Rétablir :** annule la dernière modification ou la rétablit.
- **Nouveau :** recommence avec un logigramme vide.

### Points de mesure

Un point de mesure montre dans le chronogramme un signal pris au milieu du circuit. Choisis `Point de mesure M` et clique sur la sortie d’un bloc ou sur une liaison. Le point de mesure reçoit le numéro `M1`, `M2`, … et apparaît comme ligne à part.

### Vérifier

Avec `Vérifier`, tu obtiens des remarques en langage courant, par exemple :

- *L’entrée … n’est pas reliée (elle vaut 0).*
- *La sortie … n’est pas reliée.*
- *La sortie du bloc … n’est pas utilisée.*
- *Une liaison n’a pas pu être tracée proprement. Écarte un peu les blocs.*
- *instable : le circuit ne trouve pas d’état stable à ce pas.*

Si tu lis *Rien à signaler*, tout est relié.

### Table de vérité

Avec `Table de vérité`, le programme crée la table de ton circuit. C’est possible seulement pour les circuits sans bascule, sans compteur et sans rebouclage, avec 6 entrées au maximum. Sinon, un message s’affiche.

### Simuler

1. Clique sur `▶ Simuler`. Sous le logigramme apparaît le chronogramme, avec les mêmes éléments de commande que dans l’établi (section 3).
2. Commande les entrées **directement dans le logigramme** (clic sur l’entrée) ou sous le chronogramme.
3. Dans le logigramme, tu vois à chaque pas les niveaux sur les liaisons.
4. Avec `✎ Modifier`, tu reviens au dessin.

### Enregistrer et ouvrir

- `Enregistrer …` écrit ton circuit dans un fichier (extension `.json` ; JSON signifie *JavaScript Object Notation*, un format texte simple).
- `Ouvrir …` ouvre un tel fichier.
- `Exemples …` charge l’un des cinq circuits d’exemple.
- Le circuit est en outre sauvegardé automatiquement en continu et rouvert au prochain démarrage.

---

## 6. Les exercices

Les exercices sont classés en cinq niveaux : portes de base, combinaisons, mémoires, compteurs, applications. Il y a 37 exercices au total.

![La zone Exercices](../img/exercices.png)

### Choisir un exercice

1. Clique sur l’onglet **Exercices**.
2. Choisis le niveau à gauche.
3. Clique sur un exercice dans la liste. Chaque ligne montre le numéro, une lettre pour le genre et le titre, par exemple `3.2 (Z) Bascule RS : comparer les priorités`.
4. À droite, tu lis l’énoncé. En dessous se trouve le **lien avec la pratique**.

### Les genres

| Lettre | Ce que tu fais |
|---|---|
| **Z** | Tracer le chronogramme (pour les compteurs, noter aussi les valeurs du compteur). Certains exercices Z comportent en plus une table de vérité. |
| **W** | Compléter la table de vérité. |
| **B** | Construire le circuit dans l’atelier. |
| **F** | Trouver et corriger le défaut d’un circuit. |
| **G** | Trouver l’équation : le chronogramme est entièrement donné. Tu relèves quand la sortie vaut 1 et tu écris la fonction sous forme d’équation. |
| **D** | Démonstration ou exercice libre : essayer, sans contrôle. |

### Tracer les chronogrammes (genre Z)

1. Dans le chronogramme, les lignes à tracer sont vides. Des repères en pointillé marquent le niveau 1.
2. Clique dans la moitié **supérieure** d’une case pour 1, dans la moitié **inférieure** pour 0.
3. Un second clic sur le même niveau efface la case.
4. Les autres lignes (par exemple les entrées) sont données.

### Noter les valeurs du compteur

1. Clique sur une case de la ligne du compteur. Au-dessus apparaît `Valeur du compteur pour k = … :` avec un champ numérique.
2. Saisis le nombre et clique sur `Valider` (dans le navigateur, la touche Entrée suffit). Le programme passe au pas suivant.

### Compléter la table de vérité (genre W)

Dans chaque case des colonnes de sortie, choisis `0` ou `1`, ou bien `L` ou `H`. Une case vide compte comme fausse.

### Trouver l’équation (genre G)

C’est l’inverse du genre Z : tous les chronogrammes sont donnés, le circuit est caché. Tu découvres quelle fonction logique se cache derrière.

1. Lis le chronogramme pas à pas. Note pour chaque pas les entrées et la sortie – c’est une ligne de la table de vérité. Certains exercices ont une table à compléter pour cela.
2. Prends les lignes où la sortie vaut 1 et établis l’équation. Simplifie-la si tu peux.
3. Écris l’équation dans le champ `Ton équation`, par exemple Q = E ∧ S̅ (tape S, puis le bouton barre).
4. Clique sur `Contrôle`. Sous la sortie apparaît la trace **Q\*** : c’est le chronogramme de ton équation. Les pas hachurés ne correspondent pas au chronogramme. Chaque pas juste rapporte un point.

Toute équation qui convient à tous les pas est juste – elle n’a pas besoin de ressembler exactement à la solution.

### Contrôler

- **Indice :** affiche l’indice suivant. Les indices viennent l’un après l’autre. Le bouton indique combien tu en as déjà lus, par exemple `Indice (1/3)`.
- **Contrôle :** marque les pas ou les cases de la table qui sont faux et affiche les points (par exemple `Correct : 20 points sur 20` ou `14 points sur 20`). Chaque pas juste et chaque case juste de la table rapporte un point. Dans la liste, ton résultat figure derrière l’exercice, avec une coche si tu as tous les points.
- **Afficher le corrigé :** inscrit la bonne solution. Ensuite, plus rien n’est évalué.
- **Recommencer :** efface tes réponses.

Le programme calcule toujours lui-même la solution par simulation. **Aucune** donnée à ton sujet n’est enregistrée. Tes points ne valent que tant que le programme est ouvert.

### Construire un circuit (genre B) et trouver un défaut (genre F)

1. Clique sur `Ouvrir dans l’atelier`. Tu arrives dans l’atelier, avec une bande colorée en haut : `Exercice … – titre`.
2. Pour **B**, seuls les entrées et les sorties sont donnés (tu ne peux ni les modifier ni les supprimer). La barre ne propose que les blocs permis par l’exercice. Dessine le circuit comme à la section 5.
3. Pour **F**, un circuit complet est chargé, avec **exactement une porte fausse**. Trouve la porte et remplace-la : supprime la porte, place la bonne, retrace les liaisons. Essaie le circuit en simulation.
4. Clique sur `Contrôle` dans la bande. Le programme compare ton circuit au circuit de référence :
   - Pour les circuits sans mémoire, **toutes** les combinaisons des entrées sont testées. Un message dit par exemple : *Pour A = 1, B = 0, il faut Q = 1 ; ton circuit donne 0.*
   - Pour les circuits avec mémoire ou compteur, le test se fait avec un tracé caché. Un message dit par exemple : *Au pas k = 5, il faut Q = 1 ; ton circuit donne 0.*
   - Au plus quatre écarts sont indiqués.
5. Avec `Retour à l’exercice`, tu retournes dans la zone Exercices. Ton score reste dans la liste.
6. Avec `Nouveau`, dans l’atelier, tu recommences l’exercice depuis le début.

Dans l’atelier, passe à `▶ Simuler` et essaie ton circuit toi-même **avant** de cliquer sur `Contrôle`.

### Démonstration (genre D)

Pour `Explorer : ET, OU, NON`, tu ouvres le circuit dans l’atelier et tu l’essaies. Pour l’exercice libre `5.4`, tu reçois un circuit de départ (un moteur avec auto-maintien) que tu complètes ou que tu remplaces par quelque chose de nouveau. Il n’y a pas de corrigé. À la fin, tu exportes un compte rendu (section 7).

---

## 7. L’export

Dans la zone **Export**, tu crées des fichiers.

![La zone Export](../img/export_fr.png)

1. Clique sur l’onglet **Export**.
2. Dans **Source**, choisis d’où vient le circuit : `Circuit de l’atelier`, `Bloc de l’établi` ou `Exercice choisi`.
3. Saisis : `Titre` (tu peux le laisser vide), `École`, `Classe`, `Nom`, `Date`. Ces indications figurent uniquement sur l’impression. **Ton nom n’est pas enregistré.** Il disparaît quand tu fermes le programme.
4. Clique sur le bouton du fichier dont tu as besoin :

| Bouton | Contenu |
|---|---|
| `Compte rendu (PDF)` | Logigramme, liste des blocs, pour les circuits sans mémoire l’équation logique et la table de vérité, chronogramme et lignes libres pour les observations. |
| `Fiche de travail (PDF)` | Feuille d’exercice : les tracés des sorties et les valeurs du compteur sont vides. |
| `Corrigé (PDF)` | La même feuille, complétée, avec explication. |
| `Chronogramme (SVG)` | Seulement le chronogramme, en graphique vectoriel (PDF signifie *Portable Document Format*, SVG *Scalable Vector Graphics*). |
| `Chronogramme (PNG)` | Le chronogramme sous forme d’image (PNG signifie *Portable Network Graphics*). |
| `Données brutes (CSV)` | Tous les niveaux et toutes les valeurs du compteur, pas par pas, sous forme de tableau. CSV (*comma-separated values*) est un format texte pour les tableaux ; ici, les valeurs sont séparées par des points-virgules. Tu peux ouvrir le fichier dans un tableur. |
| `Chronogramme (TikZ)` | Le chronogramme sous forme de code LaTeX pour l’extension `tikz-timing` (TikZ est une extension de dessin pour LaTeX). |
| `Circuit (JSON)` | Ton circuit dans un fichier, comme avec « Enregistrer » dans l’atelier. |

5. Sous **Fichiers créés**, tu vois le nom du fichier. Les noms contiennent le genre, le titre et la date, par exemple `protocol_demi-additionneur_2026-12-12.pdf`.

Le navigateur télécharge les fichiers CSV, TikZ, JSON, SVG et PNG (le plus souvent dans le dossier « Téléchargements »). Les fichiers PDF sont créés par la boîte de dialogue d’impression (section 8).

---

## 8. Imprimer et créer un PDF

### Une seule page

Chaque fiche de travail, chaque corrigé et chaque compte rendu tient sur **une page A4** en format portrait. Si le contenu est trop long, toute la feuille est réduite de façon régulière : texte, logigramme et chronogramme ensemble. Rien n’est coupé. Pour de très longs tracés, la feuille peut donc devenir petite, mais jamais plus petite que la moitié de sa taille. Si un très grand circuit personnel ne tient toujours pas, il continue sur une deuxième page. Raccourcis alors le tracé.

### Créer un PDF

1. Dans la zone **Export**, saisis d’abord l’école, la classe, le nom et la date.
2. Clique sur le bouton voulu, par exemple `Compte rendu (PDF)` ou, dans les exercices, `Fiche de travail (PDF)`.
3. La boîte de dialogue d’impression du navigateur s’ouvre.
4. Choisis comme imprimante **Enregistrer au format PDF** (le nom varie selon le navigateur) ou ton imprimante.
5. Règle le format du papier sur **A4**. Laisse l’échelle à 100 % ou sur « Par défaut ».
6. Enregistre ou imprime.

### Mon résultat

Pour les exercices de genre Z et W, `Mon résultat (PDF)` montre tes réponses avec les points. Les pas faux sont hachurés. Avant d’imprimer, saisis ton nom dans la zone Export. Ainsi, tu rends ton résultat sans que le programme enregistre quoi que ce soit à ton sujet.

---

## 9. Quand quelque chose ne marche pas

| Problème | Solution |
|---|---|
| Un bloc ne se place pas. | L’emplacement est occupé ou trop près du bord. Choisis un emplacement libre. |
| `Vérifier` signale *Une liaison n’a pas pu être tracée proprement*. | Écarte un peu les blocs. |
| Le chronogramme est hachuré et le message dit *instable*. | Le circuit a un rebouclage qui ne se stabilise jamais. Cherche la boucle et place une mémoire ou un autre bloc. |
| La table de vérité manque. | Elle n’existe que pour les circuits sans mémoire, sans compteur et sans rebouclage, avec 6 entrées au maximum. |
| Dans un exercice de genre B, les entrées ne se modifient pas. | C’est voulu : *Dans cet exercice, les entrées et les sorties sont imposées.* |
| La marche s’est arrêtée. | Elle s’arrête après 2 minutes sans commande. Clique sur `Démarrer`. |
| Tout est trop petit ou trop grand. | Active ou désactive `Présentation`. |

---

## 10. Petit lexique

| Terme | Signification |
|---|---|
| Niveau | La valeur d’un signal : 0 (ou L pour *Low*) ou 1 (ou H pour *High*). |
| Pas k | Un moment de la simulation, numéroté à partir de 0. |
| Forme normale (FND) | Forme normale disjonctive : un terme ET par ligne de la table où la sortie vaut 1, tous reliés par OU. |
| Code Gray | Ordre des lignes dans lequel une seule entrée change d’une ligne à l’autre. |
| Front | Changement d’un signal de 0 à 1 (montant) ou de 1 à 0 (descendant). |
| Horloge | Entrée qui passe d’elle-même, régulièrement, entre 0 et 1. |
| Bouton-poussoir | Entrée qui ne change de niveau que tant que tu appuies dessus (une impulsion d’un pas). |
| Table de vérité | Tableau de toutes les combinaisons des entrées avec la sortie correspondante. |
| Bascule RS | Mémoire à deux entrées : S (mise à un) met la sortie Q à 1, R (remise à zéro) la met à 0. Sans signal, Q garde son état. |
| Priorité (dominance) | Règle qui décide lequel l’emporte quand S et R valent 1 en même temps. |
| Compteur | Bloc qui compte 1 de plus à chaque front sur l’entrée d’horloge (compteur) ou 1 de moins (décompteur). |
| Point de mesure | Endroit d’un circuit dont le signal apparaît en plus dans le chronogramme. |
| Compte rendu | Feuille avec logigramme, liste des blocs, table et chronogramme. |
