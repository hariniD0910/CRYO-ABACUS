/**
 * AbacusGame
 * Multi-column Abacus Puzzle System for CRYO ABACUS - FROZEN DIMENSION.
 * Uses Cryon (+1) and Golden (+5) numbered crystal beads to match
 * each column's required target total.
 */
export class AbacusGame {
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.realmId = 1;
    this.realmNames = {
      1: 'Realm I: Whispering Frostwood',
      2: 'Realm II: Crystal Ruins',
      3: 'Realm III: Whispering Wood',
      4: 'Realm IV: Floating Gardens',
      5: 'Realm V: Ancient Sanctuary',
      6: 'Realm VI: Boreal Spire',
      7: 'Realm VII: Shattered Glacier',
      8: 'Realm VIII: Starlit Vault',
      9: 'Realm IX: Temporal Rift',
      10: 'Realm X: Heart of the Abacus',
    };

    this.realmTimers = { 1: 90, 2: 120, 3: 135, 4: 150, 5: 165, 6: 180, 7: 195, 8: 210, 9: 225, 10: 240 };
    this.realmObjectives = { 1: 3, 2: 4, 3: 5, 4: 6, 5: 7, 6: 8, 7: 9, 8: 10, 9: 11, 10: 12 };
    this.puzzlesSolved = 0;
    this.puzzlesRequired = 3;
    this.outcome = null; // 'success' | 'failure' | null
    this.totalLaunches = 0;
    this.wastedLaunches = 0;
    this.accuracy = 100;
    this.rating = 'A';
    this.reward = 'Cryo Star';

    this.columns = [[], [], [], []];
    this.columnTargets = [6, 7, 11, 8];
    this.maxBeadsPerColumn = 6;
    this.currentBead = 1; // 1 (Cryon +1) or 5 (Golden +5)
    this.nextBead = 5;
    this.score = 0;
    this.timeLeft = 60;
    this.isPaused = false;
    this.isGameOver = false;
    this.feedback = 'Place Cryon (+1) and Golden (+5) beads to match each column target!';
    this._timerAccum = 0;
    this.hazards = ['none', 'none', 'none', 'none']; // 'none' | 'warning' | 'active'
    this._hazardTimer = 0;
    this._hazardPhaseTimers = [0, 0, 0, 0];
  }

  start(realmId = 1) {
    this.realmId = Number(realmId) || 1;
    this.score = 0;
    this.timeLeft = this.realmTimers[this.realmId] || 90;
    this.puzzlesSolved = 0;
    this.puzzlesRequired = this.realmObjectives[this.realmId] || 3;
    this.outcome = null;
    this.totalLaunches = 0;
    this.wastedLaunches = 0;
    this.accuracy = 100;
    this.rating = 'A';
    this.reward = 'Cryo Star';
    this.isPaused = false;
    this.isGameOver = false;
    this._setupNewPuzzle();
    this.feedback = 'Place Cryon (+1) and Golden (+5) beads to match each column target!';
    this._emit();
  }

  togglePause() {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
    this._emit();
  }

  selectBead(value) {
    if (this.isPaused || this.isGameOver) return;
    this.currentBead = value === 5 ? 5 : 1;
    this.feedback = `Selected ${this.currentBead === 5 ? 'Golden +5' : 'Cryon +1'} bead.`;
    this._emit();
  }

  update(dt) {
    if (this.isPaused || this.isGameOver) return;

    this._timerAccum += dt;
    if (this._timerAccum >= 1) {
      this._timerAccum -= 1;
      this.timeLeft = Math.max(0, this.timeLeft - 1);
      if (this.timeLeft === 0) {
        this.isGameOver = true;
        this.outcome = 'failure';
        this.feedback = `Time's up! Final Score: ${this.score}`;
      }
      this._emit();
    }

    this._updateHazards(dt);
  }

  _updateHazards(dt) {
    const interval = Math.max(5.5, 11 - this.realmId * 1.1);
    const maxActive = this.realmId >= 3 ? 2 : 1;
    let changed = false;

    for (let i = 0; i < 4; i++) {
      if (this.hazards[i] === 'warning') {
        this._hazardPhaseTimers[i] -= dt;
        if (this._hazardPhaseTimers[i] <= 0) {
          this.hazards[i] = 'active';
          this._hazardPhaseTimers[i] = 4 + this.realmId * 0.3;
          changed = true;
        }
      } else if (this.hazards[i] === 'active') {
        this._hazardPhaseTimers[i] -= dt;
        if (this._hazardPhaseTimers[i] <= 0) {
          this.hazards[i] = 'none';
          changed = true;
        }
      }
    }

    this._hazardTimer += dt;
    if (this._hazardTimer >= interval) {
      this._hazardTimer = 0;
      const busyCount = this.hazards.filter((h) => h !== 'none').length;
      if (busyCount < maxActive) {
        const freeCols = [0, 1, 2, 3].filter((i) => this.hazards[i] === 'none');
        if (freeCols.length > 0) {
          const pick = freeCols[Math.floor(Math.random() * freeCols.length)];
          this.hazards[pick] = 'warning';
          this._hazardPhaseTimers[pick] = 2.0; // Clear 2s warning before activating
          changed = true;
        }
      }
    }

    if (changed) this._emit();
  }

  launchToColumn(colIndex) {
    if (this.isPaused || this.isGameOver) return;
    const col = this.columns[colIndex];
    if (!col) return;

    this.totalLaunches += 1;

    if (this.hazards[colIndex] === 'active') {
      this.wastedLaunches += 1;
      this.accuracy = this._calcAccuracy();
      this.hazards[colIndex] = 'none'; // Fair collision: absorbs bead and dissipates
      this.currentBead = this.nextBead;
      this.nextBead = this._randomBead();
      this.feedback = `Frost Fracture on Column ${colIndex + 1} shattered the bead and dissipated!`;
      this._emit();
      return;
    }

    if (col.length >= this.maxBeadsPerColumn) {
      this.feedback = `Column ${colIndex + 1} is full! Clear it to adjust beads.`;
      this._emit();
      return;
    }

    col.push(this.currentBead);
    const label = this.currentBead === 5 ? 'Golden +5' : 'Cryon +1';
    this.currentBead = this.nextBead;
    this.nextBead = this._randomBead();

    const colSum = this.getColumnSum(colIndex);
    const target = this.columnTargets[colIndex];

    if (colSum === target) {
      this.feedback = `Column ${colIndex + 1} balanced at ${target}!`;
    } else if (colSum > target) {
      this.wastedLaunches += 1;
      this.feedback = `Column ${colIndex + 1} exceeded ${target} (${colSum}). Click Clear to reset it.`;
    } else {
      this.feedback = `Added ${label} to Column ${colIndex + 1} (${colSum}/${target}).`;
    }
    this.accuracy = this._calcAccuracy();

    this._checkPuzzleSolved();
    this._emit();
  }

  clearColumn(colIndex) {
    if (this.isPaused || this.isGameOver) return;
    if (this.columns[colIndex]) {
      this.columns[colIndex] = [];
      this.feedback = `Cleared Column ${colIndex + 1}.`;
      this._emit();
    }
  }

  _checkPuzzleSolved() {
    const allMatched = this.columns.every(
      (_, i) => this.getColumnSum(i) === this.columnTargets[i]
    );

    if (allMatched) {
      const targetPoints = Math.round(250 * (0.5 + this.accuracy / 200));
      this.score += targetPoints;
      this.puzzlesSolved += 1;
      if (this.puzzlesSolved >= this.puzzlesRequired) {
        const timeBonus = this.timeLeft * 10;
        const accBonus = this.accuracy * 5;
        this.score += timeBonus + accBonus;
        this._computeRating();
        this.isGameOver = true;
        this.outcome = 'success';
        this.feedback = `Realm Complete! Final Score: ${this.score}`;
      } else {
        this._setupNewPuzzle();
        this.feedback = `Puzzle ${this.puzzlesSolved}/${this.puzzlesRequired} Solved! +${targetPoints} pts`;
      }
    }
  }

  _calcAccuracy() {
    if (this.totalLaunches === 0) return 100;
    return Math.max(0, Math.round(((this.totalLaunches - this.wastedLaunches) / this.totalLaunches) * 100));
  }

  _computeRating() {
    if (this.accuracy >= 90 && this.timeLeft >= 30) {
      this.rating = 'S';
      this.reward = 'Frostborne Crown';
    } else if (this.accuracy >= 75) {
      this.rating = 'A';
      this.reward = 'Cryo Star';
    } else if (this.accuracy >= 55) {
      this.rating = 'B';
      this.reward = 'Glacial Seal';
    } else {
      this.rating = 'C';
      this.reward = 'Ice Shard';
    }
  }

  _setupNewPuzzle() {
    this.realmTimers = { 1: 90, 2: 120, 3: 135, 4: 150, 5: 180 };
    this.realmObjectives = { 1: 3, 2: 4, 3: 5, 4: 6, 5: 7 };
    this.puzzlesSolved = 0;
    this.puzzlesRequired = 3;
    this.outcome = null; // 'success' | 'failure' | null
    this.totalLaunches = 0;
    this.wastedLaunches = 0;
    this.accuracy = 100;
    this.rating = 'A';
    this.reward = 'Cryo Star';

    this.columns = [[], [], [], []];
    // Generate solvable targets using combinations of +1 and +5
    this.columnTargets = this.columns.map(() => {
      const fives = Math.floor(Math.random() * 3); // 0..2
      const ones = 1 + Math.floor(Math.random() * 4); // 1..4
      return fives * 5 + ones;
    });
    this.currentBead = this._randomBead();
    this.nextBead = this._randomBead();
  }

  getColumnSum(colIndex) {
    return this.columns[colIndex].reduce((sum, val) => sum + val, 0);
  }

  getTotalSum() {
    return this.columns.reduce(
      (total, col) => total + col.reduce((s, v) => s + v, 0),
      0
    );
  }

  _randomBead() {
    return Math.random() < 0.38 ? 5 : 1; // Golden +5 or Cryon +1
  }

  _emit() {
    if (this.onUpdate) {
      const totalTarget = this.columnTargets.reduce((a, b) => a + b, 0);
      this.onUpdate({
        realmName: this.realmNames[this.realmId] || this.realmNames[1],
        columns: this.columns,
        columnSums: this.columns.map((_, i) => this.getColumnSum(i)),
        columnTargets: this.columnTargets,
        totalSum: this.getTotalSum(),
        targetSum: totalTarget,
        currentBead: this.currentBead,
        nextBead: this.nextBead,
        score: this.score,
        timeLeft: this.timeLeft,
        isPaused: this.isPaused,
        isGameOver: this.isGameOver,
        outcome: this.outcome,
        puzzlesSolved: this.puzzlesSolved,
        puzzlesRequired: this.puzzlesRequired,
        accuracy: this.accuracy,
        rating: this.rating,
        reward: this.reward,
        realmId: this.realmId,
        hazards: this.hazards,
        feedback: this.feedback,
      });
    }
  }
}
