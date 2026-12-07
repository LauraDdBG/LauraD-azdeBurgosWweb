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
const weekStrength = [0, 27, 44, 62, 80, 100];

function comparisonHourColor(day, hour) {
  const size = 100 / scopes.length;
  const stops = scopes.map((area, index) => {
    const count = profiles.get(area.name).weekly[day][hour];
    const band = weekBands.findIndex(entry => count <= entry.limit);
    const color = band
      ? 'color-mix(in srgb, ' + comparisonColors[index] + ' ' + weekStrength[band] + '%, var(--paper))'
      : weekBands[0].color;
    return color + ' ' + index * size + '% ' + (index + 1) * size + '%';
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
  const ink = '#294438', forest = '#345447', moss = '#789674', mint = '#c9d9be';
  const pale = '#e2e8d8', ochre = '#bc953f', skin = '#cf9f7e', light = '#f6efe0';
  const hair = '#47423a', blue = '#76938b';

  function shape(points, fill, width = 0, stroke = ink) {
    c.beginPath();
    points.forEach(([x, y], index) => index ? c.lineTo(x, y) : c.moveTo(x, y));
    if (fill) {
      c.closePath();
      c.fillStyle = fill;
      c.fill();
    }
    if (width) {
      c.lineWidth = width;
      c.strokeStyle = stroke;
      c.stroke();
    }
  }

  function box(x, y, w, h, r, color, outline) {
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fillStyle = color;
    c.fill();
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = 1.5;
      c.stroke();
    }
  }

  function oval(x, y, w, h, color) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
  }

  function person(x, y, size, shirt, pose = 'stand', lead = false) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    const seated = pose === 'sit';
    if (lead) oval(-6, 9, 6, 10, hair);
    oval(0, 0, 10, 11, hair);
    oval(1.7, 3, 8, 8, skin);
    shape([[-7, -4], [-3, -9], [6, -8], [9, -3], [3, -1], [-1, -3], [-6, 3]], hair);
    oval(5.5, 3, .7, .8, ink);
    shape([[6, 7], [3.8, 7.5]], null, 1, hair);
    box(-3, 9, 6, 6, 2, skin);
    shape([[-8, 13], [7, 13], [10, 36], [-9, 36]], shirt);
    shape([[-5, 35], [seated ? 9 : -6, seated ? 43 : 47], [seated ? 10 : -8, 58]], null, 5, ink);
    shape([[5, 35], [seated ? 17 : 7, seated ? 43 : 47], [seated ? 17 : 9, 58]], null, 5, ink);
    shape([[seated ? 9 : -9, 59], [seated ? 14 : -4, 59]], null, 3, hair);
    shape([[seated ? 17 : 8, 59], [seated ? 21 : 13, 59]], null, 3, hair);
    const leftArm = pose === 'raise' ? [[-6, 17], [-15, 13], [-18, 1]] : [[-6, 17], [-13, 26], [-7, 31]];
    const rightArm = pose === 'raise' ? [[7, 17], [17, 12], [23, 3]]
      : seated ? [[7, 17], [14, 24], [24, 24]] : [[7, 17], [13, 25], [22, 21]];
    shape(leftArm, null, 4, skin);
    shape(rightArm, null, 4, skin);
    c.restore();
  }

  oval(88, 98, 76, 8, pale);
  if (kind === 'study') {
    box(86, 12, 72, 39, 3, forest);
    shape([[93, 26], [116, 26]], null, 2, mint);
    shape([[93, 34], [110, 34]], null, 2, mint);
    shape([[128, 24], [133, 31], [147, 20]], null, 2, mint);
    shape([[96, 51], [96, 62]], null, 2, moss);
    shape([[148, 51], [148, 62]], null, 2, moss);
    box(37, 73, 28, 8, 2, moss);
    shape([[41, 79], [41, 96]], null, 3, ink);
    person(58, 34, 1, forest, 'sit', true);
    shape([[59, 66], [56, 95]], null, 4, ink);
    shape([[113, 66], [116, 95]], null, 4, ink);
    shape([[51, 60], [110, 60], [119, 68], [58, 68]], ochre);
    shape([[71, 58], [83, 55], [93, 59], [82, 63]], light, 1, ink);
    shape([[82, 57], [82, 62]], null, 1, ink);
  } else if (kind === 'work') {
    shape([[108, 27], [108, 95]], null, 3, moss);
    shape([[155, 27], [155, 95]], null, 3, moss);
    shape([[108, 32], [155, 32], [155, 59], [108, 59]], null, 1.5, moss);
    for (let x = 115; x < 155; x += 8) shape([[x, 32], [x, 59]], null, .8, moss);
    for (let y = 39; y < 59; y += 7) shape([[108, y], [155, y]], null, .8, moss);
    person(60, 33, 1.1, blue, 'raise', true);
    oval(87, 21, 12, 12, ochre);
    shape([[78, 16], [84, 18], [88, 24], [89, 32]], null, 1.3, light);
    shape([[84, 18], [89, 14], [96, 15]], null, 1.3, light);
    shape([[88, 24], [94, 24], [98, 21]], null, 1.3, light);
  } else if (kind === 'rest') {
    box(28, 49, 7, 44, 2, ink);
    box(30, 71, 120, 17, 5, moss);
    box(40, 59, 34, 14, 6, mint);
    oval(59, 60, 13, 10, hair);
    oval(64, 62, 10, 7, skin);
    shape([[63, 63], [66, 64], [69, 63]], null, 1, hair);
    box(72, 58, 76, 19, 8, forest);
    shape([[76, 61], [76, 75]], null, 2, mint);
    shape([[37, 86], [37, 96]], null, 5, ink);
    shape([[143, 86], [143, 96]], null, 5, ink);
    oval(130, 23, 12, 12, ochre);
    oval(135, 19, 10, 9, light);
    shape([[146, 34], [146, 41]], null, 1, ochre);
    shape([[143, 37.5], [149, 37.5]], null, 1, ochre);
  } else if (kind === 'play') {
    shape([[28, 23], [148, 23]], null, 1.5, moss);
    for (let x = 29; x < 140; x += 21) {
      shape([[x, 24], [x + 15, 24], [x + 7, 34]], x % 2 ? moss : ochre);
    }
    person(84, 36, .96, forest, 'raise', true);
    person(42, 59, .58, ochre, 'raise');
    person(130, 57, .61, blue, 'raise');
    oval(108, 86, 6, 6, ochre);
    box(60, 89, 8, 8, 2, moss);
    shape([[114, 97], [123, 87], [128, 97]], ochre);
  } else if (kind === 'meeting') {
    person(46, 39, .77, moss, 'sit');
    person(84, 29, .87, forest, 'sit', true);
    person(126, 40, .78, blue, 'sit');
    shape([[37, 70], [132, 70], [141, 81], [46, 81]], ochre);
    shape([[48, 80], [46, 99]], null, 3, ink);
    shape([[133, 80], [135, 99]], null, 3, ink);
    shape([[67, 72], [85, 72], [90, 77], [72, 77]], light);
    shape([[103, 72], [115, 72], [118, 76], [106, 76]], mint);
    box(110, 9, 31, 14, 5, mint);
    shape([[120, 20], [116, 29], [126, 22]], mint);
    for (let x = 119; x <= 133; x += 7) oval(x, 16, 1, 1, forest);
  }
  return canvas;
}

function weekStory(profile, compare = false) {
  const block = section('Cómo cambia mi semana',
    'Sigo mi semana de lunes a domingo. El color de cada tramo indica cuántos mensajes envié ese día y a esa hora. Las ilustraciones muestran mi horario habitual.');
  const key = element('div', null, 'week-key');
  key.append(element('strong', compare ? 'Franjas de arriba abajo' : 'Mensajes propios por hora'),
    ...(compare ? scopes.map((area, index) => legendItem(area.name, comparisonColors[index]))
      : weekBands.map(band => legendItem(band.label, band.color))));
  if (compare) key.append(element('span', 'Más oscuro = más mensajes propios en esa hora.', 'week-key-note'));
  const route = element('ol', null, 'week-route');
  route.setAttribute('aria-label', 'Recorrido de lunes a domingo');
  const checkpoints = [];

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
    const ribbon = element('div', null, 'week-ribbon');
    ribbon.setAttribute('aria-hidden', 'true');
    const ticks = element('div', null, 'week-ticks');
    ticks.setAttribute('role', 'group');
    ticks.setAttribute('aria-label', 'Horas del ' + weekDayNames[day].toLowerCase());
    const detail = element('p', weekDayNames[day] + ' · ' + fmt.format(sum(counts)) + ' mensajes propios', 'week-hour-detail');
    const controls = counts.map((count, hour) => {
      const segment = element('span');
      if (compare) segment.style.backgroundImage = comparisonHourColor(day, hour);
      else segment.style.backgroundColor = weekColor(count);
      segment.style.setProperty('--slot', hour);
      ribbon.append(segment);
      const tick = element('button', null, 'week-tick');
      tick.type = 'button';
      tick.style.setProperty('--at', hour / 24 * 100 + '%');
      tick.tabIndex = hour ? -1 : 0;
      const label = weekTime(hour) + ' · ' + fmt.format(count) + (count === 1 ? ' mensaje propio' : ' mensajes propios');
      tick.setAttribute('aria-label', weekDayNames[day] + ', ' + label);
      function showHour() {
        const breakdown = compare ? ' · ' + scopes.map(area =>
          area.name + ' ' + fmt.format(profiles.get(area.name).weekly[day][hour])).join(' / ') : '';
        detail.textContent = label + breakdown;
      }
      tick.addEventListener('pointerenter', showHour);
      tick.addEventListener('focus', showHour);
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
    [...changes].sort(([a], [b]) => a - b).forEach(([time, description], index) => {
      const mark = element('span', null, 'week-change');
      mark.append(element('span', weekTime(time)));
      mark.style.setProperty('--at', time / 24 * 100 + '%');
      mark.dataset.level = index % 2;
      mark.title = weekTime(time) + ' · ' + description;
      mark.setAttribute('aria-hidden', 'true');
      ruler.append(mark);
    });
    ruler.prepend(ribbon, ticks);

    let curve;
    if (day < 6) {
      curve = element('div', null, 'week-curve');
      curve.setAttribute('aria-hidden', 'true');
      curve.style.setProperty('--curve-start', compare ? '#b7c5aa' : weekColor(counts[23]));
      curve.style.setProperty('--curve-end', compare ? '#b7c5aa' : weekColor(profile.weekly[day + 1][0]));
    }
    if (curve) row.append(curve);
    row.append(badge, heading, activities, ruler, detail);
    route.append(row);
    checkpoints.push({row, ribbon, curve, badge});
  });

  block.append(key, route);
  if (compare) {
    const daily = profile.weekly.map(sum);
    const busiestDay = daily.indexOf(Math.max(...daily));
    block.append(conclusion('El ' + weekDayNames[busiestDay].toLowerCase() + ' reúne el mayor volumen de mensajes propios (' +
      fmt.format(daily[busiestDay]) + '). Selecciona una marca horaria para comparar los cinco ámbitos.'));
  }
  const clamp = value => Math.max(0, Math.min(1, value));
  updateWeek = () => {
    const height = checkpoints[0].row.offsetHeight;
    if (!height) return;
    const distance = (window.innerHeight * .76 - route.getBoundingClientRect().top) / height;
    checkpoints.forEach(({ribbon, curve, badge}, day) => {
      const progress = distance - day;
      ribbon.style.setProperty('--line-progress', (reduceMotion.matches ? 1 : clamp(progress / .68)) * 100 + '%');
      if (curve) curve.style.setProperty('--curve-progress', (reduceMotion.matches ? 1 : clamp((progress - .68) / .32)) * 100 + '%');
      badge.dataset.visible = reduceMotion.matches || distance >= day - .16;
    });
  };
  return block;
}
