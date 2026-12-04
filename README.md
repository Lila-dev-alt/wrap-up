# 📚 Wrap-up de lecture

Transforme ton export CSV Goodreads en bilan visuel de tes lectures — dans la
direction artistique de [@chocolat_et_livres](https://www.instagram.com/chocolat_et_livres/) :
fond marron chocolat, titres manuscrits, accents dorés et ambiance cosy.

100 % local : aucun serveur, aucune donnée envoyée. Le CSV ne quitte jamais ton navigateur.

## Utilisation

1. Exporte ta bibliothèque : **Goodreads → Mes livres → Importer/Exporter → Exporter ta bibliothèque**
2. Ouvre `index.html` dans ton navigateur
3. Glisse le fichier CSV (ou clique « Choisir un fichier »)
4. Choisis l'année, copie ton résumé, enjoy ✦

Un bouton « données de démo » permet de tester sans export.

## Fonctionnalités

- Chiffres clés : livres lus, pages, moyenne de pages/livre, notes (les tiennes et celles de Goodreads), auteurs distincts, re-lectures, non notés
- Répartition des lectures par mois (graphique)
- Top auteurs et coups de cœur 5★
- Détail des lectures, trié du plus récent
- Résumé copiable prêt à poster
- **Générateur de post Instagram** : visuel 1080×1350 (4:5) ou 1080×1080 (1:1) en canvas,
  titre personnalisable, chiffres clés, coups de cœur, watermark @chocolat_et_livres, PNG téléchargeable
- Filtre par période : année, mois ou semaine ISO (semaines 1-53, rattachement ISO 8601), étagère « read » uniquement

## Structure

```
wrapup.js          Moteur : parsing CSV, dates, statistiques du wrap-up (UMD : navigateur + Node)
poster.js          Générateur du post Instagram (canvas 1080×1350 / 1080×1080)
app.js             Interface : upload, sélection d'année, rendu des sections, export du post
index.html         Page unique
styles.css         Direction artistique chocolat & or
test/              Tests Node (node:test)
```

## Tests

```bash
node --test
```

## Notes techniques

- Le parseur CSV gère les champs cités, les virgules et retours à la ligne dans les champs,
  les guillemets doublés, CRLF et les colonnes manquantes.
- Colonnes Goodreads utilisées : `Title`, `Author`, `My Rating`, `Average Rating`,
  `Number of Pages`, `Date Read`, `Exclusive Shelf`, `Read Count`.
- Les semaines sont calculées en ISO 8601 : la semaine 1 est celle qui contient le premier jeudi de l'année,
  les semaines commencent le lundi.
- Les formats de date `yyyy/mm/dd` et `yyyy-mm-dd` sont acceptés.
