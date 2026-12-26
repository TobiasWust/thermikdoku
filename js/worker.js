// Rätsel im Hintergrund erzeugen, damit die Oberfläche flüssig bleibt
import { generateForDifficulty, generateStorm } from './puzzle.js';

self.onmessage = (e) => {
  const { id, difficulty, seed, storm } = e.data;
  try {
    const puzzle = storm ? generateStorm(difficulty, seed) : generateForDifficulty(difficulty, seed);
    self.postMessage({ id, puzzle });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
