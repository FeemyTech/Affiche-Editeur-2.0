/**
 * AfficheLab Pro - Historique (Undo/Redo)
 * Gère une pile d'états avec limite de taille
 */
class History {
  constructor(maxSize = 100) {
    this.stack = [];
    this.index = -1;
    this.maxSize = maxSize;
    this.enabled = true;
    this.onChange = null; // callback(index, canUndo, canRedo)
  }

  /**
   * Ajoute un état à la pile (écrase les futurs redos)
   */
  push(state) {
    if (!this.enabled) return;
    this.stack = this.stack.slice(0, this.index + 1);
    this.stack.push(state.clone ? state.clone() : state);
    this.index++;

    if (this.stack.length > this.maxSize) {
      this.stack.shift();
      this.index--;
    }

    this._notify();
  }

  /**
   * Revient à l'état précédent
   */
  undo() {
    if (!this.enabled || this.index <= 0) return null;
    this.index--;
    this._notify();
    return this.stack[this.index];
  }

  /**
   * Rétablit l'état suivant
   */
  redo() {
    if (!this.enabled || this.index >= this.stack.length - 1) return null;
    this.index++;
    this._notify();
    return this.stack[this.index];
  }

  get canUndo() { return this.index > 0; }
  get canRedo() { return this.index < this.stack.length - 1; }
  get current() { return this.stack[this.index] || null; }
  get length() { return this.stack.length; }

  clear() {
    this.stack = [];
    this.index = -1;
    this._notify();
  }

  setEnabled(enabled) {
    this.enabled = enabled;
  }

  _notify() {
    if (typeof this.onChange === 'function') {
      this.onChange(this.index, this.canUndo, this.canRedo);
    }
  }
}
