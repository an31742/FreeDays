const foods = require('../../data/food-dictionary.js');

const ROLL_FRAMES = 10;
const ROLL_BASE_DELAY = 40;
const ROLL_STEP_DELAY = 15;
const POP_DURATION = 420;

function randomFood() {
  return foods[Math.floor(Math.random() * foods.length)];
}

Component({
  data: {
    food: '',
    rolling: false,
    pop: false
  },
  lifetimes: {
    attached() {
      this.startRoll();
    },
    detached() {
      this.clearTimers();
    }
  },
  methods: {
    clearTimers() {
      (this._timers || []).forEach((id) => clearTimeout(id));
      this._timers = [];
      this._rolling = false;
    },
    setTimer(fn, delay) {
      if (!this._timers) this._timers = [];
      this._timers.push(setTimeout(fn, delay));
    },
    roll() {
      if (this._rolling) return;
      this.startRoll();
    },
    startRoll() {
      this.clearTimers();
      this._rolling = true;
      this.setData({ rolling: true, pop: false });

      let frame = 0;
      const step = () => {
        if (frame >= ROLL_FRAMES) {
          this.setData({ food: randomFood(), rolling: false, pop: true });
          this._rolling = false;
          this.setTimer(() => this.setData({ pop: false }), POP_DURATION);
          return;
        }
        this.setData({ food: randomFood() });
        frame += 1;
        this.setTimer(step, ROLL_BASE_DELAY + frame * ROLL_STEP_DELAY);
      };
      step();
    }
  }
});
