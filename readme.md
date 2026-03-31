# GENFLIX : projet universitaire

## Equipes : 

Développeur back-end :
- Noam
- Aymane

Développeur front-end :
- Pierre
- Lorris

## Notes brain storming (idées, dictionnaires, routes...)
https://docs.google.com/document/d/14jApoo9lTxfkQ0HfxdjTTn6AyJ2ipqHhDonHDb0Yf8I/edit?usp=sharing

## Commandes utilitaires GIT

Création d'une nouvelle branche (à utiliser obligatoirement pour le développement de nouvelles fonctionnalités) :

```
git checkout -b frontEnd/homePage
git checkout -b ou_mon_nom_de_branche
```

Développer un peu, moyennement, beaucoup...

Commiter des changements (attention ne pas mettre les envs, les caches, ... modifier si besoin le .gitignore)

```
git add .
git commit -m "Nom compréhensible de mon commit"
```

Pousser la branche sur Github

```
git push -u origin frontEnd/homePage
git push -u origin ou_mon_nom_de_branche
```

Faire sa pull request sur Github -> merge si pas de conflit / réparer si conflit

Se placer sur une branche

```
git checkout main
```

Récupérer les changements
```
git pull origin main
```

Ou récupérer et rejouer ses commits locaux par-dessus
```
git pull --rebase origin main
```
