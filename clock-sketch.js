function drawActivityClock(host, totals, peak) {
  function draw(context) {
    context.clearRect(0, 0, 600, 600);
    const max = Math.max(1, totals[peak]);
    const inner = 123;
    const radialScale = (246 ** 2 - inner ** 2) / max;

    totals.forEach((_, hour) => {
      const angle = (hour / 24 - .25) * 2 * Math.PI;
      const start = angle - .108;
      const end = angle + .108;
      let radius = inner;
      for (const area of scopes) {
        const count = profiles.get(area.name).activity[hour];
        if (!count) continue;
        const outer = Math.sqrt(radius ** 2 + count * radialScale);
        context.beginPath();
        context.arc(300, 300, outer, start, end);
        context.arc(300, 300, radius, end, start, true);
        context.closePath();
        context.fillStyle = area.color;
        context.fill();
        radius = outer;
      }
    });
  }

  const fallback = document.createElement('canvas');
  fallback.width = 600;
  fallback.height = 600;
  fallback.setAttribute('aria-hidden', 'true');
  host.prepend(fallback);
  draw(fallback.getContext('2d'));

  if (typeof p5 === 'function') {
    new p5(p => {
      p.setup = () => {
        const canvas = p.createCanvas(600, 600);
        canvas.elt.setAttribute('aria-hidden', 'true');
        p.noLoop();
      };
      p.draw = () => {
        draw(p.drawingContext);
        fallback.remove();
      };
    }, host);
  }
}
