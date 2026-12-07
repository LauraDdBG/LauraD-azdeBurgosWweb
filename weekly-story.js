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
  const ink = '#192326', forest = '#0b9b81', moss = '#ec6f59', mint = '#d6ece6';
  const ochre = '#ffc732', skin = '#fff9ed', light = '#fffdf7';
  const blue = '#49b4dc';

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

  function oval(x, y, w, h, color, outline) {
    c.beginPath();
    c.ellipse(x, y, w, h, 0, 0, 2 * Math.PI);
    c.fillStyle = color;
    c.fill();
    if (outline) {
      c.strokeStyle = outline;
      c.lineWidth = 1.45;
      c.stroke();
    }
  }

  function person(x, y, size, accent, pose = 'stand', lead = false) {
    c.save();
    c.translate(x, y);
    c.scale(size, size);
    const seated = pose === 'sit';
    if (lead) {
      c.beginPath();
      c.moveTo(-6, -8);
      c.bezierCurveTo(-20, -14, -25, -5, -24, 12);
      c.bezierCurveTo(-19, 12, -16, 11, -11, 8);
      c.bezierCurveTo(-14, 1, -9, -3, -6, -3);
      c.fillStyle = ink;
      c.fill();
    }
    const trousers = seated
      ? [[-7, 33], [8, 33], [22, 42], [18, 58], [11, 58], [13, 46], [4, 45], [5, 58], [-2, 58], [-4, 43]]
      : [[-8, 32], [8, 32], [9, 44], [13, 57], [6, 59], [1, 45], [-3, 58], [-10, 58], [-7, 43]];
    shape(trousers, ink, 1.3);
    const foot = seated ? 12 : 7;
    shape([[foot, 57], [foot + 6, 57], [foot + 9, 60], [foot, 60]], light, 1.25);
    shape([[-9, 57], [-3, 57], [0, 60], [-9, 60]], light, 1.25);

    const leftArm = pose === 'raise' ? [[-7, 17], [-16, 12], [-19, 1]] : [[-7, 17], [-13, 26], [-6, 30]];
    const rightArm = pose === 'raise' ? [[7, 17], [17, 13], [22, 4]]
      : seated ? [[7, 17], [14, 24], [24, 24]] : [[7, 17], [13, 25], [22, 21]];
    for (const arm of [leftArm, rightArm]) {
      shape(arm, null, 8, ink);
      shape(arm, null, 5.2, light);
      const [handX, handY] = arm.at(-1);
      oval(handX, handY, 2.8, 2.7, skin, ink);
    }
    shape([[-8, 13], [-3, 11], [5, 11], [9, 14], [9, 34], [2, 36], [-8, 34]], light, 1.6);
    box(-3, 6, 6, 8, 1, skin, ink);
    shape([[-4, 12], [0, 16], [6, 12], [4, 19], [0, 16], [-2, 19]], light, 1.1);
    shape([[0, 16], [3, 17], [5, 26], [2, 29], [-.3, 25]], accent, .9);
    oval(0, 0, 10.1, 11.6, skin, ink);
    shape([[-10, 1], [-10, -6], [-6, -10], [0, -12], [6, -10], [10, -6], [10, -3],
      [5, -4], [1, -8], [-3, -3], [-7, -1], [-7, 3]], ink, 1);
    oval(-7, 3.2, 2.1, 2.5, skin, ink);
    oval(1.6, 1.8, .8, 1.1, ink);
    oval(6, 1.4, .75, 1, ink);
    shape([[5, 3], [6, 4.7], [4.6, 5]], null, .8);
    shape([[1.5, 7], [3.7, 8.3], [6, 7.1]], null, 1);
    c.restore();
  }

  shape([[15, 99], [160, 99]], null, 1.5);
  if (kind === 'study') {
    box(86, 12, 72, 39, 3, blue, ink);
    shape([[93, 26], [116, 26]], null, 2, mint);
    shape([[93, 34], [110, 34]], null, 2, mint);
    shape([[128, 24], [133, 31], [147, 20]], null, 2, mint);
    shape([[96, 51], [96, 62]], null, 2, moss);
    shape([[148, 51], [148, 62]], null, 2, moss);
    box(37, 73, 28, 8, 2, forest, ink);
    shape([[41, 79], [41, 96]], null, 3, ink);
    person(58, 34, 1, forest, 'sit', true);
    shape([[59, 66], [56, 95]], null, 4, ink);
    shape([[113, 66], [116, 95]], null, 4, ink);
    shape([[51, 60], [110, 60], [119, 68], [58, 68]], ochre, 1.6);
    shape([[71, 58], [83, 55], [93, 59], [82, 63]], light, 1, ink);
    shape([[82, 57], [82, 62]], null, 1, ink);
  } else if (kind === 'work') {
    shape([[108, 27], [108, 95]], null, 3, moss);
    shape([[155, 27], [155, 95]], null, 3, moss);
    shape([[108, 32], [155, 32], [155, 59], [108, 59]], null, 1.5, ink);
    for (let x = 115; x < 155; x += 8) shape([[x, 32], [x, 59]], null, .8, ink);
    for (let y = 39; y < 59; y += 7) shape([[108, y], [155, y]], null, .8, ink);
    person(60, 33, 1.1, blue, 'raise', true);
    oval(87, 21, 12, 12, ochre, ink);
    shape([[78, 16], [84, 18], [88, 24], [89, 32]], null, 1.3, light);
    shape([[84, 18], [89, 14], [96, 15]], null, 1.3, light);
    shape([[88, 24], [94, 24], [98, 21]], null, 1.3, light);
  } else if (kind === 'rest') {
    box(28, 49, 7, 44, 2, ink);
    box(30, 71, 120, 17, 5, light, ink);
    box(40, 59, 34, 14, 6, light, ink);
    oval(54, 59, 6, 8, ink);
    oval(61, 58, 12, 10, ink);
    oval(65, 61, 9.5, 7.4, skin, ink);
    shape([[56, 59], [57, 52], [62, 49], [68, 51], [72, 57], [65, 55], [61, 59]], ink);
    shape([[63, 62], [65, 64], [68, 62]], null, 1);
    box(72, 55, 76, 22, 8, blue, ink);
    shape([[76, 61], [76, 75]], null, 2, mint);
    shape([[37, 86], [37, 96]], null, 5, ink);
    shape([[143, 86], [143, 96]], null, 5, ink);
    oval(130, 23, 12, 12, ochre, ink);
    oval(135, 19, 10, 9, light);
    shape([[146, 34], [146, 41]], null, 1, ochre);
    shape([[143, 37.5], [149, 37.5]], null, 1, ochre);
  } else if (kind === 'play') {
    shape([[28, 23], [148, 23]], null, 1.5, moss);
    for (let x = 29; x < 140; x += 21) {
      shape([[x, 24], [x + 15, 24], [x + 7, 34]], x % 2 ? moss : ochre, 1.1);
    }
    person(84, 36, .96, forest, 'raise', true);
    person(42, 59, .58, ochre, 'raise');
    person(130, 57, .61, blue, 'raise');
    oval(108, 86, 6, 6, ochre, ink);
    box(60, 89, 8, 8, 2, moss, ink);
    shape([[114, 97], [123, 87], [128, 97]], ochre, 1.1);
  } else if (kind === 'meeting') {
    person(46, 39, .77, moss, 'sit');
    person(84, 29, .87, forest, 'sit', true);
    person(126, 40, .78, blue, 'sit');
    shape([[37, 70], [132, 70], [141, 81], [46, 81]], ochre, 1.5);
    shape([[48, 80], [46, 99]], null, 3, ink);
    shape([[133, 80], [135, 99]], null, 3, ink);
    shape([[67, 72], [85, 72], [90, 77], [72, 77]], light);
    shape([[103, 72], [115, 72], [118, 76], [106, 76]], mint);
    box(110, 9, 31, 14, 5, mint, ink);
    shape([[120, 20], [116, 29], [126, 22]], mint, 1);
    for (let x = 119; x <= 133; x += 7) oval(x, 16, 1, 1, forest);
  }
  return canvas;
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
    const ribbon = element('div', null, 'week-ribbon');
    ribbon.setAttribute('aria-hidden', 'true');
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
    ruler.prepend(ribbon, ticks);

    let curve;
    if (day < 6) {
      curve = element('div', null, 'week-curve');
      curve.setAttribute('aria-hidden', 'true');
      curve.style.setProperty('--curve-start', weekColor(counts[23]));
      curve.style.setProperty('--curve-end', weekColor(profile.weekly[day + 1][0]));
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
