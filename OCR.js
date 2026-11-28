class OCRManager {
  constructor(app) {
    this.app = app;
    this.refImage = null;
    this.refLayer = null;
    this.zones = [];
  }

  async importReference(file) {
    try {
      const dataUrl = await Util.readFileAsDataURL(file);
      const img = await Util.loadImage(dataUrl);
      this.refImage = img;

      const S = this.app.state;
      const s = Math.min(1, 1400 / img.width);
      S.document.width = Math.round(img.width * s);
      S.document.height = Math.round(img.height * s);

      S.layers = S.layers.filter(l => !l.ref);

      const l = Layer.createImage(dataUrl, {
        name: 'Affiche originale (référence)',
        w: S.document.width,
        h: S.document.height,
        lock: true,
        ref: true,
        x: 0, y: 0
      });
      S.layers.unshift(l);
      this.refLayer = l;
      S.selectedLayerId = null;

      this.app.commit();
      this.app.fit();

      const status = document.getElementById('st');
      if (status) status.textContent = `Affiche chargée (${img.width}×${img.height}). Lancez la détection.`;
      this.buildPalette();
    } catch (err) {
      alert('Erreur import : ' + err.message);
      console.error(err);
    }
  }

  buildPalette() {
    if (!this.refImage) return;
    const colors = Util.extractPalette(this.refImage, 80, 8);
    const pal = document.getElementById('pal');
    if (!pal) return;
    pal.innerHTML = colors.map(h => `
      <span class="sw2" style="background:${h}" data-c="${h}" title="${h}"></span>
    `).join('');

    pal.onclick = (e) => {
      const c = e.target.dataset.c;
      if (c) {
        this.app.state.document.bg = c;
        this.app.state.document.gradient = false;
        this.app.commit();
      }
    };
  }

  async detectText() {
    if (!this.refImage || !window.Tesseract) {
      const st = document.getElementById('st');
      if (st) st.textContent = this.refImage ? 'Module OCR indisponible.' : 'Importez d\'abord une affiche.';
      return;
    }

    const st = document.getElementById('st');
    const lg = document.getElementById('lg').value;

    try {
      st.textContent = 'OCR en cours...';
      const { data } = await Tesseract.recognize(this.refImage.src, lg, {
        logger: m => {
          if (st) st.textContent = `${m.status} ${Math.round((m.progress || 0) * 100)}%`;
        }
      });

      const c = document.createElement('canvas');
      c.width = this.refImage.width;
      c.height = this.refImage.height;
      const ctx = c.getContext('2d');
      ctx.drawImage(this.refImage, 0, 0);

      this.zones = data.lines
        .filter(z => z.text.trim().length > 1 && z.confidence > 35)
        .map(z => {
          const b = z.bbox;
          return {
            id: 'zone_' + Math.random().toString(36).substr(2, 9),
            text: z.text.trim(),
            x: b.x0,
            y: b.y0,
            w: b.x1 - b.x0,
            h: b.y1 - b.y0,
            on: true,
            color: Util.sampleZoneColor(ctx, b.x0, b.y0, b.x1, b.y1)
          };
        });

      this.renderZoneList();
      const btn = document.getElementById('rc');
      if (btn) btn.hidden = !this.zones.length;
      if (st) st.textContent = `${this.zones.length} zone(s) de texte détectée(s). Corrigez, décochez, puis reconstruisez.`;
    } catch (err) {
      if (st) st.textContent = 'Échec OCR : ' + err.message;
      console.error(err);
    }
  }

  renderZoneList() {
    const zl = document.getElementById('zl');
    if (!zl) return;
    zl.innerHTML = this.zones.map((z, i) => `
      <div style="display:flex;gap:6px;align-items:center;margin:4px 0">
        <input type="checkbox" data-z="${i}" ${z.on ? 'checked' : ''}>
        <input type="text" data-zt="${i}" value="${z.text.replace(/"/g, '&quot;')}" style="flex:1">
        <span class="sw2" style="width:18px;height:18px;background:${z.color}" data-zc="${i}"></span>
      </div>
    `).join('');

    zl.addEventListener('input', (e) => {
      const t = e.target;
      const idx = +t.dataset.z;
      if (t.dataset.z != null) this.zones[idx].on = t.checked;
      if (t.dataset.zt != null) this.zones[idx].text = t.value;
      if (t.dataset.zc != null) this.zones[idx].color = t.style.backgroundColor || this.zones[idx].color;
    });
  }

  reconstruct() {
    if (!this.refLayer || !this.refImage) return;
    const S = this.app.state;
    const scale = this.refLayer.w / this.refImage.width;
    const ctx = document.createElement('canvas').getContext('2d');

    this.zones.filter(z => z.on).forEach(z => {
      ctx.font = '700 100px Arial';
      const wt = ctx.measureText(z.text).width || 1;
      const size = Math.max(8, Math.min(z.w * scale / wt * 100, z.h * scale * 1.1));
      const h = size * 1.3;

      S.layers.push(Layer.createText({
        name: 'Texte : ' + z.text.slice(0, 18),
        text: z.text,
        color: z.color,
        size: Math.round(size),
        lh: 1.1,
        align: 'left',
        x: this.refLayer.x + z.x * scale - 4,
        y: this.refLayer.y + z.y * scale + z.h * scale / 2 - h / 2,
        w: z.w * scale * 1.12 + 8,
        h: h
      }));
    });

    if (this.refLayer) this.refLayer.op = 0.3;
    S.selectedLayerId = null;
    this.app.commit();

    const st = document.getElementById('st');
    if (st) st.textContent = 'Calques texte créés. L\'original est estompé : ajustez polices et styles, puis masquez-le.';
  }
}
