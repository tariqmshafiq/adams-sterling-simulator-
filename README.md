# ADAMS Sterling Simulator

An unofficial open-world fan game set at the ADAMS Center, 46903 Sugarland Rd, Sterling, Virginia. You play a teen on a Friday in December. There are no missions: wander three floors of the masjid, the parking lots, the pavilion, the playground and the woods down to the creek.

**Play:** https://tariqmshafiq.github.io/adams-sterling-simulator-/ (once GitHub Pages is on), or open `index.html` from a local web server.

Controls: WASD to move, drag to look, Shift to run, E for actions, F for the bike, M for the map. On a phone, the left thumb moves and the right thumb looks.

## How it's made

- **Engine:** three.js r128, one self-contained `index.html` plus 3D models in `assets/`.
- **Grounds:** Loudoun County and Loudoun Water public GIS, which the county digitizes from aerial imagery. That includes the paved lots and islands, the building and pavilion footprints, fences, sidewalks, the forest edge, creeks, neighboring houses and 4-foot contours for the terrain. Parking stalls, light poles and the playground spot are inferred, since the county data doesn't include them.
- **Inside:** the main and lower levels follow the public ADAMS facility map. The upper level is reconstructed from published descriptions.
- **Map:** a north-up overhead render of the game world, so it reads like a satellite view.

## Layout

| Path | What it is |
| --- | --- |
| `index.html` | The built game |
| `assets/` | People (Quaternius, CC0) and cars (Kenney, CC0) as glTF JSON |
| `src/` | Game source: `head.html`, `body.js` and the world modules `w1`–`w10` |
| `src/assemble.py` | Builds `index.html` from `src/` and the geodata |
| `tools/geo/` | Python scripts that turn the GIS layers into `geo.json` |

To rebuild after editing: `python3 src/assemble.py` from the repo root. To regenerate the geodata (needs `shapely`, `scipy`, `numpy`): run `python3 houses.py` then `python3 gen4.py` inside `tools/geo/`.

## Disclaimer

Unofficial fan project. It is not made by, affiliated with or endorsed by the ADAMS Center. All characters are fictional. Prayer and event times are representative, not official.
