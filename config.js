/**
 * AfficheLab Pro - Configuration & constantes
 * Éditeur d'affiches professionnel v2.0.0
 */
const CONFIG = {
  APP_NAME: 'AfficheLab Pro',
  VERSION: '2.0.0',
  STORAGE_KEY: 'afficheLabPro_v2',
  AUTO_SAVE_INTERVAL: 30000, // 30 secondes

  // Canvas / rendu
  PX_PER_MM: 3.779527559,
  MIN_ZOOM: 0.1,
  MAX_ZOOM: 4,
  ZOOM_STEP: 0.1,
  SNAP_THRESHOLD: 6, // pixels

  // Tailles de papier prédéfinies (px @96dpi)
  PAPER_SIZES: {
    '794x1123':   { label: 'A4 (96 dpi)',        w: 794,  h: 1123 },
    '1123x1587':  { label: 'A3',                 w: 1123, h: 1587 },
    '559x794':    { label: 'A5',                 w: 559,  h: 794 },
    '1080x1080':  { label: 'Carré 1080',         w: 1080, h: 1080 },
    '1080x1920':  { label: 'Story 1080×1920',    w: 1080, h: 1920 },
    '2480x3508':  { label: 'A3 (300 dpi)',       w: 2480, h: 3508 },
    '3508x4961':  { label: 'A2 (300 dpi)',       w: 3508, h: 4961 }
  },

  // Polices système disponibles
  FONTS_SYSTEM: [
    'Arial', 'Impact', 'Georgia', 'Courier New', 'Times New Roman',
    'Verdana', 'Helvetica', 'Trebuchet MS', 'Comic Sans MS'
  ],

  // Modes de fusion CSS supportés
  BLEND_MODES: [
    'normal', 'multiply', 'screen', 'overlay', 'darken', 'lighten',
    'color-dodge', 'color-burn', 'difference', 'exclusion'
  ],

  // Types de formes
  SHAPES: ['rect', 'ellipse', 'triangle', 'star', 'line'],

  // Thèmes de couleur (aperçu CMJN approximatif)
  PROFILES: {
    srgb:  { label: 'sRVB écran',  filter: 'none' },
    fogra: { label: 'CMJN FOGRA39', filter: 'saturate(.85) contrast(.95) brightness(1.03)' },
    swop:  { label: 'CMJN SWOP',   filter: 'saturate(.8) contrast(.93)' }
  }
};

/**
 * Utilitaires génériques
 */
const Util = {
  uid: () => Math.random().toString(36).substring(2, 11) + Date.now().toString(36),

  /**
   * Convertit une couleur hex en tableau RGB [0-1, 0-1, 0-1]
   */
  hexToRgb: (hex) => {
    const c = hex.replace('#', '');
    if (c.length === 3) {
      return [c[0]+c[0], c[1]+c[1], c[2]+c[2]].map(v => parseInt(v, 16) / 255);
    }
    return [
      parseInt(c.substring(0, 2), 16) / 255,
      parseInt(c.substring(2, 4), 16) / 255,
      parseInt(c.substring(4, 6), 16) / 255
    ];
  },

  /**
   * Convertit RGB [0-1] en hex
   */
  rgbToHex: (r, g, b) =>
    '#' + [r, g, b].map(v => Math.round(v * 255).toString(16).padStart(2, '0')).join(''),

  /**
   * Conversion hex → CMJN (approximative, sans profil ICC)
   */
  hexToCmyk: (hex) => {
    const [r, g, b] = Util.hexToRgb(hex);
    const k = 1 - Math.max(r, g, b);
    if (k >= 1) return [0, 0, 0, 100];
    return [
      Math.round(((1 - r - k) / (1 - k)) * 100),
      Math.round(((1 - g - k) / (1 - k)) * 100),
      Math.round(((1 - b - k) / (1 - k)) * 100),
      Math.round(k * 100)
    ];
  },

  /**
   * Extrait une palette dominante d'une image (échantillonnage rapide)
   */
  extractPalette: (img, size = 80, count = 8) => {
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, size, size);
    const d = x.getImageData(0, 0, size, size).data;
    const buckets = {};

    for (let i = 0; i < d.length; i += 4) {
      const key = [d[i] >> 5, d[i + 1] >> 5, d[i + 2] >> 5].join(',');
      buckets[key] = (buckets[key] || 0) + 1;
    }

    return Object.entries(buckets)
      .sort((a, b) => b[1] - a[1])
      .slice(0, count)
      .map(([key]) => {
        const rgb = key.split(',').map(v => ((+v << 5) + 16));
        return Util.rgbToHex(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
      });
  },

  /**
   * Échantillonne la couleur dominante dans une zone (bordures)
   */
  sampleZoneColor: (ctx, x0, y0, x1, y1) => {
    const w = Math.max(1, x1 - x0);
    const h = Math.max(1, y1 - y0);
    const imgData = ctx.getImageData(x0, y0, w, h).data;
    let r = 0, g = 0, b = 0, n = 0;

    // Échantillonne les bords de la zone
    for (let i = 0; i < w; i++) {
      for (const j of [0, h - 1]) {
        const p = (j * w + i) * 4;
        r += imgData[p];
        g += imgData[p + 1];
        b += imgData[p + 2];
        n++;
      }
    }

    return Util.rgbToHex(r / n / 255, g / n / 255, b / n / 255);
  },

  /**
   * Charge un fichier comme Data URL (Promise)
   */
  readFileAsDataURL: (file) =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(file);
    }),

  /**
   * Charge une image depuis une Data URL (Promise)
   */
  loadImage: (src) =>
    new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = src;
    }),

  /**
   * Attend que les polices soient chargées
   */
  waitForFonts: () => document.fonts ? document.fonts.ready : Promise.resolve()
};
