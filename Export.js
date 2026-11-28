class ExportManager {
  constructor(app) {
    this.app = app;
    this.renderer = app.renderer;
  }

  static download(dataUrl, filename) {
    const a = document.createElement('a');
    a.href = dataUrl;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  }

  get scale() {
    return this.app.state.settings.dpi / 96;
  }

  async exportPNG() {
    try {
      const cv = await this.renderer.raster(this.scale);
      ExportManager.download(cv.toDataURL('image/png'), 'affiche.png');
    } catch (err) {
      alert('Erreur export PNG : ' + err.message);
      console.error(err);
    }
  }

  async exportPDF() {
    try {
      const cv = await this.renderer.raster(this.scale);
      const S = this.app.state;
      const b = S.document.bleed;
      const m = S.document.marks ? b + 9 : 0;
      const w = S.document.width / CONFIG.PX_PER_MM + 2 * b;
      const h = S.document.height / CONFIG.PX_PER_MM + 2 * b;
      const pw = w + 2 * m;
      const ph = h + 2 * m;

      const { jsPDF } = window.jspdf;
      const pdf = new jsPDF({ unit: 'mm', format: [pw, ph], orientation: pw > ph ? 'l' : 'p' });
      pdf.addImage(cv.toDataURL('image/jpeg', 0.95), 'JPEG', m, m, w, h);

      if (m) {
        pdf.setLineWidth(0.15);
        const x0 = m + b, x1 = m + b + S.document.width / CONFIG.PX_PER_MM;
        const y0 = m + b, y1 = m + b + S.document.height / CONFIG.PX_PER_MM;
        for (const [x, sx] of [[x0, -1], [x1, 1]]) {
          for (const [y, sy] of [[y0, -1], [y1, 1]]) {
            pdf.line(x + sx * (b + 1), y, x + sx * (b + 7), y);
            pdf.line(x, y + sy * (b + 1), x, y + sy * (b + 7));
          }
        }
      }

      pdf.save('affiche.pdf');
    } catch (err) {
      alert('Erreur export PDF : ' + err.message);
      console.error(err);
    }
  }

  async exportSVG() {
    try {
      const cv = await this.renderer.raster(1);
      const S = this.app.state;
      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${S.document.width}" height="${S.document.height}">
          <image href="${cv.toDataURL('image/png')}" width="100%" height="100%"/>
        </svg>`;
      ExportManager.download('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg), 'affiche.svg');
    } catch (err) {
      alert('Erreur export SVG : ' + err.message);
      console.error(err);
    }
  }

  async exportCMYK() {
    try {
      const cv = await this.renderer.raster(Math.min(this.scale, 1.6));
      const ctx = cv.getContext('2d');
      const data = ctx.getImageData(0, 0, cv.width, cv.height).data;
      const n = cv.width * cv.height;
      const channels = [0, 1, 2, 3].map(() => new ImageData(cv.width, cv.height));

      for (let i = 0; i < n; i++) {
        const r = data[i * 4] / 255;
        const g = data[i * 4 + 1] / 255;
        const b = data[i * 4 + 2] / 255;
        const k = 1 - Math.max(r, g, b);
        const c = k >= 1 ? [0, 0, 0] : [
          (1 - r - k) / (1 - k),
          (1 - g - k) / (1 - k),
          (1 - b - k) / (1 - k)
        ];
        [c[0], c[1], c[2], k].forEach((val, j) => {
          const q = channels[j].data;
          const t = 255 - Math.round(val * 255);
          q[i * 4] = q[i * 4 + 1] = q[i * 4 + 2] = t;
          q[i * 4 + 3] = 255;
        });
      }

      const names = ['C', 'M', 'J', 'N'];
      names.forEach((nm, j) => {
        ctx.putImageData(channels[j], 0, 0);
        ExportManager.download(cv.toDataURL('image/png'), `separation-${nm}.png`);
      });
    } catch (err) {
      alert('Erreur export CMJN : ' + err.message);
      console.error(err);
    }
  }

  exportProject() {
    const data = this.app.state.toJSON();
    const blob = new Blob([data], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    ExportManager.download(url, 'affiche-projet.json');
    URL.revokeObjectURL(url);
  }
}
