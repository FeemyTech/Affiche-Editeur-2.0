/**
 * AfficheLab Pro - Fabrique de calques
 * Crée et gère les différents types de calques (texte, forme, image, pinceau)
 */
class Layer {
  static uid() {
    return 'ly_' + Math.random().toString(36).substring(2, 11) + Date.now().toString(36);
  }

  // Propriétés communes à tous les calques
  static base(opts = {}) {
    return {
      id: opts.id || Layer.uid(),
      type: opts.type || 'group',
      name: opts.name || 'Calque',
      x: opts.x || 0,
      y: opts.y || 0,
      w: opts.w || 100,
      h: opts.h || 100,
      rot: opts.rot || 0,
      op: opts.op !== undefined ? opts.op : 1,
      vis: opts.vis !== undefined ? opts.vis : true,
      lock: opts.lock || false,
      blend: opts.blend || 'normal',
      blur: opts.blur || 0,
      bri: opts.bri || 100,
      con: opts.con || 100,
      sat: opts.sat || 100,
      hue: opts.hue || 0,
      gray: opts.gray || 0,
      sep: opts.sep || 0,
      inv: opts.inv || 0,
      shOn: opts.shOn || false,
      shx: opts.shx || 4,
      shy: opts.shy || 4,
      shb: opts.shb || 8,
      shc: opts.shc || '#000000',
      ...opts
    };
  }

  static createText(opts = {}) {
    return Layer.base({
      type: 'text',
      name: 'Texte',
      x: 60, y: 60, w: 300, h: 100,
      text: 'Votre texte',
      font: 'Arial',
      size: 56,
      color: '#111111',
      bold: false,
      italic: false,
      align: 'center',
      ls: 0,
      lh: 1.1,
      up: false,
      stw: 0,
      stc: '#ffffff',
      ...opts
    });
  }

  static createShape(shape, opts = {}) {
    const defaults = {
      rect:   { fill: '#14b8e6', fill2: '', ang: 0, bw: 0, bc: '#000000', rad: 0, w: 260, h: 180 },
      ellipse:{ fill: '#ff5a3c', fill2: '', ang: 0, bw: 0, bc: '#000000', rad: 0, w: 260, h: 180 },
      triangle:{fill: '#ff5a3c', fill2: '', ang: 0, bw: 0, bc: '#000000', rad: 0, w: 260, h: 180 },
      star:   { fill: '#ff5a3c', fill2: '', ang: 0, bw: 0, bc: '#000000', rad: 0, w: 260, h: 180 },
      line:   { fill: 'transparent', fill2: '', ang: 0, bw: 2, bc: '#111111', rad: 0, w: 200, h: 6 }
    };
    const d = defaults[shape] || defaults.rect;
    return Layer.base({
      type: 'shape',
      shape: shape,
      name: shape.charAt(0).toUpperCase() + shape.slice(1),
      x: 60, y: 60,
      fill: d.fill, fill2: d.fill2, ang: d.ang,
      bw: d.bw, bc: d.bc, rad: d.rad,
      w: opts.w || d.w, h: opts.h || d.h,
      ...opts
    });
  }

  static createImage(src, opts = {}) {
    return Layer.base({
      type: 'image',
      name: 'Image',
      x: 0, y: 0,
      src: src || '',
      fit: 'cover',
      crT: 0, crR: 0, crB: 0, crL: 0,
      rad: 0,
      w: 400, h: 300,
      ...opts
    });
  }

  static createBrush(opts = {}) {
    return Layer.base({
      type: 'brush',
      name: 'Peinture',
      x: 0, y: 0,
      src: '',
      w: opts.w || 794, h: opts.h || 1123,
      ...opts
    });
  }

  static createGuide(orientation, position) {
    return {
      id: Layer.uid(),
      type: 'guide',
      o: orientation,
      p: position
    };
  }

  static clone(layer) {
    const c = { ...layer };
    c.id = Layer.uid();
    c.name = (c.name || 'Calque') + ' copie';
    c.x = (c.x || 0) + 20;
    c.y = (c.y || 0) + 20;
    return c;
  }

  static filterCSS(l) {
    let f = `blur(${l.blur}px) brightness(${l.bri}%) contrast(${l.con}%) saturate(${l.sat}%) hue-rotate(${l.hue}deg) grayscale(${l.gray}%) sepia(${l.sep}%) invert(${l.inv}%)`;
    if (l.shOn) {
      f += ` drop-shadow(${l.shx}px ${l.shy}px ${l.shb}px ${l.shc})`;
    }
    return f;
  }

  static clipPath(shape) {
    const paths = {
      triangle: 'polygon(50% 0, 100% 100%, 0 100%)',
      star: 'polygon(50% 0, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
    };
    return paths[shape] || 'none';
  }
}
