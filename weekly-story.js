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
  rest: {asset: 'descansar', title: 'Descansar', alt: 'Una chica durmiendo en la cama'},
  study: {asset: 'universidad', title: 'Universidad', alt: 'Una chica estudiando en clase'},
  work: {asset: 'trabajo', title: 'Trabajo', alt: 'Una entrenadora de voleibol'},
  play: {asset: 'esplai', title: 'Esplai', alt: 'Una chica jugando con niños pequeños'},
  meeting: {asset: 'reunion', title: 'Reunión', alt: 'Una chica con otras personas en una reunión'},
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
  const {alt, asset} = weeklyActivities[kind];
  const image = element('img', null, 'week-illustration');
  image.src = 'ilustraciones/' + asset + '.png';
  image.alt = alt;
  image.width = 528;
  image.height = 352;
  image.decoding = 'async';
  return image;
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
    const scroller = document.scrollingElement;
    const atBottom = scroller.scrollHeight - scroller.clientHeight - scroller.scrollTop <= 2;
    if (reduceMotion.matches || atBottom) distance = total;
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
      fmt.format(daily[busiestDay]) + ').'));
  }
  updateWeek = weeklyTrace(route, checkpoints, profile.weekly);
  return block;
}
