// One dot per recorded ballot: filled for yea, hollow for nay. The totals are also in the text.

const NS = 'http://www.w3.org/2000/svg';
const PER_ROW = 24;

export function initBallots(doc) {
  for (const el of doc.querySelectorAll('.ballots')) {
    const yea = Number(el.dataset.yea);
    const total = yea + Number(el.dataset.nay);
    const svg = doc.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', `0 0 ${PER_ROW * 10} ${Math.ceil(total / PER_ROW) * 10}`);
    for (let i = 0; i < total; i++) {
      const dot = doc.createElementNS(NS, 'circle');
      const nay = i >= yea;
      dot.setAttribute('cx', (i % PER_ROW) * 10 + 5);
      dot.setAttribute('cy', Math.floor(i / PER_ROW) * 10 + 5);
      dot.setAttribute('r', nay ? 3.1 : 3);
      dot.setAttribute('fill', nay ? 'none' : '#0d0f12');
      if (nay) dot.setAttribute('stroke', '#0d0f12');
      svg.append(dot);
    }
    el.append(svg);
  }
}
