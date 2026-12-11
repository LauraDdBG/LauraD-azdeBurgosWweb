const projectSections = ['pregunta', 'narrativa', 'datos', 'referentes', 'conclusiones', 'conceptualizacion', 'prototipado'];
const referenceLinks = [
  'https://pudding.cool/2026/07/essential-words/',
  'https://pudding.cool/2020/02/rain/',
  'https://pudding.cool/2019/10/laugh/',
  'https://demofestival.com/',
];
const referenceDescriptions = [
  "La forma en que el proyecto revela los resultados al desplazarse por la página inspiró la visualización de las palabras que más uso. A medida que avanza la historia, las palabras más frecuentes destacan en su contexto.",
  "Lo elegí por cómo permite explorar los datos sin interrumpir el recorrido. Me sirvió de referencia para mostrar la actividad de mi semana y permitir que se consulten las horas sin perder de vista el conjunto.",
  "Me interesa cómo la narrativa y los gráficos parten del propio tema, la risa en internet. Convertir expresiones escritas en una visualización clara e interactiva me inspiró a usar las letras en el gráfico que compara textos y preguntas.",
  "Es mi principal referente visual. La composición de sus páginas, el protagonismo de la tipografía, el contraste de color y el uso del movimiento me orientaron al definir la jerarquía visual y las interacciones de mi web."
];
const projectValues = [
  ['Expresar', 'Interpretar', 'Comunicar', 'Transmitir', 'Dialogar'],
  ['Dualidad', 'Jerarquía', 'Contraste', 'Oposición', 'Diferencia'],
  ['Secuencia', 'Regularidad', 'Patrones', 'Repetición', 'Ritmo'],
  ['Vínculo', 'Interacción', 'Conexión', 'Proximidad', 'Red'],
];
const projectTone = [
  ['Formal', 'Informal', 7],
  ['Minimalista', 'Expresivo', 7],
  ['Estático', 'Dinámico', 92],
  ['Racional', 'Emocional', 26],
  ['Directo', 'Experimental', 50],
  ['Sintético', 'Complejo', 19],
];

function showProjectPane(section) {
  const dialog = get('reference-dialog');
  if (dialog.open) dialog.close();
  for (const id of projectSections) get('project-' + id).hidden = id !== section;
  for (const link of document.querySelectorAll('.project-nav a')) {
    if (link.hash === '#memoria/' + section) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (section === 'datos' && !get('research-charts').hasChildNodes()) initResearchCharts();
  if (section === 'narrativa') {
    for (const wheel of document.querySelectorAll('.value-wheel')) {
      if (!wheel.dataset.ready) {
        wheel.scrollTop = Number(wheel.dataset.start) * wheel.firstElementChild.offsetHeight;
        wheel.dataset.ready = 'true';
      }
    }
  }
}

function updateProjectNarrative() {
  const scene = document.querySelector('.narrative-scroll');
  const menu = document.querySelector('.project-nav');
  const start = menu.getBoundingClientRect().bottom;
  scene.style.setProperty('--narrative-top', start + 'px');
  const slides = [...scene.querySelectorAll('[data-narrative-step]')];
  const stride = scene.querySelector('.narrative-spacers > div').offsetHeight;
  const index = Math.max(0, Math.min(slides.length - 1, Math.floor((start - scene.getBoundingClientRect().top) / (stride || 1))));
  slides.forEach((slide, position) => { slide.hidden = position !== index; });
  const revealAt = window.innerHeight * .74;
  for (const item of document.querySelectorAll('.open-questions li')) {
    item.classList.toggle('on-screen', item.getBoundingClientRect().top + item.offsetHeight * .15 < revealAt);
  }
}

function initProject() {
  const dialog = get('reference-dialog');
  const gallery = document.querySelector('.reference-gallery');
  const cards = [...gallery.querySelectorAll('[data-reference]')];
  const rotation = document.querySelector('.reference-rotation');
  let angle = Math.PI / 2;
  let previousTime;
  let paused = reduceMotion.matches;

  function positionCards() {
    cards.forEach((card, index) => {
      const position = angle + index * 2 * Math.PI / cards.length;
      const depth = (1 + Math.sin(position)) / 2;
      card.style.setProperty('--orbit-x', 50 + 34 * Math.cos(position) + '%');
      card.style.setProperty('--orbit-y', 47 + 23 * Math.sin(position) + '%');
      card.style.setProperty('--orbit-scale', .68 + .32 * depth);
      card.style.setProperty('--orbit-tilt', Math.cos(position) * 9 + 'deg');
      card.style.zIndex = String(Math.round(depth * 100));
    });
  }

  function updateRotation() {
    rotation.setAttribute('aria-pressed', paused);
    rotation.textContent = paused ? 'Reanudar giro' : 'Pausar giro';
  }
  rotation.addEventListener('click', () => {
    paused = !paused;
    updateRotation();
  });
  reduceMotion.addEventListener('change', event => {
    paused = event.matches;
    updateRotation();
  });
  function orbit(time) {
    if (!paused && !dialog.open && !gallery.closest('[hidden]') && !gallery.matches(':has(button:hover), :focus-within')) {
      angle += Math.min(time - (previousTime ?? time), 50) * (2 * Math.PI / 22000);
      positionCards();
    }
    previousTime = time;
    requestAnimationFrame(orbit);
  }
  updateRotation();
  positionCards();
  requestAnimationFrame(orbit);

  function showReference(button) {
    if (dialog.open) return;
    const image = button.querySelector('img');
    get('reference-preview').src = image.src;
    get('reference-title').textContent = button.lastElementChild.textContent;
    const index = Number(button.dataset.reference);
    get('reference-link').href = referenceLinks[index];
    get('reference-description').textContent = referenceDescriptions[index];
    dialog.showModal();
  }
  for (const button of document.querySelectorAll('[data-reference]')) {
    button.addEventListener('click', () => showReference(button));
  }
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  for (const values of projectValues) {
    const wheel = element('div', null, 'value-wheel');
    wheel.setAttribute('role', 'group');
    wheel.tabIndex = 0;
    const size = values.length;
    const middle = size * 2;
    const normalized = index => (index % size + size) % size;
    const options = Array.from({length: size * 5}, (_, index) => {
      const option = element('div', values[normalized(index)], 'value-option');
      option.setAttribute('aria-hidden', 'true');
      wheel.append(option);
      return option;
    });
    let selected = middle + 2;
    wheel.dataset.start = selected;
    function mark(index) {
      selected = index;
      wheel.setAttribute('aria-label', 'Valores de ' + values[2] + ' · ' + values[normalized(index)]);
      options.forEach((option, pos) => {
        option.classList.toggle('selected', index === pos);
        option.style.setProperty('--wheel-distance', Math.min(2, Math.abs(index - pos)));
      });
    }
    function select(index) {
      const step = options[0].offsetHeight;
      mark(index);
      wheel.scrollTo({top: index * step, behavior: reduceMotion.matches ? 'instant' : 'smooth'});
    }
    options.forEach((option, index) => option.addEventListener('click', () => select(index)));
    wheel.addEventListener('keydown', event => {
      if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      select(event.key === 'Home' ? middle : event.key === 'End' ? middle + size - 1
        : selected + (event.key === 'ArrowDown' ? 1 : -1));
    });
    wheel.addEventListener('scroll', () => {
      const step = options[0].offsetHeight;
      if (!step) return;
      const index = Math.round(wheel.scrollTop / step);
      if (index < size || index >= size * 4) {
        const next = middle + normalized(index);
        wheel.scrollTop += (next - index) * step;
        mark(next);
      } else {
        mark(index);
      }
    }, {passive: true});
    mark(selected);
    get('value-wheels').append(wheel);
  }

  for (const [left, right, target] of projectTone) {
    const label = element('label', null, 'tone-row');
    const slider = element('input');
    slider.type = 'range';
    slider.min = '0';
    slider.max = '100';
    slider.value = target;
    slider.setAttribute('aria-label', left + ' a ' + right);
    function paint() {
      const matched = Number(slider.value) === target;
      slider.classList.toggle('tone-match', matched);
      slider.setAttribute('aria-valuetext', matched ? 'Posición del proyecto' : slider.value + ' de 100 hacia ' + right);
    }
    slider.addEventListener('input', paint);
    slider.addEventListener('change', () => {
      if (Math.abs(Number(slider.value) - target) <= 3) slider.value = target;
      paint();
    });
    paint();
    label.append(element('span', left), slider, element('span', right));
    get('tone-list').append(label);
  }


}

function researchMedian(pairs) {
  const count = sum(pairs.map(([, quantity]) => quantity));
  if (!count) return {value: null, count};
  const first = Math.floor((count - 1) / 2);
  const last = Math.floor(count / 2);
  let cumulative = 0;
  let start;
  for (const [value, quantity] of pairs.sort((a, b) => a[0] - b[0])) {
    cumulative += quantity;
    if (start === undefined && cumulative > first) start = value;
    if (cumulative > last) return {value: (start + value) / 2, count};
  }
}

function researchBars(title, note, values, describe, selectedIndex) {
  const chart = section(title, note);
  chart.classList.add('research-chart');
  const strip = element('div', null, 'research-chart-scroll');
  const grid = element('div', null, 'research-bars');
  const readout = element('output', null, 'research-readout');
  const max = Math.max(1, ...values.filter(value => value != null));
  function select(index) {
    [...grid.children].forEach((button, pos) => button.setAttribute('aria-pressed', String(pos === index)));
    readout.textContent = describe(index);
  }
  values.forEach((value, hour) => {
    const button = element('button');
    button.type = 'button';
    button.setAttribute('aria-label', describe(hour));
    const bar = element('span', null, 'research-bar');
    bar.style.setProperty('--bar-height', (value == null ? 0 : Math.max(1, value / max * 100)) + '%');
    const plot = element('span', null, 'research-bar-space');
    plot.append(bar);
    button.append(plot, element('span', two(hour)));
    button.addEventListener('click', () => select(hour));
    grid.append(button);
  });
  select(selectedIndex);
  strip.append(grid);
  chart.append(strip, readout);
  return chart;
}

function researchRanking(title, data, wordView = false) {
  const chart = element('section', null, 'research-chart');
  chart.append(element('h2', title));
  const list = element('div', null, wordView ? 'research-rank research-rank-words' : 'research-rank');
  const readout = element('output', null, 'research-readout');
  const total = sum(overall.activity);
  function select(index) {
    [...list.children].forEach((button, pos) => button.setAttribute('aria-pressed', String(pos === index)));
    const [label, count] = data[index];
    readout.textContent = label + ' · ' + fmt.format(count) + (wordView ? ' apariciones' : ' mensajes · ' + percent(count / total * 100))
      + ' · ' + fmt.format(total) + ' mensajes propios';
  }
  data.forEach(([label, count], index) => {
    const button = element('button');
    button.type = 'button';
    button.style.setProperty('--rank-fill', count / data[0][1] * 100 + '%');
    button.append(element('span', label), element('strong', fmt.format(count)));
    button.addEventListener('click', () => select(index));
    list.append(button);
  });
  select(0);
  chart.append(list, readout);
  return chart;
}

function researchWeek() {
  const chart = section('Cómo cambia la semana', 'Mensajes por día de la semana y hora. Cada celda revela su recuento.');
  chart.classList.add('research-chart');
  const box = element('div', null, 'research-chart-scroll');
  const table = element('table', null, 'research-week');
  const head = table.createTHead().insertRow();
  head.append(element('th', 'Día'));
  for (const hour of hours) {
    const label = element('th', two(hour));
    label.scope = 'col';
    head.append(label);
  }
  const body = table.createTBody();
  const readout = element('output', null, 'research-readout');
  let selected;
  overall.weekly.forEach((counts, day) => {
    const row = body.insertRow();
    const label = element('th', days[day]);
    label.scope = 'row';
    row.append(label);
    counts.forEach((count, hour) => {
      const button = element('button');
      button.type = 'button';
      button.style.backgroundColor = weekColor(count);
      const text = days[day] + ' · ' + hourLabel(hour) + ' · ' + fmt.format(count) + ' mensajes';
      button.setAttribute('aria-label', text);
      button.setAttribute('aria-pressed', 'false');
      function select() {
        selected?.setAttribute('aria-pressed', 'false');
        button.setAttribute('aria-pressed', 'true');
        selected = button;
        readout.textContent = text;
      }
      button.addEventListener('pointerenter', select);
      button.addEventListener('focus', select);
      button.addEventListener('click', select);
      row.insertCell().append(button);
      if (day === 0 && hour === 20) select();
    });
  });
  box.append(table);
  chart.append(box, readout);
  return chart;
}

function initResearchCharts() {
  const peak = overall.activity.indexOf(Math.max(...overall.activity));
  const types = new Map();
  for (const chat of chats) {
    for (const {type, count} of chat.observations) types.set(type, (types.get(type) ?? 0) + count);
  }
  const rankedTypes = [...types].sort((a, b) => b[1] - a[1]);
  const medians = metric => hours.map(hour => researchMedian(chats.flatMap(chat => chat.bins[hour][metric])));
  const lengths = medians('length');
  const delays = medians('delay');
  const range = hour => hourLabel(hour) + '–' + two(hour) + ':59';
  const describe = (data, unit) => hour => {
    const {value, count} = data[hour];
    return range(hour) + ' · ' + (value == null ? 'Sin observaciones' : fmt.format(value) + ' ' + unit + ' · n = ' + fmt.format(count));
  };
  get('research-charts').append(
    researchBars('Cuándo escribo', 'Mayor actividad · ' + hourLabel(peak) + ' · ' + fmt.format(overall.activity[peak]) + ' mensajes por hora.',
      overall.activity, hour => range(hour) + ' · ' + fmt.format(overall.activity[hour]) + ' mensajes', peak),
    researchRanking('Qué palabras uso más',
      overall.words.filter(([, count]) => count >= 2).slice(0, 15), true),
    researchRanking('Cómo me comunico',
      rankedTypes),
    researchBars('Cuánto escribo', 'Mediana de caracteres por mensaje de texto propio. Selecciona una hora para ver el tamaño de la muestra.',
      lengths.map(entry => entry.value), describe(lengths, 'caracteres'), 12),
    researchBars('Cuánto tardo en responder', 'Mediana de minutos hasta el siguiente mensaje consecutivo cuando lo envío yo. Selecciona una hora para consultar el tamaño de la muestra.',
      delays.map(entry => entry.value), describe(delays, 'min'), 3),
    researchWeek(),
  );
}
