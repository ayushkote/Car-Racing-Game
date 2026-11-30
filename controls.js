const EMPTY_INPUT = () => ({ steer: 0, accelerate: false, brake: false, jump: false, boost: false });

export class Controls {
  constructor() {
    this.keys = new Set();
    this.touch = new Set();
    this.input = EMPTY_INPUT();
    this.onPause = () => {};
    this.handleKeyDown = (event) => {
      const key = event.key.toLowerCase();
      if (['arrowleft', 'arrowright', 'arrowup', 'arrowdown', ' ', 'escape', 'a', 'd', 'w', 's', 'shift'].includes(key)) event.preventDefault();
      if (key === 'escape' && !event.repeat) this.onPause();
      this.keys.add(key);
    };
    this.handleKeyUp = (event) => this.keys.delete(event.key.toLowerCase());
    this.handleBlur = () => { this.keys.clear(); this.touch.clear(); };
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);

    document.querySelectorAll('[data-control]').forEach((button) => {
      const control = button.dataset.control;
      const down = (event) => { event.preventDefault(); button.setPointerCapture?.(event.pointerId); this.touch.add(control); };
      const up = (event) => { event.preventDefault(); this.touch.delete(control); };
      button.addEventListener('pointerdown', down);
      button.addEventListener('pointerup', up);
      button.addEventListener('pointercancel', up);
      button.addEventListener('lostpointercapture', up);
    });
  }

  getInput() {
    const left = this.keys.has('arrowleft') || this.keys.has('a') || this.touch.has('left');
    const right = this.keys.has('arrowright') || this.keys.has('d') || this.touch.has('right');
    this.input = {
      steer: Number(right) - Number(left),
      accelerate: this.keys.has('arrowup') || this.keys.has('w') || this.touch.has('accelerate'),
      brake: this.keys.has('arrowdown') || this.keys.has('s') || this.touch.has('brake'),
      jump: this.keys.has(' ') || this.touch.has('jump'),
      boost: this.keys.has('shift') || this.touch.has('boost')
    };
    return this.input;
  }

  setPauseHandler(handler) { this.onPause = handler; }
  clearTransientInput() { this.touch.clear(); this.keys.clear(); }
}
