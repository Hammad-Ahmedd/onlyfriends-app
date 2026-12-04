# Missing Brand Assets

The following brand assets were not found in the repository:

- **Vector SVG logo (`.svg`)**: All existing logo and icon assets in the project are raster PNG files (`assets/*.png` and `OnlyFriends_LogoPreview_20261104.png`). There is no `.svg` logo source file or standalone code-drawn SVG/View logo component in `src/`. (Note: `src/screens/AuthScreen.js` contains a decorative `Radar` View graphic rendered above the "OnlyFriends" heading, rather than a reusable app logo.)
- **Dark-mode / inverted logo variant**: Only light-background PNG icons (`#FFFFFF` background with `#111114` black wordmark) exist in `assets/`.
