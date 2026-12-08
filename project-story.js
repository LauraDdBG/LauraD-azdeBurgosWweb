const projectSections = ['pregunta', 'referentes', 'narrativa', 'datos', 'conclusiones'];
const referenceLinks = [
  'https://pudding.cool/2026/07/essential-words/',
  'https://pudding.cool/2020/02/rain/',
  'https://pudding.cool/2019/10/laugh/',
  'https://demofestival.com/',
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
    if (link.hash === '#proyecto/' + section) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
  }
  if (section === 'datos' && !get('research-charts').hasChildNodes()) initResearchCharts();
  if (section === 'narrativa') {
    for (const wheel of document.querySelectorAll('.value-wheel')) {
      if (!wheel.dataset.ready) {
        wheel.scrollTop = wheel.children[2].offsetTop - wheel.children[0].offsetTop;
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
}

function initProject() {
  const dialog = get('reference-dialog');
  let hoverTimer;
  let suppressHover = false;
  function showReference(button) {
    if (dialog.open) return;
    const image = button.querySelector('img');
    get('reference-preview').src = image.src;
    get('reference-title').textContent = button.querySelector('span').textContent;
    get('reference-link').href = referenceLinks[Number(button.dataset.reference)];
    dialog.showModal();
  }
  for (const button of document.querySelectorAll('[data-reference]')) {
    button.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && !suppressHover) hoverTimer = setTimeout(() => showReference(button), 160);
    });
    button.addEventListener('pointerleave', () => {
      clearTimeout(hoverTimer);
      suppressHover = false;
    });
    button.addEventListener('click', () => {
      clearTimeout(hoverTimer);
      showReference(button);
    });
  }
  dialog.addEventListener('close', () => {
    suppressHover = true;
    setTimeout(() => { suppressHover = false; }, 250);
  });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });

  for (const values of projectValues) {
    const wheel = element('div', null, 'value-wheel');
    wheel.setAttribute('role', 'group');
    wheel.setAttribute('aria-label', values[2]);
    const options = values.map(value => {
      const button = element('button', value);
      button.type = 'button';
      wheel.append(button);
      return button;
    });
    function mark(index) {
      options.forEach((button, pos) => {
        button.setAttribute('aria-pressed', String(index === pos));
        button.tabIndex = index === pos ? 0 : -1;
        button.style.setProperty('--wheel-distance', Math.min(2, Math.abs(index - pos)));
      });
    }
    function select(index, focus) {
      const option = options[index];
      const top = option.offsetTop - options[0].offsetTop;
      wheel.scrollTo({top, behavior: reduceMotion.matches ? 'instant' : 'smooth'});
      mark(index);
      if (focus) option.focus({preventScroll: true});
    }
    options.forEach((button, index) => {
      button.addEventListener('click', () => select(index, false));
      button.addEventListener('keydown', event => {
        if (!['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) return;
        event.preventDefault();
        const next = event.key === 'Home' ? 0 : event.key === 'End' ? options.length - 1
          : Math.min(options.length - 1, Math.max(0, index + (event.key === 'ArrowDown' ? 1 : -1)));
        select(next, true);
      });
    });
    wheel.addEventListener('scroll', () => {
      const index = Math.round(wheel.scrollTop / options[0].offsetHeight);
      if (options[index]) mark(index);
    }, {passive: true});
    mark(2);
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
    function paint(dragging = false) {
      const matched = Number(slider.value) === target;
      slider.classList.toggle('tone-match', matched && !dragging);
      slider.setAttribute('aria-valuetext', matched ? 'Posición del proyecto' : slider.value + ' de 100 hacia ' + right);
    }
    slider.addEventListener('input', () => paint(true));
    slider.addEventListener('change', () => {
      if (Math.abs(Number(slider.value) - target) <= 3) slider.value = target;
      paint();
    });
    paint();
    label.append(element('span', left), slider, element('span', right));
    get('tone-list').append(label);
  }

  if ('IntersectionObserver' in window && !reduceMotion.matches) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('on-screen');
        observer.unobserve(entry.target);
      }
    }, {threshold: .4});
    for (const item of document.querySelectorAll('.open-questions li')) {
      item.classList.add('reveal-question');
      observer.observe(item);
    }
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

function researchRanking(title, note, data, wordView = false) {
  const chart = section(title, note);
  chart.classList.add('research-chart');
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
    researchRanking('Qué palabras uso más', 'Frecuencias de términos comunes en castellano y catalán dentro de un vocabulario cerrado. Se muestran términos con dos apariciones o más.',
      overall.words.filter(([, count]) => count >= 2).slice(0, 15), true),
    researchRanking('Cómo me comunico', 'Clasificación por rasgos observables. Cada mensaje cuenta una vez por prioridad: registro omitido, enlace, solo emojis y signos, pregunta, texto con emoji y texto.',
      rankedTypes),
    researchBars('Cuánto escribo', 'Mediana de caracteres por mensaje de texto propio. Selecciona una hora para ver el tamaño de la muestra.',
      lengths.map(entry => entry.value), describe(lengths, 'caracteres'), 12),
    researchBars('Cuánto tardo en responder', 'Mediana de minutos hasta el siguiente mensaje consecutivo cuando lo envío yo. Selecciona una hora para consultar el tamaño de la muestra.',
      delays.map(entry => entry.value), describe(delays, 'min'), 3),
    researchWeek(),
  );
}
