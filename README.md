# Go Reach Jan

App web installable pour apprendre le dari de Kaboul en français. Chaque mot appris devient un rang de tapis.

- `src/data/course.ts` : le cours (16 unités, 178 mots, 50 phrases, 16 scènes)
- `src/lib/` : mémoire espacée (FSRS), audio, micro, comparaison de prononciation sur l'appareil, sauvegarde, porte d'entrée
- `public/` : voix (`v/`), illustrations (`p/`, `s/`), polices, icônes

## Yaad, dans `yaad/`

La même maison, pour quelqu'un qui a grandi avec le dari et l'a en partie oublié. Un test de niveau d'une trentaine de questions, puis un programme sur mesure. Le tapis de famille a des trous : chaque mot retrouvé est repris au fil d'or.

- `yaad/src/data/lex.json` : 728 mots en 22 thèmes, 110 phrases, 40 proverbes et expressions, 16 questions de mémoire
- `yaad/src/lib/niveau.ts` : le test adaptatif (estimation bayésienne, compréhension et rappel séparés)
- `yaad/src/lib/prog.ts` et `seance.ts` : le programme, puis chaque séance
- `yaad/src/rug.ts` : le tapis, 24 panneaux, une tache de nœuds par mot

Les deux apps se publient ensemble : Yaad est servie à l'adresse `yaad/`.

```
npm install
npx vite            # développement
npm run build       # dist/, avec le mode hors ligne
```

Le site est le contenu de `dist/`, publié sur la branche `gh-pages`. L'entrée demande un code. Aucune donnée d'utilisation n'est envoyée : la progression et les enregistrements restent sur l'appareil.
