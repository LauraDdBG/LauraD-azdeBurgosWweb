const weekDayNames = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const weekBands = [
  {limit: 0, label: '0', color: '#e8dfcd'},
  {limit: 5, label: '1–5', color: '#d8e4d0'},
  {limit: 15, label: '6–15', color: '#acbf9f'},
  {limit: 30, label: '16–30', color: '#759772'},
  {limit: 60, label: '31–60', color: '#537957'},
  {limit: Infinity, label: '61 o más', color: '#345447'},
];

const weeklyActivities = {
  rest: {title: 'Descansar', alt: 'Una chica durmiendo en la cama'},
  study: {title: 'Universidad', alt: 'Una chica estudiando en clase'},
  work: {title: 'Trabajo', alt: 'Una entrenadora de voleibol'},
  play: {title: 'Esplai', alt: 'Una chica jugando con niños pequeños'},
  meeting: {title: 'Reunión', alt: 'Una chica con otras personas en una reunión'},
};

const weeklySchedule = [
  [['study', 9, 13], ['work', 14.5, 16]],
  [['study', 9, 13], ['work', 14.5, 21]],
  [['study', 9, 13], ['work', 14.5, 16], ['meeting', 18, 21]],
  [['study', 9, 13], ['work', 14.5, 21]],
  [['study', 9, 13], ['work', 16.5, 18]],
  [['play', 11, 21]],
  [],
].map(day => [['rest', 0, 8], ...day]);

const weekTime = time => two(Math.floor(time)) + (time % 1 ? ':30' : ':00');
const weekColor = count => weekBands.find(band => count <= band.limit).color;

function comparisonHourColor(day, hour) {
  const size = 100 / scopes.length;
  const stops = scopes.flatMap((area, index) => {
    const start = index * size;
    const end = (index + 1) * size;
    const color = weekColor(profiles.get(area.name).weekly[day][hour]);
    return index === 0 ? [color + ' 0% ' + end + '%']
      : ['var(--paper) ' + start + '% ' + (start + 2) + '%', color + ' ' + (start + 2) + '% ' + end + '%'];
  });
  return 'linear-gradient(to bottom, ' + stops.join(', ') + ')';
}
let updateWeek;

function activityImage(kind) {
  const canvas = element('canvas', null, 'week-illustration');
  canvas.width = 352;
  canvas.height = 224;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', weeklyActivities[kind].alt);
  const c = canvas.getContext('2d');
  if (!c) return canvas;
  c.scale(2, 2);
  c.lineCap = 'round';
  c.lineJoin = 'round';

  const ink = '#171a18';
  const green = '#345447';
  const paper = '#fffaf0';

  function stroke(path, color = ink, width = 2.05) {
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke(new Path2D(path));
  }

  function fill(path, color, outline = true) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
    if (outline) stroke(path);
  }

  function oval(x, y, rx, ry, color, outline = false) {
    c.beginPath();
    c.ellipse(x, y, rx, ry, 0, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
    if (outline) {
      c.strokeStyle = ink;
      c.lineWidth = 2.1;
      c.stroke();
    }
  }

  function figure(x, y, size, hair = 'bun', mirrored = false) {
    c.save();
    c.translate(x, y);
    c.scale(mirrored ? -size : size, size);
    if (hair === 'bun') oval(-12, -9, 8, 8, ink);
    if (hair === 'pony') {
      fill('M-8 -8C-23 -17 -28 -7 -28 6C-25 9 -20 9 -17 6C-18 -1 -14 -5 -8 -4Z', ink, false);
    }
    fill('M-10 14C-29 17 -38 34 -39 50Q-41 58 -33 60Q-9 64 20 60Q27 59 27 51L29 37C27 26 21 20 10 16L7 9Z', paper);
    fill('M-10 -10C0 -17 12 -11 14 -1L15 5L12 7Q11 15 3 15L5 20Q-2 23 -10 18L-9 12Q-15 6 -14 -1Z', paper);
    fill('M-15 3C-24 -9 -12 -18 1 -16Q12 -15 14 -7C6 -11 4 -7 0 -2Q-4 3 -8 3Q-12 0 -12 7L-9 12Q-14 9 -15 3Z', ink, false);
    stroke('M9 0q1 2 0 3M5 10q3 2 6 0', ink, 1.15);
    oval(4.5, 1.4, .75, .9, ink);
    stroke('M-22 35q-4 9 -3 15M18 29q3 4 4 8', ink, 1.6);
    c.restore();
  }

  if (kind === 'study') {
    figure(66, 36, 1.12, 'bun');
    fill('M101 12H157Q161 12 161 17V51Q161 55 157 55H101Q97 55 97 51V17Q97 12 101 12Z', paper);
    stroke('M108 25h23m-23 10h13m15 -2 5 5 11 -14', green, 2.6);
    fill('M74 80Q86 73 97 78Q108 73 124 76L132 92Q113 90 98 97Q86 92 70 95Z', green);
    stroke('M97 80v14m-17 -11 11 1m13 -1 13 -2', paper, 1.7);
    fill('M43 69C42 76 43 84 54 87L78 86Q84 86 84 82L78 78L61 78L57 70', paper);
    stroke('M77 81q3 1 5 -1m-2 -2 9 -12', ink, 1.65);
    fill('M146 61q8 0 8 8q0 7 -8 7h-5V61Z', green, false);
    stroke('M154 64q7 -1 4 5q-1 3 -5 2', green, 1.5);
    stroke('M19 97h135');
  } else if (kind === 'work') {
    figure(68, 34, 1.08, 'pony');
    fill('M47 61Q37 60 33 53L28 38Q21 36 22 30L23 24Q25 23 27 28L30 26Q33 28 34 36L41 49L52 52', paper);
    fill('M87 64Q102 61 108 49L113 41Q113 35 118 35L122 37Q124 41 119 45L114 58Q104 71 91 74', paper);
    oval(126, 28, 17, 17, green, true);
    stroke('M113 20Q126 20 130 44M121 23Q129 12 137 16M127 31Q136 33 142 28', paper, 1.55);
    stroke('M25 14l-3 -5m10 3V6m5 9 4 -5', green, 2.2);
    stroke('M30 98h111m2 -39v39m19 -39v39m-19 -34h19m-19 8h19m-19 8h19', ink, 1.5);
    stroke('M108 18l-5 -3m8 -2 -1 -5', green, 1.7);
  } else if (kind === 'rest') {
    fill('M20 53Q25 50 30 55V88H155V96H20Z', paper);
    fill('M23 74Q23 63 48 61Q65 62 68 75Z', paper);
    fill('M54 72C40 70 38 55 45 49C54 41 68 46 72 56L75 59Q73 68 65 70Z', paper);
    fill('M40 58C35 49 43 42 51 42Q63 43 68 47L59 49L54 57Q45 57 43 64Z', ink, false);
    oval(35, 54, 6, 6, ink);
    stroke('M61 58q3 3 6 0m-5 7 4 1', ink, 1.2);
    fill('M69 70C78 56 94 55 107 57Q119 58 132 65Q148 66 155 79V88H63Z', green);
    stroke('M79 67Q75 77 76 84M99 62q19 0 31 7', paper, 1.6);
    stroke('M24 96v5m125 -5v5');
    fill('M119 14Q107 25 120 33Q132 38 138 25Q127 28 124 22Q122 17 124 12Z', green, false);
    stroke('M148 17v9m-4.5 -4.5h9', green, 1.65);
  } else if (kind === 'play') {
    figure(119, 60, .65, 'short', true);
    figure(66, 33, 1.03, 'pony');
    figure(37, 68, .59, 'bun');
    fill('M85 62H98C95 55 108 54 108 62H119V73C128 69 130 83 119 83V93H108C110 84 97 84 98 93H85Z', green);
    fill('M60 66Q57 69 60 74L77 78Q86 79 90 71Q90 68 87 69L78 72L67 65', paper);
    stroke('M115 36l4 -7m4 11 7 -2m-13 -6v-8', green, 1.7);
    stroke('M82 71q4 1 7 -2m-5 5q4 1 7 -2', ink, 1.15);
  } else if (kind === 'meeting') {
    figure(47, 43, .76, 'short');
    figure(91, 36, .86, 'bun');
    figure(135, 44, .75, 'pony', true);
    fill('M26 83Q55 74 87 76Q125 75 153 85L145 100H31Z', paper);
    fill('M71 83L94 81L104 92L80 96Z', green);
    stroke('M82 88l11 -1m-8 4 11 -1', paper, 1.25);
    stroke('M46 89l13 -2m62 1 11 3');
    stroke('M47 70q7 1 13 5m72 -5q-4 0 -7 5', ink, 1.4);
    fill('M109 9Q109 5 114 5H144Q151 5 151 11V19Q151 25 144 25H128L120 31L121 25H114Q109 25 109 20Z', green, false);
    for (let x = 119; x <= 141; x += 11) oval(x, 15, 1.45, 1.45, paper);
  }
  return canvas;
}

function weekSvg(tag, attributes = {}) {
  const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const [name, value] of Object.entries(attributes)) node.setAttribute(name, value);
  return node;
}

function weeklyTrace(route, rows, weekly) {
  const svg = weekSvg('svg', {class: 'week-trace', 'aria-hidden': 'true', focusable: 'false'});
  const defs = weekSvg('defs');
  const mask = weekSvg('mask', {id: 'week-trace-mask', maskUnits: 'userSpaceOnUse'});
  const pen = weekSvg('path', {
    class: 'week-trace-pen', pathLength: 1, fill: 'none', stroke: 'white',
    'stroke-dasharray': '1 1', 'stroke-dashoffset': 1,
  });
  const paint = weekSvg('g', {mask: 'url(#week-trace-mask)'});
  const turns = weekSvg('g');
  const gradients = rows.slice(1).map((_, index) => {
    const id = 'week-turn-' + index;
    const gradient = weekSvg('linearGradient', {id, x1: 0, x2: 0, y1: 0, y2: '100%'});
    const start = weekSvg('stop', {'stop-color': weekColor(weekly[index][23])});
    const end = weekSvg('stop', {'stop-color': weekColor(weekly[index + 1][0])});
    const fill = weekSvg('rect', {fill: 'url(#' + id + ')'});
    gradient.append(start, end);
    defs.append(gradient);
    turns.append(fill);
    return {start, end, fill};
  });
  mask.append(pen);
  defs.append(mask);
  paint.append(turns, ...rows.map(({layer}) => layer));
  svg.append(defs, paint);
  route.before(svg);

  let width, height, geometry, distance, total;
  const clamp = value => Math.max(0, Math.min(1, value));

  function layout(routeBox) {
    width = routeBox.width;
    height = routeBox.height;
    const sizes = rows.map(({ruler}) => ruler.getBoundingClientRect());
    const badgeBoxes = rows.map(({badge}) => badge.getBoundingClientRect());
    const left = sizes[0].left - routeBox.left;
    const right = sizes[0].right - routeBox.left;
    const thickness = sizes[0].height;
    const ys = sizes.map(size => size.top - routeBox.top + thickness / 2);
    const outer = badgeBoxes.map(box => box.left - routeBox.left + box.width / 2);
    const rowLength = right - left;
    const meter = weekSvg('path');
    svg.setAttribute('viewBox', '0 0 ' + width + ' ' + height);
    mask.setAttribute('x', 0);
    mask.setAttribute('y', 0);
    mask.setAttribute('width', width);
    mask.setAttribute('height', height);
    pen.setAttribute('stroke-width', thickness);

    let pathData = 'M ' + left + ' ' + ys[0];
    total = 0;
    geometry = [];
    rows.forEach(({layer}, day) => {
      const reverse = day % 2;
      const end = reverse ? left : right;
      const y = ys[day];
      const next = ys[day + 1];
      layer.setAttribute('x', left);
      layer.setAttribute('y', y - thickness / 2);
      layer.setAttribute('width', rowLength);
      layer.setAttribute('height', thickness);
      pathData += ' H ' + end;
      const part = {start: total, rowLength, y, next};
      total += rowLength;
      geometry.push(part);
      if (next === undefined) return;
      const {start, end: endStop, fill} = gradients[day];
      const turnHeight = next - y + thickness;
      start.setAttribute('offset', thickness / turnHeight);
      endStop.setAttribute('offset', 1 - thickness / turnHeight);
      fill.setAttribute('x', reverse ? 0 : right - 1);
      fill.setAttribute('y', y - thickness / 2);
      fill.setAttribute('width', reverse ? left + 1 : width - right + 1);
      fill.setAttribute('height', turnHeight);

      const middle = (y + next) / 2;
      const x = outer[day + 1];
      const bend = (next - y) * .28;
      const middleX = end + (x - end) * .65;
      const curve = ' C ' + middleX + ' ' + y + ', ' + x + ' ' + (middle - bend) + ', ' + x + ' ' + middle +
        ' C ' + x + ' ' + (middle + bend) + ', ' + middleX + ' ' + next + ', ' + end + ' ' + next;
      meter.setAttribute('d', 'M ' + end + ' ' + y + curve);
      part.curveLength = meter.getTotalLength();
      part.badgeAt = total + part.curveLength / 2;
      total += part.curveLength;
      pathData += curve;
    });
    pen.setAttribute('d', pathData);
  }

  return () => {
    const bounds = route.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    if (bounds.width !== width || bounds.height !== height) layout(bounds);
    const focusY = window.innerHeight * .64 - bounds.top;
    distance = 0;
    for (const part of geometry) {
      const revealStart = part.y - 65;
      if (focusY < revealStart) break;
      const revealEnd = part.next ?? part.y + 48;
      const progress = clamp((focusY - revealStart) / (revealEnd - revealStart - (part.next ? 65 : 0)));
      const span = part.rowLength + (part.curveLength ?? 0);
      distance = part.start + progress * span;
      if (progress < 1) break;
    }
    if (reduceMotion.matches) distance = total;
    pen.style.strokeDashoffset = 1 - distance / total;
    rows.forEach(({badge}, day) => {
      const threshold = day ? geometry[day - 1].badgeAt : 1;
      badge.dataset.visible = distance >= threshold;
    });
  };
}

function weekStory(profile, compare = false) {
  const block = section('Cómo cambia mi semana',
    'Sigo mi semana de lunes a domingo. El color de cada tramo indica cuántos mensajes envié ese día y a esa hora. Las ilustraciones muestran mi horario habitual.');
  const key = element('div', null, 'week-key');
  key.append(element('strong', 'Mensajes propios por hora'), ...weekBands.map(band => legendItem(band.label, band.color)));
  if (compare) key.append(element('span', 'Consulta una hora para ver Trabajo, Universidad, Familia, Voluntariado y Amistades, de arriba abajo.', 'week-key-note'));
  const route = element('ol', null, 'week-route');
  route.setAttribute('aria-label', 'Recorrido de lunes a domingo');
  const checkpoints = [];
  let clearActiveHour;

  profile.weekly.forEach((counts, day) => {
    const row = element('li', null, day % 2 ? 'week-day week-return' : 'week-day');
    const heading = element('h3', weekDayNames[day], 'week-day-title');
    const badge = element('span', days[day], 'week-day-badge');
    badge.setAttribute('aria-hidden', 'true');
    const activities = element('div', null, 'week-activities');
    activities.style.setProperty('--activities', weeklySchedule[day].length);
    const changes = new Map();
    for (const [kind, start, end] of weeklySchedule[day]) {
      const activity = weeklyActivities[kind];
      const card = element('figure', null, 'week-activity');
      card.style.setProperty('--midpoint', (start + end) / 48 * 100 + '%');
      const caption = element('figcaption');
      caption.append(element('strong', activity.title), element('span', weekTime(start) + '–' + weekTime(end)));
      card.append(activityImage(kind), caption);
      activities.append(card);
      changes.set(start, activity.title + ' empieza');
      changes.set(end, activity.title + ' termina');
    }

    const ruler = element('div', null, 'week-ruler');
    const layer = weekSvg('foreignObject', {class: day % 2 ? 'week-return' : ''});
    const ribbon = element('div', null, 'week-ribbon');
    layer.append(ribbon);
    const ticks = element('div', null, 'week-ticks');
    ticks.setAttribute('role', 'group');
    ticks.setAttribute('aria-label', 'Horas del ' + weekDayNames[day].toLowerCase());
    const dailyTotal = weekDayNames[day] + ' · ' + fmt.format(sum(counts)) + ' mensajes propios';
    const detail = element('p', dailyTotal, 'week-hour-detail');
    const controls = counts.map((count, hour) => {
      const segment = element('span');
      segment.style.backgroundColor = weekColor(count);
      segment.style.setProperty('--slot', hour);
      ribbon.append(segment);
      const tick = element('button', null, 'week-tick');
      tick.type = 'button';
      tick.style.setProperty('--at', hour / 24 * 100 + '%');
      tick.tabIndex = hour ? -1 : 0;
      const label = weekTime(hour) + ' · ' + fmt.format(count) + (count === 1 ? ' mensaje propio' : ' mensajes propios');
      tick.setAttribute('aria-label', weekDayNames[day] + ', ' + label);
      function showHour() {
        if (clearActiveHour !== resetHour) clearActiveHour?.();
        clearActiveHour = resetHour;
        const breakdown = compare ? ' · ' + scopes.map(area =>
          area.name + ' ' + fmt.format(profiles.get(area.name).weekly[day][hour])).join(' / ') : '';
        if (compare) segment.style.backgroundImage = comparisonHourColor(day, hour);
        detail.textContent = label + breakdown;
      }
      function resetHour() {
        if (clearActiveHour !== resetHour) return;
        clearActiveHour = undefined;
        segment.style.removeProperty('background-image');
        detail.textContent = dailyTotal;
      }
      tick.addEventListener('pointerenter', showHour);
      tick.addEventListener('pointerleave', resetHour);
      tick.addEventListener('focus', showHour);
      tick.addEventListener('blur', resetHour);
      tick.addEventListener('click', () => {
        ticks.querySelector('[tabindex="0"]').tabIndex = -1;
        tick.tabIndex = 0;
        showHour();
      });
      tick.addEventListener('keydown', event => {
        const direction = day % 2 ? -1 : 1;
        const movement = {ArrowLeft: -direction, ArrowRight: direction};
        const target = event.key === 'Home' ? 0 : event.key === 'End' ? 23 : hour + movement[event.key];
        if (!Number.isInteger(target)) return;
        event.preventDefault();
        const next = controls[Math.max(0, Math.min(23, target))];
        ticks.querySelector('[tabindex="0"]').tabIndex = -1;
        next.tabIndex = 0;
        next.focus({preventScroll: true});
      });
      ticks.append(tick);
      return tick;
    });
    [...changes].sort(([a], [b]) => a - b).forEach(([time, description]) => {
      const mark = element('span', null, 'week-change');
      mark.append(element('span', weekTime(time)));
      mark.style.setProperty('--at', time / 24 * 100 + '%');
      mark.title = weekTime(time) + ' · ' + description;
      mark.setAttribute('aria-hidden', 'true');
      ruler.append(mark);
    });
    ruler.prepend(ticks);
    row.append(badge, heading, activities, ruler, detail);
    route.append(row);
    checkpoints.push({ruler, badge, layer});
  });

  const graphic = element('div', null, 'week-graphic');
  graphic.append(route);
  block.append(key, graphic);
  if (compare) {
    const daily = profile.weekly.map(sum);
    const busiestDay = daily.indexOf(Math.max(...daily));
    block.append(conclusion('El ' + weekDayNames[busiestDay].toLowerCase() + ' reúne el mayor volumen de mensajes propios (' +
      fmt.format(daily[busiestDay]) + '). Selecciona una marca horaria para comparar los cinco ámbitos.'));
  }
  updateWeek = weeklyTrace(route, checkpoints, profile.weekly);
  return block;
}
