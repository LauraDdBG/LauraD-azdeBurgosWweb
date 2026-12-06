const scopes = [
  {name: 'Trabajo', slug: 'trabajo', color: '#264c3d'},
  {name: 'Universidad', slug: 'universidad', color: '#4d765d'},
  {name: 'Familia', slug: 'familia', color: '#718d59'},
  {name: 'Voluntariado', slug: 'voluntariado', color: '#9da867'},
  {name: 'Amistades', slug: 'amistades', color: '#b2c7a2'},
];
const hours = Array.from({length: 24}, (_, hour) => hour);
const days = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const fmt = new Intl.NumberFormat('es-ES', {maximumFractionDigits: 1});
const two = n => String(n).padStart(2, '0');
const hourLabel = hour => two(hour) + ':00';
const sum = numbers => numbers.reduce((total, value) => total + value, 0);
const duration = value => value == null ? 'Sin respuestas' : fmt.format(value) + ' min';
const percent = value => fmt.format(value) + ' %';
const get = id => document.getElementById(id);

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text != null) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function aggregate(list) {
  const activity = hours.map(() => 0);
  const weekly = days.map(() => hours.map(() => 0));
  const delayTotals = hours.map(() => 0);
  const delayCounts = hours.map(() => 0);
  const words = new Map();
  let texts = 0;
  let questions = 0;
  for (const chat of list) {
    chat.bins.forEach((bin, hour) => {
      activity[hour] += bin.mine;
      bin.week.forEach(([mine], day) => weekly[day][hour] += mine);
      for (const [minutes, count] of bin.delay) {
        delayTotals[hour] += minutes * count;
        delayCounts[hour] += count;
      }
    });
    for (const row of chat.observations) {
      if (row.type === 'Pregunta') questions += row.count;
      if (['Texto', 'Texto con emoji', 'Con enlace'].includes(row.type)) texts += row.count;
      for (const [term, count] of row.words) words.set(term, (words.get(term) ?? 0) + count);
    }
  }
  return {
    activity, weekly, texts, questions, delayCounts,
    wordTotal: sum([...words.values()]),
    words: [...words].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'es')),
    delays: delayTotals.map((total, hour) => delayCounts[hour] ? total / delayCounts[hour] : null),
    average: sum(delayCounts) ? sum(delayTotals) / sum(delayCounts) : null,
    questionShare: texts + questions ? questions / (texts + questions) * 100 : null,
    chatCount: list.length,
  };
}

const profiles = new Map(scopes.map(area => [area.name, aggregate(chats.filter(chat => chat.scope === area.name))]));
const overall = aggregate(chats);
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)');
let updateWords;
let pendingFrame = false;
let observers = [];
let animationVersion = 0;

function table(headers, rows, className) {
  const wrap = element('div', null, className ? 'table-wrap ' + className : 'table-wrap');
  const grid = element('table');
  const header = grid.createTHead().insertRow();
  for (const label of headers) {
    const cell = element('th', label);
    cell.scope = 'col';
    header.append(cell);
  }
  const body = grid.createTBody();
  for (const [label, ...values] of rows) {
    const row = body.insertRow();
    const cell = element('th', label);
    cell.scope = 'row';
    row.append(cell);
    for (const value of values) {
      const data = element('td');
      if (value instanceof Node) data.append(value);
      else data.textContent = value;
      row.append(data);
    }
  }
  wrap.append(grid);
  return wrap;
}

function legendItem(name, color) {
  const item = element('span', name);
  const dot = element('i', null, 'swatch');
  dot.style.setProperty('--swatch', color);
  dot.setAttribute('aria-hidden', 'true');
  item.prepend(dot);
  return item;
}

function initClock() {
  const peak = overall.activity.indexOf(Math.max(...overall.activity));
  const busiest = [...scopes].sort((a, b) => profiles.get(b.name).activity[peak] - profiles.get(a.name).activity[peak])[0];
  const count = overall.activity[peak];
  const evening = sum(overall.activity.slice(18));
  const total = sum(overall.activity);
  const center = element('div', null, 'clock-center');
  center.append(element('strong', hourLabel(peak)), element('span', fmt.format(count) + ' mensajes'));
  const ring = element('div', null, 'clock-hours');
  ring.setAttribute('aria-hidden', 'true');
  for (const hour of hours) {
    const angle = (hour / 24 - .25) * 2 * Math.PI;
    const label = element('span', two(hour), hour === peak ? 'clock-hour is-peak' : 'clock-hour');
    label.style.left = (50 + 274 / 6 * Math.cos(angle)) + '%';
    label.style.top = (50 + 274 / 6 * Math.sin(angle)) + '%';
    ring.append(label);
  }
  get('clock-face').append(ring, center);
  drawActivityClock(get('clock-face'), overall.activity, peak);
  get('clock-key').append(...scopes.map(area => legendItem(area.name, area.color)));
  get('clock-summary').textContent = 'Entre las 18:00 y la medianoche envío el ' + percent(evening / total * 100) +
    ' de mis mensajes. Mi hora más activa empieza a las ' + hourLabel(peak) + ', con ' + fmt.format(count) +
    ' mensajes. En esa hora, ' + busiest.name.toLowerCase() + ' aporta el mayor volumen.';
  get('clock-note').textContent = 'Cada sector representa una hora. El área de cada tramo de color indica cuántos mensajes propios envié en ese ámbito. El reloj reúne los nueve chats.';

}

function section(title, description) {
  const block = element('section', null, 'story-section');
  block.append(element('h2', title), element('p', description));
  return block;
}

const wordNote = 'Frecuencias calculadas sobre el vocabulario común en castellano y catalán que se conservó en los datos.';
const typeNote = 'Texto reúne texto simple, texto con emoji y mensajes con enlace. El porcentaje se calcula sobre Texto y Pregunta. Se excluyen los registros omitidos y los mensajes con solo emojis o signos.';
const delayNote = 'Media desde un mensaje recibido hasta el siguiente si lo envié yo. La hora corresponde al momento en que respondí. Las pausas también pueden incluir tiempo fuera de WhatsApp.';
const weekNote = 'Cada casilla cuenta únicamente los mensajes que envié, agrupados por día y hora. La escala es la misma en todos los ámbitos.';

function scatterWords(stage, cloud, central) {
  const width = stage.clientWidth;
  const height = stage.clientHeight;
  if (!width || !height) return;
  const padding = 12;
  const protectedArea = {
    x: central.offsetLeft - 15, y: central.offsetTop - 15,
    width: central.offsetWidth + 30, height: central.offsetHeight + 30,
  };
  const occupied = [protectedArea];
  let seed = 113;
  const random = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
  const overlaps = (a, b) => a.x < b.x + b.width && a.x + a.width > b.x &&
    a.y < b.y + b.height && a.y + a.height > b.y;
  for (const word of cloud.children) {
    word.hidden = false;
    const box = {width: word.offsetWidth + 8, height: word.offsetHeight + 6};
    let placed = false;
    for (let attempt = 0; attempt < 160; attempt++) {
      const area = {
        x: Math.round(padding + random() * Math.max(0, width - box.width - padding * 2)),
        y: Math.round(padding + random() * Math.max(0, height - box.height - padding * 2)),
        ...box,
      };
      if (area.x + box.width > width || area.y + box.height > height || occupied.some(other => overlaps(area, other))) continue;
      occupied.push(area);
      word.style.left = area.x + 4 + 'px';
      word.style.top = area.y + 3 + 'px';
      placed = true;
      break;
    }
    word.hidden = !placed;
  }
}

function wordsStory(profile, compare = false) {
  const block = section('Las palabras que más uso', wordNote);
  if (!profile.words.length) {
    block.append(element('p', 'No hay palabras registradas.'));
    return block;
  }
  const story = element('div', null, 'word-story');
  const stage = element('div', null, 'word-stage');
  const cloud = element('div', null, 'word-cloud');
  cloud.setAttribute('aria-hidden', 'true');
  const central = element('div', null, 'word-center');
  const steps = element('div', null, 'word-steps');
  const messages = [];
  const top = profile.words.slice(0, 8);
  const overallWinner = profile.words[0];
  messages.push(
    {profile, label: compare ? 'Todos los ámbitos' : '', title: fmt.format(profile.wordTotal) + ' apariciones',
      copy: 'de ' + fmt.format(profile.words.length) + ' palabras distintas en el vocabulario registrado.'},
    {profile, label: compare ? 'Todos los ámbitos' : '', title: percent(sum(top.map(([, count]) => count)) / profile.wordTotal * 100),
      copy: 'de las apariciones se concentra en ' + top.map(([word]) => word).join(', ') + '.'},
    winnerMessage(profile, compare ? 'La palabra más usada en general' : 'La palabra más usada')
  );
  if (compare) {
    for (const area of scopes) {
      messages.push(winnerMessage(profiles.get(area.name), area.name, overallWinner[0]));
    }
  }

  function winnerMessage(current, label, generalWord) {
    const [word, count] = current.words[0];
    const comparison = generalWord == null ? '' : word === generalWord
      ? ' También es la primera en el conjunto.'
      : ' En el conjunto, la primera es «' + generalWord + '».';
    return {profile: current, label, title: word, winner: true,
      copy: fmt.format(count) + ' apariciones · ' + percent(count / current.wordTotal * 100) + ' del vocabulario registrado.' + comparison};
  }

  messages.forEach(() => steps.append(element('div')));
  steps.setAttribute('aria-hidden', 'true');
  stage.append(cloud, central);
  story.append(stage, steps);
  block.append(story);
  let currentProfile;
  let activeIndex = -1;
  let layoutKey;
  updateWords = () => {
    const availableTop = scopeNav.offsetHeight;
    story.style.setProperty('--scope-height', availableTop + 'px');
    const index = Math.max(0, steps.offsetHeight
      ? Math.min(messages.length - 1, Math.floor((availableTop - story.getBoundingClientRect().top) / (steps.offsetHeight / messages.length)))
      : 0);
    const nextLayout = stage.clientWidth + ':' + stage.clientHeight;
    if (activeIndex === index) {
      if (layoutKey !== nextLayout) {
        layoutKey = nextLayout;
        scatterWords(stage, cloud, central);
      }
      return;
    }
    activeIndex = index;
    const message = messages[index];
    stage.dataset.step = message.winner ? 'winner' : String(index);
    if (currentProfile !== message.profile) {
      currentProfile = message.profile;
      const leading = new Set(currentProfile.words.slice(0, 8).map(([word]) => word));
      cloud.replaceChildren(...currentProfile.words.slice(0, 48)
        .map(([word], index) => {
          const mark = element('span', word, leading.has(word) ? 'frequent' : '');
          mark.style.setProperty('--word-scale', [.86, 1, 1.12, .94, 1.2][index % 5]);
          return mark;
        }));
    }
    const label = element('p', message.label, 'meta');
    label.hidden = !message.label;
    const headline = element('strong', message.title, message.winner ? 'winning-word' : '');
    central.replaceChildren(label, headline, element('p', message.copy));
    for (const word of cloud.children) {
      word.classList.toggle('is-winner', message.winner && word.textContent === message.title);
    }
    layoutKey = nextLayout;
    scatterWords(stage, cloud, central);
  };
  document.fonts?.ready.then(() => {
    layoutKey = undefined;
    if (story.isConnected) refreshWords();
  });
  return block;
}

function animateWhenVisible(target, draw) {
  const version = animationVersion;
  if (reduceMotion.matches || typeof IntersectionObserver === 'undefined') {
    draw(Infinity);
    return;
  }
  const observer = new IntersectionObserver(entries => {
    if (!entries.some(entry => entry.isIntersecting)) return;
    observer.disconnect();
    let start;
    function frame(now) {
      if (version !== animationVersion) return;
      start ??= now;
      if (!draw(now - start)) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }, {threshold: .2});
  observer.observe(target);
  observers.push(observer);
}

const glassDuration = 3250;

function glass(label, share) {
  const card = element('div', null, 'glass-card');
  const scene = element('div', null, 'glass-scene');
  scene.setAttribute('aria-hidden', 'true');
  const vessel = element('div', null, 'glass');
  const letters = element('div', null, 'liquid-letters');
  const alphabet = 'abcdefghijklmnñopqrstuvwxyz';
  const random = (min, max) => min + Math.random() * (max - min);
  const count = share ? Math.ceil(8 + share * 1.15) : 0;
  const particles = [];
  for (let index = 0; index < count; index++) {
    const glyph = alphabet[Math.floor(random(0, alphabet.length))];
    const resting = element('span', glyph, 'settled-letter');
    const falling = element('span', glyph, 'falling');
    const density = index / Math.max(1, count - 1);
    const landingX = random(8, 92);
    const landingY = Math.min(95, 4 + density * 82 + random(0, 9));
    const turn = random(-185, 185);
    const scale = random(.76, 1.18);
    resting.style.left = landingX + '%';
    resting.style.bottom = landingY + '%';
    resting.style.transform = 'translate(-50%, 50%) rotate(' + turn + 'deg) scale(' + scale + ')';
    resting.hidden = true;
    falling.hidden = true;
    letters.append(resting);
    scene.append(falling);
    const flight = random(470, 840);
    const arrival = 440 + density * 2750 + random(0, 55);
    particles.push({falling, resting, landingX, landingY, turn, scale, flight, arrival,
      startX: Math.min(94, Math.max(6, landingX + random(-30, 30))), spin: random(-400, 400)});
  }
  letters.style.height = '0%';
  vessel.append(letters);
  scene.prepend(vessel);
  const value = element('strong', share == null ? 'Sin datos' : '0 %');
  value.setAttribute('aria-label', share == null ? 'Sin datos' : percent(share));
  card.append(scene, element('span', label), value);
  return {card, draw(elapsed) {
    if (share == null) return;
    const progress = Math.min(1, Math.max(0, (elapsed - 300) / (glassDuration - 300)));
    const fill = progress * share;
    letters.style.height = fill + '%';
    value.textContent = percent(fill);
    for (const particle of particles) {
      const {falling, resting, arrival, flight, landingX, landingY, startX, turn, spin, scale} = particle;
      const phase = (elapsed - arrival + flight) / flight;
      resting.hidden = phase < 1;
      falling.hidden = phase < 0 || phase >= 1;
      if (falling.hidden) continue;
      const travel = phase * phase;
      const targetX = 8 + landingX * .84;
      const targetY = 100 - landingY / 100 * fill * .73;
      falling.style.left = (startX + (targetX - startX) * phase) + '%';
      falling.style.top = (-22 + (targetY + 22) * travel) + '%';
      falling.style.transform = 'translate(-50%, -50%) rotate(' + (turn + spin * (1 - phase)) + 'deg) scale(' + scale + ')';
    }
  }};
}

function typesStory(profile) {
  const block = section('Tipo de mensajes', typeNote);
  const charts = element('div', null, 'glasses');
  const questionShare = profile.questionShare;
  const textShare = questionShare == null ? null : 100 - questionShare;
  const displays = [glass('Texto', textShare), glass('Pregunta', questionShare)];
  charts.append(...displays.map(display => display.card));
  block.append(charts);
  animateWhenVisible(charts, elapsed => {
    displays.forEach(display => display.draw(elapsed));
    return elapsed >= glassDuration;
  });
  return block;
}

function delayStory(profile) {
  const block = section('Cuánto tardo en responder', delayNote);
  const scroll = element('div', null, 'track-scroll');
  const track = element('div', null, 'track');
  const walker = element('div', null, 'walker');
  walker.style.left = '2.083%';
  walker.append(...Array.from({length: 5}, () => element('i')));
  const axis = element('div', null, 'track-axis');
  axis.append(...hours.map(hour => element('span', two(hour))));
  const readout = element('p', 'La media por hora aparece a medida que avanza la figura.', 'response-summary');
  walker.setAttribute('aria-hidden', 'true');
  axis.setAttribute('aria-hidden', 'true');
  const slider = element('input', null, 'hour-scrubber');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '23';
  slider.value = '23';
  slider.hidden = true;
  slider.setAttribute('aria-label', 'Consultar la media de respuesta por hora');
  slider.setAttribute('aria-describedby', 'hour-response-readout');
  readout.id = 'hour-response-readout';
  slider.addEventListener('input', () => {
    const hour = Number(slider.value);
    walker.style.left = (hour + .5) / 24 * 100 + '%';
    const result = hourLabel(hour) + ' · ' + duration(profile.delays[hour]);
    slider.setAttribute('aria-valuetext', result);
    readout.textContent = result;
  });
  const instruction = element('p', 'Arrastra la figura o usa las flechas del teclado para consultar una hora.', 'scrubber-instruction');
  instruction.hidden = true;
  track.append(walker, axis, slider);
  scroll.append(track);
  block.append(scroll, readout, instruction);
  const bounds = [0];
  for (const value of profile.delays) {
    const step = value == null ? 180 : 240 + Math.min(1, Math.log1p(value) / 8) * 690;
    bounds.push(bounds.at(-1) + step);
  }
  let previousHour = -1;
  animateWhenVisible(scroll, elapsed => {
    const end = elapsed >= bounds.at(-1);
    const hour = end ? 23 : bounds.findIndex(time => time > elapsed) - 1;
    const portion = end ? 0 : (elapsed - bounds[hour]) / (bounds[hour + 1] - bounds[hour]);
    walker.style.left = (hour + .5 + (hour === 23 ? 0 : portion)) / 24 * 100 + '%';
    if (end) {
      readout.textContent = 'Media total · ' + duration(profile.average) + ' · ' + fmt.format(sum(profile.delayCounts)) + ' respuestas';
      slider.setAttribute('aria-valuetext', hourLabel(23) + ' · ' + duration(profile.delays[23]));
      slider.hidden = false;
      instruction.hidden = false;
    }
    else if (hour !== previousHour) readout.textContent = hourLabel(hour) + ' · ' + duration(profile.delays[hour]);
    previousHour = hour;
    return end;
  });
  return block;
}
const heatBands = [
  {limit: 0, label: '0', color: '#e8dfcd'},
  {limit: 5, label: '1–5', color: '#d8e4d0'},
  {limit: 15, label: '6–15', color: '#acbf9f'},
  {limit: 30, label: '16–30', color: '#759772'},
  {limit: 60, label: '31–60', color: '#537957'},
  {limit: Infinity, label: '61 o más', color: '#345447'},
];

function heatLegend() {
  const key = element('div', null, 'heat-key');
  key.append(element('strong', 'Mensajes propios por casilla'), ...heatBands.map(band => legendItem(band.label, band.color)));
  return key;
}

function heatGrid(profile, name) {
  const wrap = element('div', null, 'heat-wrap');
  wrap.tabIndex = 0;
  wrap.setAttribute('role', 'region');
  wrap.setAttribute('aria-label', 'Cuadrícula semanal · ' + name);
  const grid = element('div', null, 'heat');
  grid.setAttribute('role', 'table');
  for (let day = -1; day < days.length; day++) {
    const row = element('div');
    row.className = 'heat-row';
    row.setAttribute('role', 'row');
    const label = element('span', days[day] ?? 'Día');
    label.setAttribute('role', day === -1 ? 'columnheader' : 'rowheader');
    row.append(label);
    for (const hour of hours) {
      const count = profile.weekly[day]?.[hour];
      const cell = element('span', day === -1 ? two(hour) : null, day === -1 ? '' : 'heat-cell');
      cell.setAttribute('role', day === -1 ? 'columnheader' : 'cell');
      if (day >= 0) {
        const band = heatBands.find(entry => count <= entry.limit);
        cell.style.setProperty('--cell', band.color);
        const cellLabel = days[day] + ' ' + hourLabel(hour) + ' · ' + count + ' mensajes';
        cell.setAttribute('aria-label', cellLabel);
      }
      row.append(cell);
    }
    grid.append(row);
  }
  wrap.append(grid);
  return wrap;
}

function weekStory(profile, name) {
  const block = section('Cómo cambia mi semana', weekNote);
  block.append(heatLegend(), heatGrid(profile, name));
  return block;
}

function compareTable(headers, getValues) {
  const comparison = table(['Ámbito', ...headers], scopes.map(area =>
    [area.name, ...getValues(profiles.get(area.name), area)]), 'comparison');
  [...comparison.querySelectorAll('tbody tr')].forEach((row, index) => {
    row.style.setProperty('--swatch', scopes[index].color);
  });
  return comparison;
}

function meter(share, color) {
  const track = element('span', null, 'comparison-meter');
  const bar = element('span');
  bar.style.setProperty('--share', share + '%');
  bar.style.setProperty('--swatch', color);
  track.setAttribute('aria-hidden', 'true');
  track.append(bar);
  return track;
}

function conclusion(label) {
  return element('p', label, 'conclusion');
}

function bestArea(score, ascending = false) {
  return [...scopes].filter(area => score(profiles.get(area.name)) != null)
    .sort((a, b) => (ascending ? -1 : 1) * (score(profiles.get(b.name)) - score(profiles.get(a.name))))[0];
}

function compareStories() {
  const words = wordsStory(overall, true);

  const types = section('Tipo de mensajes', typeNote);
  const questionArea = bestArea(profile => profile.questionShare);
  const questionShare = profiles.get(questionArea.name).questionShare;
  types.append(compareTable(['Texto', 'Pregunta', 'Proporción de preguntas'], (profile, area) => [
    percent(100 - profile.questionShare), percent(profile.questionShare), meter(profile.questionShare, area.color),
  ]), conclusion('Las preguntas son más frecuentes en ' + questionArea.name.toLowerCase() +
    ' (' + percent(questionShare) + '). En conjunto, el ' + percent(overall.questionShare) + ' de los mensajes comparados son preguntas.'));

  const delays = section('Cuánto tardo en responder', delayNote);
  const fastest = bestArea(profile => profile.average, true);
  const slowest = bestArea(profile => profile.average);
  const maxDelay = profiles.get(slowest.name).average;
  delays.append(compareTable(['Media', 'Respuestas', 'Tiempo relativo'], (profile, area) => [
    duration(profile.average), fmt.format(sum(profile.delayCounts)), meter(profile.average / maxDelay * 100, area.color),
  ]), conclusion('Respondo más rápido en ' + fastest.name.toLowerCase() + ' (' + duration(profiles.get(fastest.name).average) +
    ') y más despacio en ' + slowest.name.toLowerCase() + ' (' + duration(maxDelay) + '). La media conjunta es de ' + duration(overall.average) + '.'));

  const week = section('Cómo cambia mi semana', weekNote);
  week.append(heatLegend());
  const heat = element('div', null, 'comparison-heat');
  for (const area of scopes) {
    heat.append(element('h3', area.name), heatGrid(profiles.get(area.name), area.name));
  }
  const busiestDay = overall.weekly.map(sum).indexOf(Math.max(...overall.weekly.map(sum)));
  const fullDays = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
  const top = bestArea(profile => sum(profile.weekly[busiestDay]));
  week.append(heat, conclusion('El ' + fullDays[busiestDay] + ' reúne el mayor volumen de mensajes propios (' +
    fmt.format(sum(overall.weekly[busiestDay])) + '). ' + top.name + ' es el ámbito con más mensajes ese día, con ' +
    fmt.format(sum(profiles.get(top.name).weekly[busiestDay])) + ' mensajes.'));
  return [words, types, delays, week];
}

const dataStory = get('data-story');
const scopeNav = get('scope-nav');
const scopeLinks = [...scopes, {name: 'Todo', slug: ''}].map(area => {
  const link = element('a', area.name);
  link.href = '#datos' + (area.slug ? '/' + area.slug : '');
  scopeNav.append(link);
  return link;
});
const pageLinks = [...document.querySelectorAll('.site-header nav a')];
let shownPage;
let shownScope;

function chapterPosition() {
  const chapters = [...dataStory.children];
  const offset = scopeNav.getBoundingClientRect().bottom;
  const index = chapters.findLastIndex(chapter => chapter.getBoundingClientRect().top <= offset);
  if (index < 0) return {y: window.scrollY};
  const chapter = chapters[index];
  return {index, fraction: (offset - chapter.getBoundingClientRect().top) / chapter.offsetHeight};
}

function scopeAt(area) {
  for (const observer of observers) observer.disconnect();
  observers = [];
  animationVersion++;
  updateWords = undefined;
  const profile = area ? profiles.get(area.name) : overall;
  get('scope-title').textContent = area?.name ?? 'Todo';
  get('scope-note').textContent = fmt.format(sum(profile.activity)) + ' mensajes propios · ' +
    profile.chatCount + (profile.chatCount === 1 ? ' conversación' : ' conversaciones');
  dataStory.replaceChildren(...(area ? [
    wordsStory(profile), typesStory(profile), delayStory(profile), weekStory(profile, area.name),
  ] : compareStories()));
  for (const link of scopeLinks) {
    if (link.hash === '#datos' + (area ? '/' + area.slug : '')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function route() {
  const [requested, slug] = location.hash.slice(1).split('/');
  const page = ['inicio', 'proyecto', 'narrativa', 'datos'].includes(requested) ? requested : 'inicio';
  const area = scopes.find(entry => entry.slug === slug);
  if (page === shownPage && (page !== 'datos' || area?.slug === shownScope)) return;
  const position = shownPage === 'datos' && page === 'datos' ? chapterPosition() : null;
  const hadPage = Boolean(shownPage);
  const pageChanged = page !== shownPage;
  for (const panel of ['inicio', 'proyecto', 'narrativa', 'datos']) get(panel === 'datos' ? 'datos-page' : panel).hidden = panel !== page;
  for (const link of pageLinks) {
    if (link.hash === '#' + page) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'datos') scopeAt(area);
  shownPage = page;
  shownScope = area?.slug;
  if (position) {
    const chapter = dataStory.children[position.index];
    const y = chapter
      ? window.scrollY + chapter.getBoundingClientRect().top - scopeNav.offsetHeight + position.fraction * chapter.offsetHeight
      : position.y;
    window.scrollTo(0, y);
  } else {
    window.scrollTo(0, 0);
    if (hadPage && pageChanged) get(page === 'datos' ? 'datos-page' : page).querySelector('h1').focus({preventScroll: true});
  }
  if (page === 'datos') updateWords?.();
}

for (const button of document.querySelectorAll('[data-scene]')) {
  button.addEventListener('click', () => {
    for (const candidate of document.querySelectorAll('[data-scene]')) {
      const current = candidate === button;
      candidate.setAttribute('aria-pressed', String(current));
      get(candidate.getAttribute('aria-controls')).hidden = !current;
    }
  });
}
function refreshWords() {
  if (shownPage !== 'datos' || !updateWords || pendingFrame) return;
  pendingFrame = true;
  requestAnimationFrame(() => {
    pendingFrame = false;
    if (shownPage === 'datos') updateWords?.();
  });
}

history.scrollRestoration = 'manual';
window.addEventListener('hashchange', route);
window.addEventListener('resize', refreshWords);
window.addEventListener('scroll', refreshWords, {passive: true});
initClock();
route();
