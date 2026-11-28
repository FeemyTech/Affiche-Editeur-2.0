/**
 * AfficheLab Pro - Gestion d'état (State)
 * Représente le document complet et offre des méthodes de clonage/sérialisation
 */
class State {
  constructor() {
    this.reset();
  }

  reset() {
    this.document = {
      width: 794,
      height: 1123,
      bleed: 3,
      bg: '#ffffff',
      bg2: '#dbe7ff',
      angle: 180,
      gradient: false,
      profile: 'srgb',
      marks: true,
      guides: []
    };
    this.layers = [];
    this.settings = {
      dpi: 300,
      zoom: 0.6,
      tool: 'select',
      language: 'fra+eng',
      snap: true,
      rulers: true
    };
    this.metadata = {
      title: 'Nouvelle affiche',
      author: '',
      created: Date.now(),
      modified: Date.now()
    };
    this.selectedLayerId = null;
  }

  /**
   * Clone profond de l'état
   */
  clone() {
    const s = new State();
    s.document = { ...this.document, guides: [...this.document.guides] };
    s.layers = this.layers.map(l => ({ ...l }));
    s.settings = { ...this.settings };
    s.metadata = { ...this.metadata, modified: Date.now() };
    s.selectedLayerId = this.selectedLayerId;
    return s;
  }

  /**
   * Désérialisation depuis JSON
   */
  static fromJSON(json) {
    try {
      const data = JSON.parse(json);
      const s = new State();
      s.document = { ...s.document, ...data.document };
      s.layers = Array.isArray(data.layers) ? data.layers : [];
      s.settings = { ...s.settings, ...data.settings };
      s.metadata = { ...s.metadata, ...data.metadata };
      s.selectedLayerId = data.selectedLayerId || null;
      return s;
    } catch (e) {
      console.error('Erreur de parsing d\'état:', e);
      return null;
    }
  }

  toJSON() {
    return JSON.stringify({
      document: this.document,
      layers: this.layers,
      settings: this.settings,
      metadata: this.metadata,
      selectedLayerId: this.selectedLayerId
    });
  }

  /**
   * Calque actuellement sélectionné
   */
  get selectedLayer() {
    return this.layers.find(l => l.id === this.selectedLayerId) || null;
  }

  set selectedLayer(layer) {
    this.selectedLayerId = layer ? layer.id : null;
  }

  /**
   * Index du calque sélectionné dans le tableau
   */
  get selectedIndex() {
    return this.layers.findIndex(l => l.id === this.selectedLayerId);
  }

  /**
   * Vérifie si un calque est verrouillé
   */
  isLocked(layerId) {
    const l = this.layers.find(x => x.id === layerId);
    return l ? l.lock : false;
  }
}
