// The sheet shown while a project has no figure yet: a blank A3 page.
// It is also the smallest example of the figure interface described in ../ui/figures.js.

const SVG_NS = 'http://www.w3.org/2000/svg';

export default function render() {
  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('viewBox', '0 0 297 420'); // millimetres of an A3 portrait sheet
  return svg;
}
