class UIController {
  constructor(app) {
    this.app = app;
    this.state = app.state;
    this.history = app.history;
    this.renderer = app.renderer;
    this.ocr = app.ocr;
    this.brush = { size: 20, color: '#111111', op: 1, soft: 0, er: false };
  }

  init() {
    this.bindHeader();
    this.bindTools();
    this.bindAddPanel();
    this.bindLayersPanel();
    this.bindDocumentPanel();
    this.bindPropertiesPanel();
    this.bindCanvas();
    this.bindKeyboard();
    this.bindOCR();
    this.initAutosave();
  }

  bindHeader() {
    const $ = s => document.querySelector(s);

    $('#un').onclick = () => this.history.undo();
    $('#re').onclick = () => this.history.redo();
    $('#z-').onclick = () => this.app.zoomOut();
    $('#z+').onclick = () => this.app.zoomIn();
    $('#zf').onclick = () => this.app.fit();

    $('#sv').onclick = () => this.app.exportManager.exportProject();
    $('#ld').onclick = () => $('#fj').click();
    $('#fj').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      Util.readFileAsDataURL(f).then(d => {
        const s = State.fromJSON(d);
        if (s) {
          this.app.loadState(s);
          this.app.fit();
        } else {
          alert('Fichier de projet invalide.');
        }
      });
    };

    $('#dpi').onchange = e => {
      this.state.settings.dpi = +e.target.value;
    };

    $('#xp').onclick = () => this.app.exportManager.exportPNG();
    $('#xf').onclick = () => this.app.exportManager.exportPDF();
    $('#xc').onclick = () => this.app.exportManager.exportCMYK();
  }

  bindTools() {
    document.querySelectorAll('[data-tool]').forEach(b => {
      b.onclick = () => {
        this.state.settings.tool = b.dataset.tool;
        document.querySelectorAll('[data-tool]').forEach(x => x.classList.toggle('on', x === b));
      };
    });
  }

  bindAddPanel() {
    document.querySelectorAll('[data-add]').forEach(b => {
      b.onclick = () => {
        const k = b.dataset.add;
        const S = this.state;
        if (k === 'text') {
          this.app.addLayer(Layer.createText({ x: 80, y: 80, w: 400, h: 100 }));
        } else if (k === 'brush') {
          this.app.addLayer(Layer.createBrush({ w: S.document.width, h: S.document.height }));
        } else if (k === 'banner') {
          const r = Layer.createShape('rect', {
            name: 'Bannière', x: 0, y: 80, w: S.document.width, h: 110,
            fill: '#e11d48', fill2: '#7c1230', ang: 90
          });
          const t = Layer.createText({
            text: 'PROMO', color: '#ffffff', size: 64, x: 0, y: 96,
            w: S.document.width, align: 'center'
          });
          S.layers.push(r);
          this.app.addLayer(t);
        } else if (k.startsWith('guide')) {
          const o = k[5] === 'V' ? 'v' : 'h';
          const p = o === 'v' ? S.document.width / 2 : S.document.height / 2;
          S.document.guides.push(Layer.createGuide(o, p));
          this.app.commit();
        } else {
          this.app.addLayer(Layer.createShape(k, { x: 80, y: 80 }));
        }
      };
    });

    $('#im').onclick = () => $('#fi').click();
    $('#fi').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      Util.readFileAsDataURL(f).then(d => {
        Util.loadImage(d).then(img => {
          const S = this.state;
          const w = Math.min(S.document.width * 0.8, img.width);
          this.app.addLayer(Layer.createImage(d, {
            w: w, h: w * img.height / img.width, x: 40, y: 40
          }));
        });
      });
    };

    $('#fo').onclick = () => $('#ff').click();
    $('#ff').onchange = e => {
      const f = e.target.files[0];
      if (!f) return;
      Util.readFileAsDataURL(f).then(d => {
        const fontName = f.name.replace(/\.\w+$/, '');
        const S = this.state;
        S.fonts = S.fonts || [];
        S.fonts.push({ n: fontName, d: d });
        const ff = new FontFace(fontName, `url(${d})`);
        ff.load().then(font => {
          document.fonts.add(font);
          const l = S.selectedLayer;
          if (l && l.type === 'text') l.font = fontName;
          this.app.commit();
        }).catch(console.error);
      });
    };
  }

  bindLayersPanel() {
    const ll = document.getElementById('ll');

    ll.onclick = e => {
      const li = e.target.closest('.li');
      if (!li) return;
      const l = this.state.layers[+li.dataset.i];
      const a = e.target.dataset.a;

      if (a === 'vis') { l.vis = !l.vis; }
      else if (a === 'lock') { l.lock = !l.lock; }
      else if (a === 'dup') {
        const c = Layer.clone(l);
        this.state.layers.push(c);
        this.state.selectedLayerId = c.id;
      }
      else if (a === 'del') {
        this.state.layers.splice(+li.dataset.i, 1);
        if (this.state.selectedLayerId === l.id) this.state.selectedLayerId = null;
      }
      else {
        this.state.selectedLayerId = l.id;
      }
      this.app.commit();
    };

    let dragIdx = null;
    ll.ondragstart = e => {
      const li = e.target.closest('.li');
      dragIdx = li ? +li.dataset.i : null;
    };
    ll.ondragover = e => e.preventDefault();
    ll.ondrop = e => {
      const li = e.target.closest('.li');
      if (!li || dragIdx === null) return;
      const [moved] = this.state.layers.splice(dragIdx, 1);
      this.state.layers.splice(+li.dataset.i, 0, moved);
      this.app.commit();
    };
  }

  bindDocumentPanel() {
    document.querySelectorAll('[data-d]').forEach(input => {
      input.oninput = () => {
        const key = input.dataset.d;
        const val = input.type === 'checkbox' ? input.checked :
          (input.type === 'number' || input.type === 'range') ? +input.value : input.value;
        this.state.document[key] = val;
        this.app.commit();
      };
    });

    $('#fmt').onchange = e => {
      const [w, h] = e.target.value.split('x').map(Number);
      this.state.document.width = w;
      this.state.document.height = h;
      this.app.commit();
      this.app.fit();
    };
  }

  bindPropertiesPanel() {
    const pp = document.getElementById('pp');

    pp.addEventListener('input', e => {
      const t = e.target;
      const l = this.state.selectedLayer;
      if (!l || !t.dataset.k) return;

      const val = t.type === 'checkbox' ? t.checked :
        (t.type === 'number' || t.type === 'range') ? +t.value : t.value;

      l[t.dataset.k] = val;

      if (t.dataset.k === 'name') {
        const b = document.querySelector('.li.s b');
        if (b) b.textContent = val;
      }

      this.app.commit();
    });

    pp.addEventListener('change', () => {
      this.app.commit();
    });

    pp.addEventListener('click', e => {
      if (e.target.dataset.x === 'nograd') {
        const l = this.state.selectedLayer;
        if (l) { l.fill2 = ''; this.app.commit(); }
      }
    });
  }

  bindCanvas() {
    const vp = document.getElementById('vp');
    const sb = document.getElementById('sb');

    for (const d of ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w', 'rot']) {
      const h = document.createElement('div');
      h.className = 'h ' + d;
      h.dataset.h = d;
      sb.appendChild(h);
    }

    const pt = e => {
      const r = document.getElementById('art').getBoundingClientRect();
      return { x: (e.clientX - r.left) / this.state.settings.zoom, y: (e.clientY - r.top) / this.state.settings.zoom };
    };

    vp.addEventListener('pointerdown', e => {
      const p0 = pt(e);
      const ug = e.target.closest('.ug');
      const hd = e.target.dataset.h;

      if (ug) {
        const g = this.state.document.guides[+ug.dataset.g];
        const mv = ev => {
          const q = pt(ev);
          g.p = g.o === 'v' ? q.x : q.y;
          this.app.commit();
        };
        const up = () => {
          window.removeEventListener('pointermove', mv);
          window.removeEventListener('pointerup', up);
          const max = g.o === 'v' ? this.state.document.width : this.state.document.height;
          if (g.p < 0 || g.p > max) {
            const idx = this.state.document.guides.indexOf(g);
            if (idx >= 0) this.state.document.guides.splice(idx, 1);
          }
          this.app.commit();
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
        return;
      }

      if (this.state.settings.tool === 'brush' && e.target.closest('#paper')) {
        let l = this.state.selectedLayer;
        if (!l || l.type !== 'brush') {
          l = Layer.createBrush({ w: this.state.document.width, h: this.state.document.height });
          this.state.layers.push(l);
          this.state.selectedLayerId = l.id;
          this.app.commit();
        }
        const canvasEl = document.querySelector(`[data-id="${l.id}"]`);
        if (!(canvasEl instanceof HTMLCanvasElement)) return;
        const x = canvasEl.getContext('2d');
        let last = p0;
        const stroke = (a, b) => {
          x.save();
          x.globalCompositeOperation = this.brush.er ? 'destination-out' : 'source-over';
          x.globalAlpha = this.brush.op;
          x.strokeStyle = x.shadowColor = this.brush.color;
          x.shadowBlur = this.brush.soft;
          x.lineCap = x.lineJoin = 'round';
          x.lineWidth = this.brush.size;
          x.beginPath();
          x.moveTo(a.x, a.y);
          x.lineTo(b.x + 0.01, b.y);
          x.stroke();
          x.restore();
        };
        stroke(p0, p0);
        const mv = ev => {
          const q = pt(ev);
          stroke(last, q);
          last = q;
        };
        const up = () => {
          window.removeEventListener('pointermove', mv);
          window.removeEventListener('pointerup', up);
          l.src = canvasEl.toDataURL();
          this.app.commit();
        };
        window.addEventListener('pointermove', mv);
        window.addEventListener('pointerup', up);
        return;
      }

      const ly = e.target.closest('.ly');
      let layer = hd ? this.state.selectedLayer : ly ? this.state.layers.find(x => x.id === ly.dataset.id) : null;

      if (!layer || (layer.lock && !hd)) {
        if (!e.target.closest('#sb')) {
          this.state.selectedLayerId = null;
          this.app.commit();
        }
        return;
      }

      if (this.state.selectedLayerId !== layer.id) {
        this.state.selectedLayerId = layer.id;
        this.app.commit();
      }

      const original = { ...layer };
      let moved = false;

      const mv = ev => {
        const q = pt(ev);
        const dx = q.x - p0.x;
        const dy = q.y - p0.y;
        moved = true;

        if (!hd) {
          layer.x = original.x + dx;
          layer.y = original.y + dy;
          this.app.snap(layer);
        } else if (hd === 'rot') {
          const cx = original.x + original.w / 2;
          const cy = original.y + original.h / 2;
          let a = Math.atan2(q.y - cy, q.x - cx) * 180 / Math.PI + 90;
          if (ev.shiftKey) a = Math.round(a / 15) * 15;
          layer.rot = Math.round(a);
        } else {
          const a = original.rot * Math.PI / 180;
          const cs = Math.cos(a), sn = Math.sin(a);
          const sx = hd.includes('e') ? 1 : hd.includes('w') ? -1 : 0;
          const sy = hd.includes('s') ? 1 : hd.includes('n') ? -1 : 0;
          const dxl = dx * cs + dy * sn;
          const dyl = -dx * sn + dy * cs;
          let nw = Math.max(10, original.w + sx * dxl);
          let nh = Math.max(10, original.h + sy * dyl);
          if (sx && !sy) nh = original.h;
          if (sy && !sx) nw = original.w;
          if (sx && sy && (ev.shiftKey || layer.type === 'text')) {
            nh = nw * original.h / original.w;
            if (layer.type === 'text') layer.size = Math.max(6, Math.round(original.size * nw / original.w));
          }
          const lx = sx * (nw - original.w) / 2;
          const ly2 = sy * (nh - original.h) / 2;
          const cx = original.x + original.w / 2 + lx * cs - ly2 * sn;
          const cy = original.y + original.h / 2 + lx * sn + ly2 * cs;
          layer.w = nw;
          layer.h = nh;
          layer.x = cx - nw / 2;
          layer.y = cy - nh / 2;
        }
        this.app.commit();
      };

      const up = () => {
        window.removeEventListener('pointermove', mv);
        window.removeEventListener('pointerup', up);
        document.querySelectorAll('.gl').forEach(x => x.remove());
        if (moved) this.app.commit();
      };
      window.addEventListener('pointermove', mv);
      window.addEventListener('pointerup', up);
      e.preventDefault();
    });
  }

  bindKeyboard() {
    window.addEventListener('keydown', e => {
      if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
      const l = this.state.selectedLayer;
      const k = e.key.toLowerCase();

      if ((e.ctrlKey || e.metaKey) && k === 'z') {
        e.preventDefault();
        e.shiftKey ? this.history.redo() : this.history.undo();
      } else if ((e.ctrlKey || e.metaKey) && k === 'y') {
        e.preventDefault();
        this.history.redo();
      } else if ((e.ctrlKey || e.metaKey) && k === 'd' && l) {
        e.preventDefault();
        const c = Layer.clone(l);
        this.state.layers.push(c);
        this.state.selectedLayerId = c.id;
        this.app.commit();
      } else if (l && (k === 'delete' || k === 'backspace')) {
        this.state.layers.splice(this.state.layers.indexOf(l), 1);
        this.state.selectedLayerId = null;
        this.app.commit();
      } else if (l && k.startsWith('arrow')) {
        const d = e.shiftKey ? 10 : 1;
        if (k === 'arrowleft') l.x -= d;
        if (k === 'arrowright') l.x += d;
        if (k === 'arrowup') l.y -= d;
        if (k === 'arrowdown') l.y += d;
        e.preventDefault();
        this.app.commit();
      } else if (k === 'v') {
        document.querySelector('[data-tool=select]').click();
      } else if (k === 'b') {
        document.querySelector('[data-tool=brush]').click();
      }
    });
  }

  bindOCR() {
    $('#ia').onclick = () => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.onchange = e => {
        const f = e.target.files[0];
        if (f) this.ocr.importReference(f);
      };
      input.click();
    };
    $('#oc').onclick = () => this.ocr.detectText();
    $('#rc').onclick = () => this.ocr.reconstruct();
  }

  initAutosave() {
    setInterval(() => {
      try {
        localStorage.setItem(CONFIG.STORAGE_KEY, this.state.toJSON());
      } catch (err) {
        console.warn('Auto-save indisponible:', err);
      }
    }, CONFIG.AUTO_SAVE_INTERVAL);

    try {
      const saved = localStorage.getItem(CONFIG.STORAGE_KEY);
      if (saved) {
        const s = State.fromJSON(saved);
        if (s) this.app.loadState(s);
      }
    } catch (err) {
      console.warn('Restauration auto-save échouée:', err);
    }
  }
}
