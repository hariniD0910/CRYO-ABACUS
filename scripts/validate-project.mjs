import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';

const read = (path) => {
  assert.ok(existsSync(path), `Required project file is missing: ${path}`);
  return readFileSync(path, 'utf8');
};

const html = read('index.html');
const css = read('style.css');
const game = read('game.js');
const readme = read('README.md');

assert.match(html, /<canvas[^>]+id="game-canvas"/, 'The game canvas must exist.');
assert.match(html, /<script[^>]+src="game\.js"/, 'The game script must be included.');
assert.match(html, /href="style\.css"/, 'The stylesheet must be included.');
assert.match(game, /FIXED_PHYSICS_STEP:\s*1\s*\/\s*120/, 'The fixed physics step must remain configured.');

const totalMatch = game.match(/TOTAL_LEVELS:\s*(\d+)/);
assert.ok(totalMatch, 'TOTAL_LEVELS must be defined.');
const totalLevels = Number(totalMatch[1]);

const levelSectionStart = game.indexOf('const LEVEL_DEFINITIONS');
const levelSectionEnd = game.indexOf('class LevelManager', levelSectionStart);
assert.ok(levelSectionStart >= 0 && levelSectionEnd > levelSectionStart, 'Level definitions must be present.');
const levelSection = game.slice(levelSectionStart, levelSectionEnd);
const ids = [...levelSection.matchAll(/\bid:\s*(\d+)\s*,/g)].map((match) => Number(match[1]));

assert.equal(ids.length, totalLevels, 'Configured level count must match level definitions.');
assert.equal(new Set(ids).size, ids.length, 'Level IDs must be unique.');
assert.deepEqual(ids, Array.from({ length: totalLevels }, (_, index) => index + 1), 'Level IDs must be sequential.');

for (const id of ['main-menu', 'level-select-screen', 'how-to-play-screen', 'achievements-screen', 'game-canvas']) {
  assert.ok(html.includes(`id="${id}"`), `Expected interface element is missing: ${id}`);
}

assert.match(css, /prefers-reduced-motion:\s*reduce/, 'Reduced-motion support must remain present.');
assert.match(readme, /## Levels/, 'README must document the game levels.');
const levelsHeading = readme.indexOf('## Levels');
assert.ok(levelsHeading >= 0, 'README must include a Levels section.');
const nextHeading = readme.indexOf('\n## ', levelsHeading + 1);
const levelsSection = readme.slice(levelsHeading, nextHeading >= 0 ? nextHeading : undefined);
const documentedLevels = [...levelsSection.matchAll(/^\d+\. /gm)].length;
assert.equal(documentedLevels, totalLevels, 'README level list must match the configured level count.');
assert.match(readme, /https:\/\/harinid0910\.github\.io\/CRYO-ABACUS\//, 'README must link to the published game.');

console.log(`Project validation passed: ${totalLevels} sequential level definitions and required entry-point features found.`);
