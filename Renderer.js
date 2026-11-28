class Renderer {
  constructor(app) {
    this.app = app;
    this.els = {};
    this.CLIP = {
      triangle: 'polygon(50% 0, 100% 100%, 0 100%)',
      star: 'polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
    };
  }

  css(l) {
    const f = Layer.filterCSS(l);
    return `left:${l.x}px;top:${l.y}px;width:${l.w}px;height:${l.h}px;transform:rotate(${l.rot}deg);opacity:${l.op};mix-blend-mode:${l.blend};filter:${f};display:${l.vis ? 'block' : 'none'}`;
  }

  makeElement(l) {
    let e;
    if (l.type === 'brush') {
      e = document.createElement('canvas');
      e.width = this.app.state.document.width;
      e.height = this.app.state.document.height;
      if (l.src) {
        const img = new Image();
        img.onload = () => {
          const ctx = e.getContext('2d');
          ctx.drawImage(img, 0, 0);
        };
        img.src = l.src;
      }
    } else {
      e = document.createElement('div');
    }
    e.className = 'ly';
    e.dataset.id = l.id;
    return e;
  }

  paint(e, l) {
    let s = this.css(l);
    if (l.type === 'text') {
      e.textContent = l.text;
      s += `;color:${l.color};font:${l.italic ? 'italic' : 'normal'} ${l.bold ? 700 : 400} ${l.size}px/${l.lh} '${l.font}',sans-serif;text-align:${l.align};letter-spacing:${l.ls}px;text-transform:${l.up ? 'uppercase' : 'none'};-webkit-text-stroke:${l.stw}px ${l.stc};paint-order:stroke fill;white-space:pre-wrap;overflow:hidden`;
    } else if (l.type === 'shape') {
      const grad = l.fill2 ? `linear-gradient(${l.ang}deg, ${l.fill}, ${l.fill2})` : l.fill;
      const clip = this.CLIP[l.shape] || 'none';
      const radius = l.shape === 'ellipse' ? '50%' : l.rad + 'px';
      s += `;background:${grad};border:${l.bw}px solid ${l.bc};box-sizing:border-box;border-radius:${radius};clip-path:${clip}`;
    } else if (l.type === 'image') {
      let img = e.firstChild;
      if (!img) {
        img = new Image();
        img.draggable = false;
        e.appendChild(img);
      }
      if (img.getAttribute('src') !== l.src) img.src = l.src;
      img.style.cssText = `width:100%;height:100%;display:block;object-fit:${l.fit}`;
      s += `;clip-path:inset(${l.crT}% ${l.crR}% ${l.crB}% ${l.crL}%);border-radius:${l.rad}px;overflow:hidden`;
    } else {
      s += ';pointer-events:none';
    }
    e.style.cssText = s;
  }

  draw() {
    const S = this.app.state;
    const P = document.getElementById('paper');
    const art = document.getElementById('art');
    const ovl = document.getElementById('ovl');

    const b = S.document.bleed * CONFIG.PX_PER_MM;
    const W = S.document.width + 2 * b;
    const H = S.document.height + 2 * b;

    const gradBg = S.document.gradient
      ? `linear-gradient(${S.document.angle}deg, ${S.document.bg}, ${S.document.bg2})`
      : S.document.bg;
    P.style.cssText = `width:${W}px;height:${H}px;background:${gradBg};transform:scale(${S.settings.zoom});filter:${CONFIG.PROFILES[S.document.profile].filter}`;
    document.getElementById('sz').style.cssText = `width:${W * S.settings.zoom}px;height:${H * S.settings.zoom}px;--iz:${1 / S.settings.zoom}`;

    for (const k of ['art', 'ovl']) {
      document.getElementById(k).style.cssText = `left:${b}px;top:${b}px;width:${S.document.width}px;height:${S.document.height}px`;
    }

    Object.assign(document.getElementById('trim').style, {
      left: b + 'px', top: b + 'px',
      width: S.document.width + 'px', height: S.document.height + 'px'
    });

    const sf = 5 * CONFIG.PX_PER_MM;
    Object.assign(document.getElementById('safe').style, {
      left: b + sf + 'px', top: b + sf + 'px',
      width: S.document.width - 2 * sf + 'px', height: S.document.height - 2 * sf + 'px'
    });

    const ids = new Set(S.layers.map(l => l.id));
    for (const k in this.els) {
      if (!ids.has(k)) { this.els[k].remove(); delete this.els[k]; }
    }

    S.layers.forEach(l => {
      const e = this.els[l.id] || (this.els[l.id] = this.makeElement(l));
      this.paint(e, l);
      if (!e.parentNode) art.appendChild(e);
    });

    ovl.querySelectorAll('.ug').forEach(x => x.remove());
    S.document.guides.forEach((g, i) => {
      const d = document.createElement('div');
      d.className = 'ug ov';
      d.dataset.g = i;
      if (g.o === 'v') {
        d.style.cssText = `left:${g.p}px;top:-999px;width:${2 / S.settings.zoom}px;height:3000px;cursor:ew-resize`;
      } else {
        d.style.cssText = `top:${g.p}px;left:-999px;height:${2 / S.settings.zoom}px;width:3000px;cursor:ns-resize`;
      }
      ovl.appendChild(d);
    });

    const sb = document.getElementById('sb');
    const cur = S.selectedLayer;
    if (cur) {
      sb.style.cssText = `display:block;left:${cur.x}px;top:${cur.y}px;width:${cur.w}px;height:${cur.h}px;transform:rotate(${cur.rot}deg)`;
    } else {
      sb.style.display = 'none';
    }
  }

  async raster(scale = 1) {
    const P = document.getElementById('paper');
    const c = P.cloneNode(true);
    c.querySelectorAll('.ov').forEach(x => x.remove());
    c.style.transform = 'none';
    c.style.filter = 'none';
    c.style.boxShadow = 'none';

    const originalCanvases = P.querySelectorAll('canvas');
    c.querySelectorAll('canvas').forEach((node, i) => {
      const im = new Image();
      im.src = originalCanvases[i]?.toDataURL() || '';
      im.style.cssText = node.style.cssText;
      im.className = node.className;
      node.replaceWith(im);
    });

    const W = parseFloat(P.style.width);
    const H = parseFloat(P.style.height);

    const ff = this.app.state.layers
      .filter(l => l.type === 'text' && l.font)
      .map(l => l.font)
      .filter((v, i, a) => a.indexOf(v) === i)
      .filter(f => !CONFIG.FONTS_SYSTEM.includes(f))
      .map(f => `@font-face{font-family:'${f}';src:url(${f})}`)
      .join('');

    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
        <foreignObject width="100%" height="100%">
          <style>${ff}.ly{position:absolute;transform-origin:50% 50%}#art{position:absolute}#paper{position:relative;overflow:hidden}</style>
          ${new XMLSerializer().serializeToString(c)}
        </foreignObject>
      </svg>`;

    const im = new Image();
    await new Promise((res, rej) => {
      im.onload = res;
      im.onerror = rej;
      im.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
    });

    await Util.waitForFonts();

    const cv = document.createElement('canvas');
    cv.width = W * scale;
    cv.height = H * scale;
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    return cv;
  }
}
