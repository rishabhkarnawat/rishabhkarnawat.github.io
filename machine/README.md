# Machines

The 3D parts on the site. `src/` is bundled into `/machine.js`:

    cd machine && npm install && npm run build

Then raise the `machine.js?v=` number in the pages.

- `kit.js`: colours, materials, solids, blades, gears
- `assemblies.js`: gear set, bearing, turbine stages
- `turbine.js`, `engine.js`, `watch.js`: the gas turbine, the four-cylinder engine, the watch movement
- `parts.js`: compressor discs, bearing, gearbox, gears, quote wheel
- `stage.js`: lights for the white and the dark page, the ring, turning, opening
- `index.js`: which machine stands for which page (`RING`)
- `cycle.py`: works out the temperature at each stage with Cantera and gives `src/cycle.json`

`data-part="..."` on a link names the part it lights up. The writings page has four
discs for four essays: for a fifth, change `spool(n = 4)` in `parts.js`.

Built with three.js (MIT). How to model the parts was learned from
AirsupHQ/machine-skill (MIT).
