# Nameplate Forge

Design a 3D-printable nameplate for a miniature's base, see it on the real base as you work, and download it ready to print. It runs entirely in the browser: nothing to install, and nothing you make leaves your computer.

## What you can do

The tabs go in the order you would build a plate:

| Tab | What it changes |
| --- | --- |
| **Presets** | 95 finished looks: Space Marine chapters, the Imperium, Chaos, xenos, Age of Sigmar, fantasy, sci-fi and Star Wars. Or a blank plate, or a random one. |
| **Name** | Up to six lines, each with its own size, spacing, carving (raised, engraved, cut through) and place. A panel behind the name. |
| **Fonts** | 38 bundled fonts shown with your own wording, or any font file of yours. |
| **Base** | Round, oval, square, rectangle, polygons with 3 to 12 sides, or no base at all. Common sizes or any size, edge height and slope. |
| **Plate** | Width, height, thickness, where it sits, a lip over the top edge, thinning into the base. |
| **Texture** | 37 surfaces with size, height and angle, and battle damage. |
| **Top rim, Bottom rim** | The outline, the trim's shape, its decoration, its inner edge, a block in the middle. |
| **Corners** | 16 end shapes with their own trim and corner pieces, for both ends or only one. |
| **Decorations** | Symbols, 398 sculpted pieces, letters and your own pictures, in layers. **Import your own STL** (or OBJ, 3MF, GLB): choose which side faces out and what it is painted as. |
| **Materials** | A paint preview: colours, finishes, wash and edge highlights. |
| **Save and print** | A print check, STL or 3MF, saved plates, share links and design files. |

On the stage, click any part to open its tab. Lines of lettering can be dragged while the Name tab is open and symbols while Decorations is; anywhere else a drag turns the view. When a plate wraps out of sight, the whole of it is shown unrolled below the base. Reset, top left, starts again from the opening plate, and Undo takes that back.

**Base sizes are typical values, not measurements.** For a snug fit, measure your base and type the numbers in under Base.

## How it works

Everything on the plate is one height map. The name, trims, textures and symbols each add to or carve from it in order, so any mix of them still comes out as a single solid. That height map is cut to the plate's outline and wrapped round the base's sloped edge.

- `src/design.ts`: what a plate is, as plain data
- `src/geometry/`: `layout` decides where things go, `heights` makes the height map, `build` turns it into a solid with [manifold-3d](https://github.com/elalish/manifold), in a web worker
- `src/viewer.ts`: the 3D stage
- `src/ui/`: the tabs
- `src/art/`: symbols, sculpts and pictures
- `tools/gear/`: the sculpts themselves, written in Python as shapes and baked to height maps

## Development

```sh
npm ci
npm run dev                   # http://localhost:5173/
npm test                      # geometry, fonts, presets
npm run lint
npm run build && npm run e2e  # drives the built app in your own Chrome
node tools/looks/render.mjs   # retakes the preset pictures; needs npm run dev running
```

To add a sculpt, write it beside the others in `tools/gear` (Python with numpy and opencv-python), look at it, then bake it into the app:

```sh
cd tools/gear
python sheet.py out.png my-sculpt   # a quick picture; a shelf's name draws the whole shelf
python bake.py my-sculpt            # without a name it remakes all 398, in about eight minutes
```

On Windows, open the folder with a capital drive letter (`E:\`, not `e:\`) when running the tests. Vitest cannot find its runner otherwise.

Pushing to `main` deploys to GitHub Pages through `.github/workflows/deploy.yml`, once Pages is set to use GitHub Actions.

## Credits and licences

The code is MIT. The artwork and fonts have their own terms:

| What | From | Licence |
| --- | --- | --- |
| Warhammer 40,000 faction symbols | adapted from [wh40k-icon](https://github.com/Certseeds/wh40k-icon) | CC BY-NC-SA 4.0: **not for commercial use, including selling prints** |
| Star Wars emblems | [Font Awesome Free](https://fontawesome.com) brands | CC BY 4.0 |
| General symbols, and the stand-ins for Age of Sigmar and Old World armies | [game-icons.net](https://game-icons.net) | CC BY 3.0 |
| Sculpted pieces | made for this app; the first 70 for Pauldron Forge | shared by their author |
| Extra chapter symbols | Pauldron Forge | shared by its author |
| Fonts | licence beside each file in `public/fonts` | SIL Open Font License, except Aurebesh (MIT) |

Nameplate Forge is an unofficial fan project. It is not made, endorsed or supported by Games Workshop, Lucasfilm or Disney. Warhammer, Star Wars and all faction names and emblems are trademarks of their owners.

## Fire's Toolbox

This tool is part of [Fire's Toolbox](https://fireb1scuit.github.io/FireB1scuit-s-minihobby-toolbox/). The hub button, the banner, the logo and the shared colours come from `src/toolbox`, which is a copy: change them in the [hub repository](https://github.com/FireB1scuit/FireB1scuit-s-minihobby-toolbox) and run `npm run sync` there.
