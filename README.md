# AfficheLab Pro v2.0

Éditeur d'affiches professionnel — calques, texte, formes, images, OCR, export PNG/PDF/CMJN.

## 🚀 Démarrage rapide

Ouvrez simplement `index.html` dans un navigateur moderne (Chrome, Firefox, Edge).

Aucune installation requise. Aucune dépendance à installer.

## 📁 Structure

AfficheLabPro/ ├── index.html # Point d'entrée ├── css/ │ └── style.css # Thème sombre, responsive ├── js/ │ ├── config.js # Constantes et utilitaires │ ├── State.js # Gestion d'état du document │ ├── History.js # Undo/Redo │ ├── Layer.js # Fabrique de calques │ ├── Renderer.js # Rendu DOM + rasterisation │ ├── Export.js # PNG, PDF, SVG, CMJN, projet JSON │ ├── OCR.js # Import référence + Tesseract OCR │ ├── UI.js # Contrôleur d'interface │ └── app.js # Orchestrateur principal

## ✨ Fonctionnalités

- **Calques** : texte, rectangle, ellipse, triangle, étoile, ligne, image, pinceau
- **Propriétés** : position, taille, rotation, opacité, mélange, filtres (flou, luminosité, contraste, saturation, teinte, N&B, sépia, inversion), ombre portée
- **Texte** : police, taille, gras/italique, alignement, interlettre, interligne, contour, majuscules
- **Formes** : remplissage, dégradé linéaire, bordure, arrondi, détourage
- **Images** : ajustement (cover/contain/fill), rognage par les bords
- **Pinceau** : peinture libre avec taille, couleur, opacité, douceur, gomme
- **Repères** : verticaux/horizontaux avec alignement magnétique
- **Export** : PNG (configurable DPI), PDF (avec traits de coupe), SVG, séparations CMJN (4 fichiers)
- **OCR** : importer une affiche de référence, détecter les zones de texte, extraire une palette, reconstruire les calques texte
- **Raccourcis** : `Ctrl+Z` / `Ctrl+Y`, `Ctrl+D` dupliquer, flèches déplacer, `V` sélection, `B` pinceau
- **Auto-save** : `localStorage` toutes les 30 secondes

## 📤 Export

| Format | Description |
|--------|-------------|
| PNG | Résolution 96/150/300 DPI |
| PDF | Avec traits de coupe et fonds perdus |
| SVG | Encapsulé avec image intégrée |
| CMJN | 4 séparations Cyan, Magenta, Jaune, Noir |

## 🔧 Développement

Fichiers statiques purs (HTML/CSS/JS vanilla). Bibliothèques chargées via CDN :
- jsPDF (export PDF)
- Tesseract.js (OCR)

## 📄 Licence

MIT
