import { vi } from '../i18n/vi';

export interface ChartPoint {
  /** Cơ hội thắng của Trắng, 0 đến 100. */
  white: number;
  mark: 'mistake' | 'blunder' | null;
}

/**
 * Biểu đồ ưu thế: phần sáng là cơ hội thắng của Trắng, phần tối là của Đen.
 * Danh sách nước đi bên cạnh chứa cùng thông tin dạng chữ.
 */
export class AdvantageChart {
  private readonly plot: HTMLElement;
  private readonly area: SVGPolygonElement;
  private readonly known: SVGRectElement;
  private readonly line: SVGPolylineElement;
  private readonly marks: HTMLElement;
  private readonly cursor: HTMLElement;
  private readonly hover: HTMLElement;

  constructor(
    host: HTMLElement,
    private readonly count: number,
    onSelect: (ply: number) => void,
    onHover: (ply: number | null) => void,
  ) {
    const t = vi.review;
    host.innerHTML = `<div class="chart">
      <span class="chart-label chart-label--w">${vi.board.sides.w}</span>
      <span class="chart-label chart-label--b">${vi.board.sides.b}</span>
      <div class="chart-plot" role="img" aria-label="${t.chart}">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <rect class="chart-black" y="0" height="100" width="0"/>
          <polygon class="chart-white"/>
          <polyline class="chart-line"/>
          <line class="chart-middle" x1="0" x2="100" y1="50" y2="50"/>
        </svg>
        <div class="chart-marks"></div>
        <i class="chart-hover" hidden></i>
        <i class="chart-cursor"></i>
      </div>
    </div>`;
    this.plot = host.querySelector('.chart-plot')!;
    this.area = host.querySelector('.chart-white')!;
    this.known = host.querySelector('.chart-black')!;
    this.line = host.querySelector('.chart-line')!;
    this.marks = host.querySelector('.chart-marks')!;
    this.cursor = host.querySelector('.chart-cursor')!;
    this.hover = host.querySelector('.chart-hover')!;

    const plyAt = (event: MouseEvent) => {
      const box = this.plot.getBoundingClientRect();
      const share = (event.clientX - box.left) / box.width;
      return Math.min(count, Math.max(0, Math.round(share * count)));
    };
    this.plot.addEventListener('click', (event) => onSelect(plyAt(event)));
    this.plot.addEventListener('pointermove', (event) => {
      const ply = plyAt(event);
      this.hover.hidden = false;
      this.hover.style.left = `${this.x(ply)}%`;
      onHover(ply);
    });
    this.plot.addEventListener('pointerleave', () => {
      this.hover.hidden = true;
      onHover(null);
    });
  }

  private x(ply: number): number {
    return (ply / this.count) * 100;
  }

  update(points: ChartPoint[]): void {
    const path = points.map(({ white }, ply) => `${this.x(ply)},${100 - white}`).join(' ');
    const end = this.x(Math.max(0, points.length - 1));
    this.line.setAttribute('points', path);
    this.area.setAttribute('points', points.length ? `0,100 ${path} ${end},100` : '');
    this.known.setAttribute('width', String(end));
    this.marks.innerHTML = points
      .map(({ white, mark }, ply) =>
        mark ? `<i class="chart-mark chart-mark--${mark}" style="left:${this.x(ply)}%;top:${100 - white}%"></i>` : '')
      .join('');
  }

  setCurrent(ply: number): void {
    this.cursor.style.left = `${this.x(ply)}%`;
  }
}
