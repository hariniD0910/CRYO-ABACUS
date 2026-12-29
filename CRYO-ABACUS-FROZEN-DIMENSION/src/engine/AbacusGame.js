/**
 * AbacusGame
 * Core gameplay controller for CRYO ABACUS - FROZEN DIMENSION.
 * Manages the abacus rods, bead launcher, target sums, timer, score, and pause state.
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
    };

    this.rods = [[], [], [], []]; // 4 abacus rods, max 5 beads each
    this.maxBeadsPerRod = 5;
    this.currentBead = 1;
    this.nextBead = 2;
    this.targetSum = 10;
    this.score = 0;
    this.timeLeft = 60;
    this.isPaused = false;
    this.isGameOver = false;
    this.feedback = 'Launch beads onto rods to match the Target Sum!';
    this._timerAccum = 0;
  }

  start(realmId = 1) {
    this.realmId = Number(realmId) || 1;
    this.rods = [[], [], [], []];
    this.score = 0;
    this.timeLeft = 60;
    this.isPaused = false;
    this.isGameOver = false;
    this.currentBead = this._randomBead();
    this.nextBead = this._randomBead();
    this.targetSum = this._generateTarget();
    this.feedback = 'Launch beads onto rods to match the Target Sum!';
    this._emit();
  }

  togglePause() {
    if (this.isGameOver) return;
    this.isPaused = !this.isPaused;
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
        this.feedback = `Time's up! Final Score: ${this.score}`;
      }
      this._emit();
    }
  }

  launchToRod(rodIndex) {
    if (this.isPaused || this.isGameOver) return;
    const rod = this.rods[rodIndex];
    if (!rod) return;

    if (rod.length >= this.maxBeadsPerRod) {
      rod.shift(); // Slide off oldest bead if rod is full
    }
    rod.push(this.currentBead);

    this.currentBead = this.nextBead;
    this.nextBead = this._randomBead();

    this._checkMatch(rodIndex);
    this._emit();
  }

  clearRod(rodIndex) {
    if (this.isPaused || this.isGameOver) return;
    if (this.rods[rodIndex]) {
      this.rods[rodIndex] = [];
      this.feedback = `Cleared Rod ${rodIndex + 1}.`;
      this._emit();
    }
  }

  _checkMatch(rodIndex) {
    const rodSum = this.getRodSum(rodIndex);
    const totalSum = this.getTotalSum();

    if (rodSum === this.targetSum || totalSum === this.targetSum) {
      const bonus = rodSum === this.targetSum ? 150 : 100;
      this.score += bonus;
      this.timeLeft = Math.min(99, this.timeLeft + 5);
      this.feedback = `Cryo Resonance! +${bonus} pts & +5s`;

      if (rodSum === this.targetSum) {
        this.rods[rodIndex] = [];
      } else {
        this.rods = [[], [], [], []];
      }
      this.targetSum = this._generateTarget();
    } else {
      this.feedback = `Launched bead onto Rod ${rodIndex + 1}.`;
    }
  }

  getRodSum(rodIndex) {
    return this.rods[rodIndex].reduce((sum, val) => sum + val, 0);
  }

  getTotalSum() {
    return this.rods.reduce(
      (total, rod) => total + rod.reduce((s, v) => s + v, 0),
      0
    );
  }

  _randomBead() {
    const pool = [1, 2, 3, 4, 5];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  _generateTarget() {
    return 6 + Math.floor(Math.random() * 14); // 6 to 19
  }

  _emit() {
    if (this.onUpdate) {
      this.onUpdate({
        realmName: this.realmNames[this.realmId] || this.realmNames[1],
        rods: this.rods,
        rodSums: this.rods.map((_, i) => this.getRodSum(i)),
        totalSum: this.getTotalSum(),
        targetSum: this.targetSum,
        currentBead: this.currentBead,
        nextBead: this.nextBead,
        score: this.score,
        timeLeft: this.timeLeft,
        isPaused: this.isPaused,
        isGameOver: this.isGameOver,
        feedback: this.feedback,
      });
    }
  }
}
