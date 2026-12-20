// Solstice Skyline — Archipelago Air Rescue (make.fun best-flight-game-20261220-1200).
// Authored entrypoint: hands in game/ + screenshots/ and writes dossier.json with the
// vendored make.fun library. The game itself: chase + cockpit camera over a bright
// archipelago, 6 selectable seaplanes, 4 modes (Golden Ring Run, Cargo Drop, Rescue
// Beacons, Storm Slalom), 12 named ring routes, runway 09 landings, fuel and hull
// decisions, ALT / SPD / HDG instruments lit on the HUD, procedural engine audio.
// Run locally:  mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
import { cpSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DOSSIER_MAX_BYTES, DOSSIER_MAX_IMAGES, GAME_PATH_MAX_BYTES, INDEX_HTML_MAX_BYTES, type DossierCaps } from './vendor/makefun-game.ts';

export const ENTRY = {
  title: 'Solstice Skyline — Archipelago Air Rescue',
  competition: 'best-flight-game-20261220-1200',
  planes: ['Kestrel K-6', 'Albatross A-9', 'Dart D-3', 'Pelican P-12', 'Condor C-7', 'Tern T-2'],
  modes: ['Golden Ring Run', 'Cargo Drop', 'Rescue Beacons', 'Storm Slalom'],
  routes: 12,
  cameras: ['chase', 'cockpit'],
  hud: ['ALT ft', 'SPD kt', 'HDG deg', 'VS fpm', 'THROTTLE', 'FUEL', 'HULL', 'CARGO'],
  screenshots: ['1-cover.jpg', '2-cargo.jpg', '3-storm.jpg', '4-landing.jpg'],
} as const;

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: Math.min(4, DOSSIER_MAX_IMAGES), max_bytes: Math.min(262144, DOSSIER_MAX_BYTES) },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: Math.min(1000, GAME_PATH_MAX_BYTES),
};
void INDEX_HTML_MAX_BYTES;
writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
console.log(ENTRY.title + ': game/, screenshots/ and dossier.json written to ' + out);
