try {
  new ResizeObserver(() => {
    const g = $('#settings');
    if (g) g.style.bottom = Math.max(14, innerHeight - svg.getBoundingClientRect().bottom + 14) + 'px'
  }).observe(svg)
} catch (e) {}
tabs();
draw();
panel();
