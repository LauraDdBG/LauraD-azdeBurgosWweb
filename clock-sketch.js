function drawActivityClock(host, totals, peak) {
  function draw(context) {
    context.clearRect(0, 0, 600, 600);
    const max = Math.max(1, totals[peak]);
    const inner = 123;
    const radialScale = (246 ** 2 - inner ** 2) / max;
    const point = (r, angle) => [300 + r * Math.cos(angle), 300 + r * Math.sin(angle)];

    for (const fraction of [.25, .5, .75, 1]) {
      context.beginPath();
      context.arc(300, 300, Math.sqrt(inner ** 2 + fraction * max * radialScale), 0, 2 * Math.PI);
      context.strokeStyle = '#34544738';
      context.stroke();
    }

    totals.forEach((total, hour) => {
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
      context.fillStyle = '#345447';
      const [x, y] = point(274, angle);
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.font = hour === peak ? '700 14px "Mona Sans", sans-serif' : '400 14px "Mona Sans", sans-serif';
      context.letterSpacing = '-0.28px';
      context.fillText(two(hour), x, y);
      if (hour === peak && total) {
        context.beginPath();
        context.arc(300, 300, radius + 8, start, end);
        context.strokeStyle = '#345447';
        context.lineWidth = 2;
        context.stroke();
        context.lineWidth = 1;
      }
    });
  }

  let visibleContext;
  const fallback = document.createElement('canvas');
  fallback.width = 600;
  fallback.height = 600;
  fallback.setAttribute('aria-hidden', 'true');
  host.prepend(fallback);
  visibleContext = fallback.getContext('2d');
  draw(visibleContext);
  document.fonts?.ready.then(() => draw(visibleContext));

  if (typeof p5 === 'function') {
    new p5(p => {
      p.setup = () => {
        const canvas = p.createCanvas(600, 600);
        canvas.elt.setAttribute('aria-hidden', 'true');
        p.noLoop();
      };
      p.draw = () => {
        visibleContext = p.drawingContext;
        draw(visibleContext);
        fallback.remove();
      };
    }, host);
  }
}
