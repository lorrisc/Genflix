# Architecture obligatoire
```
body
    main
        section
        section
        ...
```

Nécéssaire pour les paddings de base sur les sections. Le background de base de main, les fonts et couleurs par défaut...


L'idée est que tous ce qui peut être vouer à changer comme les tailles, les couleurs, les épaisseurs de texte... doit être écrit dans les variables root. Cela permet de les réutiliser partout et d'avoir une harmonie entre les pages.

# Boutons 

Lorsque l'on veut construire un élément (bouton / lien ..) qui ressemble à un bouton et qui respecte le style défini. Il faut mettre la classe "btn" à l'élément. Si c'est un bouton principale (jaune) lui mettre également la classe "main-btn" et si c'est un bouton secondaire (plus discret) il faut lui rajouter la classe "secondary-btn".

Il pourra être necessaire de créer une version "btn-little" pour des boutons plus petits.