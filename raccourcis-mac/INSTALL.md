# 🖥️ Raccourcis Mac pour tes 3 apps

Fichiers `.webloc` = raccourcis natifs macOS qui ouvrent l'app dans ton navigateur par défaut.

## Installation dans le Dock

1. Télécharge les 3 fichiers `.webloc` (depuis ce dossier sur GitHub)
2. Glisse-les sur la **moitié droite du Dock** (côté apps ouvertes/raccourcis)
   — ou sur le **Bureau** / dans une fenêtre Finder
3. Optionnel : icône personnalisée → clic droit sur le fichier → *Lire les informations*
   → glisse une image `.icns`/`.png` sur l'icône en haut à gauche

## URLs des apps (GitHub Pages)

| App | URL | Statut |
|---|---|---|
| Wrap-up | https://lila-dev-alt.github.io/wrap-up/ | ✅ workflow automatique dans ce repo |
| Quote-cards | https://lila-dev-alt.github.io/quote-cards/ | ⚠️ à activer (voir ci-dessous) |
| Media-cleaner | https://lila-dev-alt.github.io/media-cleaner/ | ⚠️ à activer (voir ci-dessous) |

## Activer Pages sur quote-cards et media-cleaner

Ces deux repos ne sont pas dans le périmètre automatisé de la session :

1. **quote-cards** (public) → *Settings → Pages → Source : Deploy from a branch → `main` / `/(root)` → Save*
   (ou ajoute le repo à la session et je pousse le workflow `pages.yml` comme pour wrap-up)
2. **media-cleaner** (privé) → GitHub Pages exige un repo public (ou un plan Pro).
   → *Settings → General → Danger Zone → Change visibility → Public*, puis Pages comme ci-dessus

Le premier déploiement prend ~1 minute ; les URLs deviennent actives ensuite.
