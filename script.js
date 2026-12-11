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
function duration(value) {
  if (value == null) return 'Sin respuestas';
  const roundedMinutes = Math.round(value);
  if (value <= 60) return fmt.format(roundedMinutes) + ' min';
  const hours = Math.floor(roundedMinutes / 60);
  const minutes = roundedMinutes % 60;
  return fmt.format(hours) + (hours === 1 ? ' hora y ' : ' horas y ') + fmt.format(minutes) + ' min';
}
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
  const face = get('clock-face');
  const center = element('div', null, 'clock-center');
  center.setAttribute('aria-live', 'polite');
  const time = element('strong');
  const count = element('span');
  center.append(time, count);
  const ring = element('div', null, 'clock-hours');
  const labels = hours.map(hour => {
    const angle = (hour / 24 - .25) * 2 * Math.PI;
    const label = element('button', two(hour), 'clock-hour');
    label.type = 'button';
    label.setAttribute('aria-label', hourLabel(hour));
    label.style.left = (50 + 274 / 6 * Math.cos(angle)) + '%';
    label.style.top = (50 + 274 / 6 * Math.sin(angle)) + '%';
    label.addEventListener('click', () => selectHour(hour));
    return label;
  });
  ring.append(...labels);
  face.append(ring, center);
  drawActivityClock(face, overall.activity, peak);
  face.addEventListener('click', event => {
    if (!(event.target instanceof HTMLCanvasElement)) return;
    const rect = face.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width - .5;
    const y = (event.clientY - rect.top) / rect.height - .5;
    const radius = Math.hypot(x, y);
    if (radius < 123 / 600 || radius > 255 / 600) return;
    const hour = Math.round((Math.atan2(y, x) / (2 * Math.PI) + .25) * 24);
    selectHour((hour + 24) % 24);
  });
  function selectHour(hour) {
    for (const [index, label] of labels.entries()) label.setAttribute('aria-pressed', index === hour);
    time.textContent = hourLabel(hour);
    const total = overall.activity[hour];
    count.textContent = fmt.format(total) + (total === 1 ? ' mensaje' : ' mensajes');
  }
  selectHour(21);
  get('clock-key').append(...scopes.map(area => legendItem(area.name, area.color)));
}

function section(title, description) {
  const block = element('section', null, 'story-section');
  block.append(element('h2', title));
  if (description) block.append(element('p', description));
  return block;
}


const referenceCloudWords = [
  'no', 'puedo', 'menos', 'mejor', 'hora', 'qué', 'puedes', 'familia',
  'casa', 'creo', 'igual', 'más', 'estamos', 'poco', 'porque', 'también',
  'vale', 'pero', 'mañana', 'quieres',
  'mucho', 'algo', 'quiero', 'tarde',
  'entonces', 'digo', 'cuando', 'vamos', 'aquí', 'estás', 'tengo', 'alguien',
  'todo', 'nadie', 'así', 'día', 'cómo', 'ahora', 'hoy', 'trabajo',
];
const highlightedCloudWords = new Set(
  [overall, ...profiles.values()].flatMap(profile => profile.words.slice(0, 8).map(([word]) => word))
);
const recordedWords = new Set(overall.words.map(([word]) => word));
const extraCloudWords = [...new Set([...highlightedCloudWords, ...recordedWords])]
  .filter(word => !referenceCloudWords.includes(word));
const sharedCloudWords = referenceCloudWords.map(word => recordedWords.has(word) ? word : extraCloudWords.shift());
for (const word of highlightedCloudWords) {
  if (sharedCloudWords.includes(word)) continue;
  const slot = sharedCloudWords.findLastIndex(term => !highlightedCloudWords.has(term));
  if (slot >= 0) sharedCloudWords[slot] = word;
}

function cloudLabel(word, index) {
  const mark = element('span', word);
  const outerRow = index < 16 ? index : index - 8;
  const row = index < 16 ? 1 + Math.floor(outerRow / 8)
    : index < 24 ? 3 + Math.floor((index - 16) / 4) : 5 + Math.floor((index - 24) / 8);
  const sideColumns = [1, 2, 7, 8];
  const column = index >= 16 && index < 24 ? sideColumns[(index - 16) % 4] : 1 + outerRow % 8;
  mark.style.setProperty('--cloud-row', row);
  mark.style.setProperty('--cloud-column', column);
  mark.style.setProperty('--cloud-row-small', Math.floor(index / 5) + (index < 20 ? 1 : 2));
  mark.style.setProperty('--cloud-column-small', index % 5 + 1);
  return mark;
}

const wordConversations = {
  "Trabajo": [
    "Hola, ¿a qué hora empieza el entreno mañana?",
    "No lo tengo claro, pero te lo confirmo durante el día.",
    "Vale, ¿llevo también los balones?",
    "Sí, así vamos bien para empezar."
  ],
  "Universidad": [
    "¿Mañana tenemos que enseñar el boceto en clase?",
    "Pues no estoy segura, pero tengo una versión preparada.",
    "¿La vemos antes de entrar?",
    "Sí, porque quiero revisar un par de cosas contigo."
  ],
  "Familia": [
    "¿Estás en casa? ¿Comemos juntos mañana?",
    "Ahora no estoy en casa, pero vuelvo por la tarde.",
    "¿Te guardo algo para esta noche?",
    "Sí, gracias, porque llegaré después de cenar."
  ],
  "Voluntariado": [
    "Hola, ¿alguien puede llevar material al esplai?",
    "No tengo cartulinas en casa, pero puedo llevar algo para el juego.",
    "¿Qué nos falta para el sábado?",
    "Un par de rotuladores más y ya lo tenemos."
  ],
  "Amistades": [
    "¿A qué hora nos vemos? ¿Te apetece hacer algo?",
    "No lo sé, pero estoy en casa y tengo toda la tarde libre.",
    "¿Te aviso cuando salga?",
    "Sí, y así decidimos dónde quedar."
  ],
  "Todo": [
    "¿Nos vemos en casa mañana?",
    "Pues no estoy segura, porque tengo cosas pendientes.",
    "¿Te va mejor por la tarde?",
    "Sí, pero escríbeme antes de salir."
  ]
};

function wordConversation(profile, compare) {
  const scope = compare ? 'Todo' : scopes.find(area => profiles.get(area.name) === profile).name;
  const frequent = new Set(profile.words.slice(0, 8).map(([word]) => word));
  const chat = element('section', null, 'word-conversation');
  const messages = element('ol', null, 'conversation-messages');
  wordConversations[scope].forEach((message, index) => {
    const own = index % 2 === 1;
    const bubble = element('li', null, own ? 'conversation-own' : '');
    const copy = element('p');
    for (const token of message.split(/(\p{L}+)/u)) {
      copy.append(frequent.has(token.toLocaleLowerCase('es')) ? element('strong', token) : token);
    }
    bubble.append(element('span', own ? 'Laura' : 'Contacto'), copy);
    messages.append(bubble);
  });
  chat.append(element('h3', 'Una conversación posible'), element('p', 'WhatsApp · ' + scope + ' · Ejemplo ficticio', 'meta'), messages);
  return chat;
}

function wordsStory(profile, compare = false) {
  const block = section('¿Qué palabras uso más?');
  if (!profile.words.length) {
    block.append(element('p', 'No hay palabras registradas.'));
    return block;
  }
  const story = element('div', null, 'word-story');
  const stage = element('div', null, 'word-stage');
  const cloud = element('div', null, 'word-cloud');
  cloud.setAttribute('aria-hidden', 'true');
  cloud.append(...sharedCloudWords.map(cloudLabel));
  const central = element('div', null, 'word-center');
  const steps = element('div', null, 'word-steps');
  const messages = [];
  const top = profile.words.slice(0, 8);
  const leading = new Set(top.map(([word]) => word));
  const [overallWinner] = overall.words[0];
  messages.push(
    {label: compare ? 'Todos los ámbitos' : '', title: fmt.format(profile.wordTotal) + ' apariciones',
      copy: 'de ' + fmt.format(profile.words.length) + ' palabras distintas en el vocabulario registrado.'},
    {label: compare ? 'Todos los ámbitos' : '', title: percent(sum(top.map(([, count]) => count)) / profile.wordTotal * 100),
      copy: 'de las apariciones se concentra en ' + top.map(([word]) => word).join(', ') + '.'},
    winnerMessage(profile, compare ? 'La palabra más usada en general' : 'La palabra más usada')
  );
  if (compare) {
    for (const area of scopes) {
      messages.push(winnerMessage(profiles.get(area.name), area.name, overallWinner));
    }
  }

  function winnerMessage(current, label, generalWord) {
    const [word, count] = current.words[0];
    const comparison = generalWord == null ? '' : word === generalWord
      ? ' También es la primera en el conjunto.'
      : ' En el conjunto, la primera es «' + generalWord + '».';
    return {label, title: word, winner: true,
      copy: fmt.format(count) + ' apariciones · ' + percent(count / current.wordTotal * 100) + ' del vocabulario registrado.' + comparison};
  }

  messages.forEach(() => steps.append(element('div')));
  steps.setAttribute('aria-hidden', 'true');
  stage.append(cloud, central);
  story.append(stage, steps);
  block.append(story, wordConversation(profile, compare));
  let activeIndex = -1;
  updateWords = () => {
    const availableTop = stickyDataHeight();
    story.style.setProperty('--scope-height', availableTop + 'px');
    const index = Math.max(0, steps.offsetHeight
      ? Math.min(messages.length - 1, Math.floor((availableTop - story.getBoundingClientRect().top) / (steps.offsetHeight / messages.length)))
      : 0);
    if (activeIndex !== index) {
      activeIndex = index;
      const message = messages[index];
      const label = element('p', message.label, 'meta');
      label.hidden = !message.label;
      const headline = element('strong', message.title, index ? 'word-highlight' : '');
      if (message.winner) headline.classList.add('word-winner');
      central.replaceChildren(label, headline, element('p', message.copy));
      for (const word of cloud.children) {
        const highlighted = message.winner ? word.textContent === message.title : index === 1 && leading.has(word.textContent);
        word.classList.toggle('is-highlighted', highlighted);
      }
    }
  };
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
const messageColors = {text: '#819873', question: '#264c3d'};

function glass(label, share, breakdown) {
  const card = element('div', null, 'glass-card');
  const scene = element('div', null, 'glass-scene');
  scene.setAttribute('aria-hidden', 'true');
  const vessel = element('div', null, 'glass');
  const letters = element('div', null, 'glass-letters');
  const alphabet = 'abcdefghijklmnñopqrstuvwxyz';
  const random = (min, max) => min + Math.random() * (max - min);
  const count = share ? Math.ceil(6 + share * .81) : 0;
  const questionCount = breakdown ? Math.round(count * breakdown.share / 100) : 0;
  const columns = 5;
  const rows = Math.ceil(count / columns);
  const particles = [];
  for (let index = 0; index < count; index++) {
    const glyph = alphabet[Math.floor(random(0, alphabet.length))];
    const resting = element('span', glyph, 'settled-letter');
    const falling = element('span', glyph, 'falling');
    const density = index / Math.max(1, count - 1);
    const column = (index * 3 + Math.floor(index / columns) * 2) % columns;
    const landingX = (column + .5) * 100 / columns + random(-5, 5);
    const landingY = Math.min(95, (Math.floor(index / columns) + .55) / rows * 100 + random(-2, 2));
    const isQuestion = Math.round((index + 1) * questionCount / count) > Math.round(index * questionCount / count);
    if (breakdown) {
      const color = isQuestion ? messageColors.question : messageColors.text;
      resting.style.setProperty('--letter-color', color);
      falling.style.setProperty('--letter-color', color);
    }
    const turn = random(-185, 185);
    const scale = random(.90, 1.12);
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
  card.append(scene, element('span', label, 'glass-label'));
  let textValue, questionValue;
  if (breakdown) {
    const key = element('div', null, 'glass-breakdown');
    textValue = legendItem('', messageColors.text);
    questionValue = legendItem('', messageColors.question);
    textValue.append(element('span'));
    questionValue.append(element('span'));
    key.append(textValue, questionValue);
    card.append(key);
  } else {
    card.append(value);
  }
  return {card, draw(elapsed) {
    if (share == null) return;
    const progress = Math.min(1, Math.max(0, (elapsed - 300) / (glassDuration - 300)));
    const fill = progress * share;
    letters.style.height = fill + '%';
    if (breakdown) {
      textValue.lastElementChild.textContent = 'Texto ' + percent(progress * (100 - breakdown.share));
      questionValue.lastElementChild.textContent = 'Pregunta ' + percent(progress * breakdown.share);
    } else {
      value.textContent = percent(fill);
    }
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

function typesStory(profile, compare = false) {
  const block = section('¿Afirmo o pregunto?');
  const charts = element('div', null, compare ? 'glasses glasses-compare' : 'glasses');
  const questionShare = profile.questionShare;
  const textShare = questionShare == null ? null : 100 - questionShare;
  const displays = compare
    ? scopes.map(area => glass(area.name, 100, {share: profiles.get(area.name).questionShare}))
    : [glass('Texto', textShare), glass('Pregunta', questionShare)];
  charts.append(...displays.map(display => display.card));
  block.append(charts);
  animateWhenVisible(charts, elapsed => {
    displays.forEach(display => display.draw(elapsed));
    return elapsed >= glassDuration;
  });
  return block;
}

const raceColors = ['#264c3d', '#426b5b', '#697336', '#59682b', '#34605c'];

function delayStory(profile, compare = false) {
  const block = section('¿Cuánto tardo en responder?');
  const track = element('div', null, 'track');
  const axis = element('div', null, 'track-axis');
  axis.append(...hours.map(hour => element('span', two(hour))));
  axis.setAttribute('aria-hidden', 'true');
  const slider = element('input', null, 'hour-scrubber');
  slider.type = 'range';
  slider.min = '0';
  slider.max = '23';
  slider.value = '23';
  slider.hidden = true;
  slider.setAttribute('aria-label', compare ? 'Comparar las respuestas a una misma hora' : 'Consultar la media de respuesta por hora');
  slider.setAttribute('aria-describedby', 'hour-response-readout');
  const summary = element('p', compare
    ? 'Cada caminante recorre el día. El orden de llegada refleja la media total de cada ámbito.'
    : 'La media por hora aparece a medida que avanza la figura.', 'response-summary');
  summary.id = 'hour-response-readout';
  const instruction = element('p', compare
    ? 'Arrastra cualquiera de las figuras o usa las flechas del teclado para consultar la misma hora en todos los ámbitos.'
    : 'Arrastra la figura o usa las flechas del teclado para consultar una hora.', 'scrubber-instruction');
  instruction.hidden = true;

  const entries = compare
    ? scopes.map((area, index) => ({name: area.name, color: raceColors[index], profile: profiles.get(area.name)}))
    : [{profile}];
  const ranked = [...entries].filter(entry => entry.profile.average != null)
    .sort((a, b) => a.profile.average - b.profile.average);
  const min = Math.log1p(ranked[0]?.profile.average ?? 0);
  const max = Math.log1p(ranked.at(-1)?.profile.average ?? 0);
  const lanes = entries.map(entry => {
    const row = element('div', null, 'race-row');
    const walker = element('div', null, 'walker');
    walker.setAttribute('aria-hidden', 'true');
    walker.style.left = '2.0833%';
    if (entry.color) walker.style.setProperty('--walker-color', entry.color);
    const figure = element('div', null, 'walker-body');
    for (const part of ['head', 'torso', 'leg-back', 'leg-front', 'arm-back', 'arm-front']) {
      figure.append(element('i', null, 'walker-' + part));
    }
    walker.append(figure);
    const readout = element('span');
    const bounds = [0];
    for (const value of entry.profile.delays) {
      bounds.push(bounds.at(-1) + (value == null ? 180 : 240 + Math.min(1, Math.log1p(value) / 8) * 690));
    }
    if (compare && max > min && entry.profile.average != null) {
      const finish = 4500 + 7500 * (Math.log1p(entry.profile.average) - min) / (max - min);
      const scale = finish / bounds.at(-1);
      bounds.forEach((value, index) => { bounds[index] = value * scale; });
    }
    if (compare) {
      const label = element('div', null, 'race-label');
      label.append(legendItem(entry.name, entry.color), readout);
      row.append(label);
    } else {
      readout.className = 'response-summary';
      readout.hidden = true;
    }
    const lane = element('div', null, 'race-lane');
    lane.append(walker);
    row.append(lane);
    track.append(row);
    return {...entry, walker, readout, bounds, previousHour: -1, finished: false};
  });
  track.append(axis, slider);
  block.append(track, summary);
  if (!compare) block.append(lanes[0].readout);
  block.append(instruction);

  slider.addEventListener('input', () => {
    const hour = Number(slider.value);
    slider.setAttribute('aria-valuetext', hourLabel(hour));
    for (const lane of lanes) {
      lane.walker.style.left = (hour + .5) / 24 * 100 + '%';
      lane.readout.hidden = false;
      lane.readout.textContent = hourLabel(hour) + ' · ' + duration(lane.profile.delays[hour]);
    }
  });

  animateWhenVisible(track, elapsed => {
    for (const lane of lanes) {
      if (lane.finished) continue;
      const {walker, bounds, readout} = lane;
      readout.hidden = false;
      const end = elapsed >= bounds.at(-1);
      const hour = end ? 23 : bounds.findIndex(time => time > elapsed) - 1;
      const portion = end ? 0 : (elapsed - bounds[hour]) / (bounds[hour + 1] - bounds[hour]);
      const position = end ? 23.5 : hour < 22 ? hour + .5 + portion : 22.5 + (hour - 22 + portion) * .5;
      walker.style.left = position / 24 * 100 + '%';
      walker.classList.toggle('is-walking', !end);
      if (end) {
        const rank = ranked.findIndex(entry => entry.profile.average === lane.profile.average) + 1;
        readout.textContent = (compare && rank ? rank + '.º · ' : 'Media total · ') + duration(lane.profile.average);
        lane.finished = true;
      } else if (hour !== lane.previousHour) {
        readout.textContent = hourLabel(hour) + ' · ' + duration(lane.profile.delays[hour]);
      }
      lane.previousHour = hour;
    }
    const finished = lanes.every(lane => lane.finished);
    if (finished) {
      slider.setAttribute('aria-valuetext', hourLabel(23));
      slider.hidden = false;
      instruction.hidden = false;
      summary.textContent = compare && ranked.length
        ? 'Llega primero ' + ranked[0].name + ' (' + duration(ranked[0].profile.average) + '). La media conjunta es de ' + duration(profile.average) + '.'
        : 'Media total · ' + duration(profile.average) + ' · ' + fmt.format(sum(profile.delayCounts)) + ' respuestas';
      if (!compare) lanes[0].readout.hidden = true;
    }
    return finished;
  });
  return block;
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

  const types = typesStory(overall, true);
  const questionArea = bestArea(profile => profile.questionShare);
  const questionShare = profiles.get(questionArea.name).questionShare;
  types.append(conclusion('Las preguntas son más frecuentes en ' + questionArea.name.toLowerCase() +
    ' (' + percent(questionShare) + '). En conjunto, el ' + percent(overall.questionShare) + ' de los mensajes comparados son preguntas.'));

  const delays = delayStory(overall, true);

  const week = weekStory(overall, true);
  return [week, delays, types, words];
}

const dataStory = get('data-story');
const scopeNav = get('scope-nav');
const siteHeader = document.querySelector('.site-header');
const dataMenu = get('data-menu');
const currentChapter = get('current-chapter');
const stickyDataHeight = () => siteHeader.offsetHeight + dataMenu.offsetHeight;

function updateChapterTitle() {
  const offset = stickyDataHeight();
  const heading = [...dataStory.querySelectorAll(':scope > section > h2')]
    .findLast(title => title.getBoundingClientRect().top <= offset);
  const scopeHeading = get('scope-title');
  const scope = get('current-scope');
  const scopeName = scopeHeading.getBoundingClientRect().bottom <= offset ? scopeHeading.textContent : '';
  if (scope.textContent !== scopeName) scope.textContent = scopeName;
  const title = heading?.textContent ?? '';
  if (currentChapter.textContent !== title) currentChapter.textContent = title;
}

function syncHeaderHeight() {
  document.documentElement.style.setProperty('--site-header-height', siteHeader.offsetHeight + 'px');
  refreshDataStories();
}

const scopeLinks = [...scopes, {name: 'Todo', slug: 'todo'}].map(area => {
  const link = element('a', area.name);
  link.href = '#proyecto' + (area.slug ? '/' + area.slug : '');
  scopeNav.append(link);
  return link;
});
const pageLinks = [...document.querySelectorAll('.site-header nav a')];
let shownPage;
let shownScope;
let shownProject;
const chapterSlugs = ['semana', 'respuesta', 'mensajes', 'palabras'];

function chapterPosition() {
  const chapters = [...dataStory.children];
  const offset = stickyDataHeight();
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
  updateWeek = undefined;
  const profile = area ? profiles.get(area.name) : overall;
  get('scope-title').textContent = area?.name ?? 'Todo';
  get('scope-note').textContent = fmt.format(sum(profile.activity)) + ' mensajes propios · ' +
    profile.chatCount + (profile.chatCount === 1 ? ' conversación' : ' conversaciones');
  dataStory.replaceChildren(...(area ? [
    weekStory(profile), delayStory(profile), typesStory(profile), wordsStory(profile),
  ] : compareStories()));
  for (const link of scopeLinks) {
    if (link.hash === '#proyecto/' + (area?.slug ?? 'todo')) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
}

function route() {
  const [requested, slug, chapterSlug] = location.hash.slice(1).split('/');
  const pages = ['inicio', 'datos', 'memoria'];
  const legacyPane = ['conceptualizacion', 'prototipado', 'narrativa'].includes(requested) ? requested : null;
  const legacyProject = requested === 'proyecto' && projectSections.includes(slug);
  const page = requested === 'memoria' || legacyPane || legacyProject ? 'memoria'
    : requested === 'datos' || requested === 'proyecto' ? 'datos' : 'inicio';
  const projectPane = legacyPane ?? (projectSections.includes(slug) ? slug : 'pregunta');
  const area = requested === 'proyecto' && !slug ? scopes[0] : scopes.find(entry => entry.slug === slug);
  const chapterIndex = page === 'datos' ? chapterSlugs.indexOf(chapterSlug) : -1;
  const sameView = page === shownPage &&
    (page !== 'datos' || area?.slug === shownScope) &&
    (page !== 'memoria' || projectPane === shownProject);
  if (sameView && chapterIndex < 0) return;
  const position = shownPage === 'datos' && page === 'datos' ? chapterPosition() : null;
  const hadPage = Boolean(shownPage);
  const projectChanged = page === 'memoria' && projectPane !== shownProject;
  const pageChanged = page !== shownPage;
  for (const panel of pages) get(panel === 'datos' ? 'datos-page' : panel).hidden = panel !== page;
  for (const link of pageLinks) {
    if (link.hash === (page === 'datos' ? '#proyecto' : '#' + page)) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (page === 'memoria') showProjectPane(projectPane);
  if (page === 'datos' && !sameView) scopeAt(area);
  shownPage = page;
  shownScope = area?.slug;
  shownProject = page === 'memoria' ? projectPane : undefined;
  if (chapterIndex >= 0) {
    const chapter = dataStory.children[chapterIndex];
    window.scrollTo(0, window.scrollY + chapter.getBoundingClientRect().top - stickyDataHeight());
    const heading = chapter.querySelector('h2');
    heading.tabIndex = -1;
    heading.focus({preventScroll: true});
  } else if (position) {
    const chapter = dataStory.children[position.index];
    const y = chapter
      ? window.scrollY + chapter.getBoundingClientRect().top - stickyDataHeight() + position.fraction * chapter.offsetHeight
      : position.y;
    window.scrollTo(0, y);
  } else {
    window.scrollTo(0, 0);
    if (hadPage && (pageChanged || projectChanged)) {
      const container = page === 'datos' ? 'datos-page' : page === 'memoria' ? 'project-' + projectPane : page;
      get(container).querySelector('h1')?.focus({preventScroll: true});
    }
  }
  if (page === 'datos') {
    updateChapterTitle();
    updateWords?.();
    updateWeek?.();
  }
  if (shownProject === 'narrativa') updateProjectNarrative();
}

function refreshDataStories() {
  if ((shownPage !== 'datos' && shownProject !== 'narrativa') || pendingFrame) return;
  pendingFrame = true;
  requestAnimationFrame(() => {
    pendingFrame = false;
    if (shownPage === 'datos') {
      updateChapterTitle();
      updateWords?.();
      updateWeek?.();
    }
    if (shownProject === 'narrativa') updateProjectNarrative();
  });
}

history.scrollRestoration = 'manual';
window.addEventListener('hashchange', route);
window.addEventListener('scroll', refreshDataStories, {passive: true});
syncHeaderHeight();
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(syncHeaderHeight).observe(siteHeader);
window.addEventListener('resize', syncHeaderHeight);
initClock();
initProject();
route();
