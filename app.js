class App {
  constructor() {
    this.state = new State();
    this.history = new History();
    this.renderer = new Renderer(this);
    this.ocr = new OCRManager(this);
    this.exportManager = new ExportManager(this);
    this.ui = new UIController(this);
    this.initialized = false;
  }

  start() {
    this.ui.init();
    this.initDefaultDocument();
    this.initialized = true;
    console.log(`${CONFIG.APP_NAME} v${CONFIG.VERSION} démarré`);
  }

  initDefaultDocument() {
    const S = this.state;
    S.layers = [
      Layer.createText({ text: 'Nouvelle affiche', size: 72, x: 60, y: 120, w: 674, h: 100 }),
      Layer.createShape('rect', { x: 60, y: 260, w: 674, h: 14, fill: '#14b8e6', fill2: '#ff2ea6', ang: 0, name: 'Filet' })
    ];
    S.selectedLayerId = S.layers[0].id;
    this.history.push(S);
    this.commit();
    this.fit();
    window.addEventListener('resize', () => this.fit());
  }

  commit() {
    this.history.push(this.state);
    this.renderer.draw();
    this.uiBindLayers();
    this.updatePropertiesPanel();
  }

  loadState(state) {
    this.state = state;
    this.history.clear();
    this.history.push(this.state);
    this.commit();
  }

  addLayer(layer) {
    this.state.layers.push(layer);
    this.state.selectedLayerId = layer.id;
    this.commit();
  }

  fit() {
    const vp = document.getElementById('vp');
    const S = this.state;
    const b = S.document.bleed * CONFIG.PX_PER_MM * 2;
    const vw = vp.clientWidth - 60;
    const vh = vp.clientHeight - 60;
    const z = Math.min(vw / (S.document.width + b), vh / (S.document.height + b));
    S.settings.zoom = Math.max(CONFIG.MIN_ZOOM, Math.min(CONFIG.MAX_ZOOM, z));
    this.commit();
  }

  zoomIn() {
    this.state.settings.zoom = Math.min(CONFIG.MAX_ZOOM, this.state.settings.zoom + CONFIG.ZOOM_STEP);
    this.commit();
  }

  zoomOut() {
    this.state.settings.zoom = Math.max(CONFIG.MIN_ZOOM, this.state.settings.zoom - CONFIG.ZOOM_STEP);
    this.commit();
  }

  snap(layer) {
    if (!this.state.settings.snap) return;
    const T = CONFIG.SNAP_THRESHOLD / this.state.settings.zoom;
    const xs = [0, this.state.document.width / 2, this.state.document.width];
    const ys = [0, this.state.document.height / 2, this.state.document.height];
    this.state.layers.forEach(o => {
      if (o !== layer && o.vis) {
        xs.push(o.x, o.x + o.w / 2, o.x + o.w);
        ys.push(o.y, o.y + o.h / 2, o.y + o.h);
      }
    });
    this.state.document.guides.forEach(g => (g.o === 'v' ? xs : ys).push(g.p));

    let bx = T, by = T, dx = 0, dy = 0;
    [layer.x, layer.x + layer.w / 2, layer.x + layer.w].forEach(v => {
      xs.forEach(c => { if (Math.abs(c - v) < bx) { bx = Math.abs(c - v); dx = c - v; } });
    });
    [layer.y, layer.y + layer.h / 2, layer.y + layer.h].forEach(v => {
      ys.forEach(c => { if (Math.abs(c - v) < by) { by = Math.abs(c - v); dy = c - v; } });
    });
    layer.x += dx;
    layer.y += dy;
  }

  uiBindLayers() {
    const ll = document.getElementById('ll');
    if (!ll) return;
    const S = this.state;
    ll.innerHTML = [...S.layers].reverse().map((l, revIdx) => {
      const i = S.layers.length - 1 - revIdx;
      return `
        <div class="li ${l.id === S.selectedLayerId ? 's' : ''} ${l.vis ? '' : 'h'}" draggable="true" data-i="${i}">
          <span data-a="vis" title="Visibilité">${l.vis ? '👁' : '🙈'}</span>
          <span data-a="lock" title="Verrouillage">${l.lock ? '🔒' : '🔓'}</span>
          <b title="${l.name}">${l.name}</b>
          <span data-a="dup" title="Dupliquer">⧉</span>
          <span data-a="del" title="Supprimer">✕</span>
        </div>`;
    }).join('') || '<small>Aucun calque.</small>';
  }

  updatePropertiesPanel() {
    const pp = document.getElementById('pp');
    if (!pp) return;
    const l = this.state.selectedLayer;
    if (!l) {
      pp.innerHTML = '<small>Sélectionnez un calque.</small>';
      return;
    }

    const fld = (k, label, type, extra = '') => {
      const val = l[k];
      return `<label>${label}<input data-k="${k}" type="${type}" ${type === 'checkbox' ? (val ? 'checked' : '') : `value="${val}"`} ${extra}></label>`;
    };

    const opt = (k, label, arr) =>
      `<label>${label}<select data-k="${k}">${arr.map(v => `<option ${v === l[k] ? 'selected' : ''}>${v}</option>`).join('')}</select></label>`;

    const det = (title, html, open = true) =>
      `<details ${open ? 'open' : ''}><summary>${title}</summary>${html}</details>`;

    const fontList = () => [...CONFIG.FONTS_SYSTEM, ...(this.state.fonts || []).map(f => f.n)];

    let html = fld('name', 'Nom', 'text') +
      fld('x', 'X', 'number') + fld('y', 'Y', 'number') +
      fld('w', 'Largeur', 'number') + fld('h', 'Hauteur', 'number') +
      fld('rot', 'Rotation', 'range', 'min=-180 max=180') +
      fld('op', 'Opacité', 'range', 'min=0 max=1 step=.01') +
      opt('blend', 'Fusion', CONFIG.BLEND_MODES);

    if (l.type === 'text') {
      html += det('Texte',
        `<textarea data-k="text" rows="3" style="width:100%">${l.text || ''}</textarea>` +
        opt('font', 'Police', fontList()) +
        fld('size', 'Taille', 'range', 'min=6 max=400') +
        fld('color', 'Couleur', 'color') +
        fld('bold', 'Gras', 'checkbox') +
        fld('italic', 'Italique', 'checkbox') +
        fld('up', 'Majuscules', 'checkbox') +
        opt('align', 'Alignement', ['left', 'center', 'right', 'justify']) +
        fld('ls', 'Interlettre', 'range', 'min=-5 max=40 step=.5') +
        fld('lh', 'Interligne', 'range', 'min=.5 max=3 step=.05') +
        fld('stw', 'Contour', 'range', 'min=0 max=20 step=.5') +
        fld('stc', 'Couleur contour', 'color'));
    }

    if (l.type === 'shape') {
      html += det('Forme',
        fld('fill', 'Remplissage', 'color') +
        fld('fill2', 'Dégradé vers', 'color') +
        '<button data-x="nograd">Supprimer dégradé</button>' +
        fld('ang', 'Angle', 'range', 'max=360') +
        fld('rad', 'Arrondi', 'range', 'max=200') +
        fld('bw', 'Bordure', 'range', 'max=40') +
        fld('bc', 'Couleur bordure', 'color'));
    }

    if (l.type === 'image') {
      html += det('Image',
        fld('fit', 'Ajustement', 'select', '') +
        fld('crT', 'Rogner haut %', 'range', 'max=90') +
        fld('crB', 'Rogner bas %', 'range', 'max=90') +
        fld('crL', 'Rogner gauche %', 'range', 'max=90') +
        fld('crR', 'Rogner droite %', 'range', 'max=90') +
        fld('rad', 'Arrondi', 'range', 'max=300'));
    }

    html += det('Ombre portée',
      fld('shOn', 'Activer', 'checkbox') +
      fld('shx', 'Décalage X', 'range', 'min=-60 max=60') +
      fld('shy', 'Décalage Y', 'range', 'min=-60 max=60') +
      fld('shb', 'Flou', 'range', 'max=80') +
      fld('shc', 'Couleur', 'color'));

    html += det('Filtres avancés',
      fld('blur', 'Flou', 'range', 'max=30 step=.5') +
      fld('bri', 'Luminosité', 'range', 'max=250') +
      fld('con', 'Contraste', 'range', 'max=250') +
      fld('sat', 'Saturation', 'range', 'max=300') +
      fld('hue', 'Teinte', 'range', 'max=360') +
      fld('gray', 'N&B', 'range', 'max=100') +
      fld('sep', 'Sépia', 'range', 'max=100') +
      fld('inv', 'Inversion', 'range', 'max=100'));

    const ck = l.type === 'text' ? 'color' : l.type === 'shape' ? 'fill' : null;
    if (ck) {
      const cmyk = Util.hexToCmyk(l[ck]);
      html += det('Couleur CMJN',
        `<div style="display:flex;gap:8px">${['C', 'M', 'J', 'N'].map((n, i) =>
          `<label style="display:flex;align-items:center"><span style="width:12px">${n}</span><input data-cm="${i}" type="number" min="0" max="100" value="${cmyk[i]}" style="width:50px"></label>`
        ).join('')}</div><small>Conversion approximative, sans profil ICC.</small>`);
    }

    pp.innerHTML = html;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  const app = new App();
  app.start();
  window.AfficheLabApp = app;
});
