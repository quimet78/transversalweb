(() => {
  'use strict';
  const app = document.getElementById('archive-app');
  const original = document.getElementById('original-archive');
  const nodes = [...document.querySelectorAll('main .story')];
  if (!app || !original || !nodes.length) return;

  const normal = value => value.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const topics = {
    cultura: ['cultura', 'teatre', 'musica', 'concert', 'cinema', 'exposicio', 'festa major'],
    esports: ['esport', 'futbol', 'basquet', 'waterpolo', 'competicio'],
    barri: ['barri', 'vein', 'placa', 'carrer', 'associacio'],
    societat: ['societat', 'ajuntament', 'districte', 'politica', 'educacio', 'habitatge']
  };
  const stories = nodes.map((node, index) => {
    const title = node.querySelector('h2')?.textContent.trim() || 'Notícia de l’arxiu';
    const date = node.querySelector('.eyebrow')?.textContent.trim() || 'Data no disponible';
    const year = date.match(/\b(?:19|20)\d{2}\b/)?.[0] || '';
    const paragraphs = [...node.querySelectorAll('p:not(.eyebrow)')];
    const excerpt = paragraphs.map(p => p.textContent.trim()).find(t => t && t !== 'Transversal') || '';
    const section = node.closest('section.archive');
    return {node, title, date, year, excerpt, text: normal(node.textContent), id: `noticia-${index + 1}`, section: section?.id || ''};
  });
  const years = [...new Set(stories.map(s => s.year).filter(Boolean))].sort().reverse();
  app.innerHTML = `<form class="filters" role="search"><label>Cerca a les notícies<input type="search" name="q" placeholder="Un lloc, una persona, una paraula..." autocomplete="off"></label><label>Any<select name="year"><option value="">Tots els anys</option>${years.map(y => `<option value="${y}">${y}</option>`).join('')}<option value="unknown">Sense any identificat</option></select></label><label>Explora per tema<select name="topic"><option value="">Tots els temes</option><option value="cultura">Cultura i festes</option><option value="esports">Esports</option><option value="barri">Vida de barri</option><option value="societat">Societat i política</option></select></label></form><p class="filter-help">Els temes són cerques orientatives per paraules; una notícia pot aparèixer en més d’un tema.</p><div class="results-bar"><p id="results-count" role="status" aria-live="polite"></p><button class="reset" type="button">Neteja els filtres</button></div><div class="results-list"></div><div class="pagination"><button class="previous" type="button">← Anterior</button><span class="page-number"></span><button class="next" type="button">Següent →</button></div>`;
  const form = app.querySelector('form');
  const search = form.elements.q, year = form.elements.year, topic = form.elements.topic;
  const results = app.querySelector('.results-list');
  const count = app.querySelector('#results-count');
  const previous = app.querySelector('.previous'), next = app.querySelector('.next');
  const pageNumber = app.querySelector('.page-number');
  const perPage = 24;
  let page = 0;
  const filtered = () => {
    const words = normal(search.value.trim()).split(/\s+/).filter(Boolean);
    return stories.filter(s => words.every(w => s.text.includes(w)) && (!year.value || (year.value === 'unknown' ? !s.year : s.year === year.value)) && (!topic.value || topics[topic.value].some(w => s.text.includes(w))));
  };
  function render() {
    const found = filtered();
    const pages = Math.max(1, Math.ceil(found.length / perPage));
    page = Math.max(0, Math.min(page, pages - 1));
    const fragment = document.createDocumentFragment();
    found.slice(page * perPage, (page + 1) * perPage).forEach(s => {
      const details = document.createElement('details');
      details.className = 'result-card'; details.id = s.id;
      const summary = document.createElement('summary');
      const date = document.createElement('p'); date.className = 'eyebrow'; date.textContent = s.date;
      const heading = document.createElement('h3'); heading.textContent = s.title;
      const excerpt = document.createElement('p'); excerpt.className = 'excerpt'; excerpt.textContent = s.excerpt.length > 170 ? s.excerpt.slice(0, 167).trimEnd() + '…' : s.excerpt;
      const more = document.createElement('span'); more.className = 'read-more'; more.textContent = 'Llegeix la notícia ↓';
      summary.append(date, heading, excerpt, more);
      const link = document.createElement('a'); link.className = 'story-link'; link.href = `#${s.id}`; link.textContent = 'Enllaç a aquesta notícia';
      details.append(summary, s.node, link); fragment.append(details);
    });
    if (!found.length) { const empty = document.createElement('p'); empty.className = 'no-results'; empty.textContent = 'No hem trobat cap notícia amb aquests filtres. Prova altres paraules o amplia la cerca.'; fragment.append(empty); }
    results.replaceChildren(fragment);
    count.textContent = `${found.length} ${found.length === 1 ? 'notícia trobada' : 'notícies trobades'}${found.length ? ` · ${page * perPage + 1}–${Math.min((page + 1) * perPage, found.length)}` : ''}`;
    pageNumber.textContent = `Pàgina ${page + 1} de ${pages}`;
    previous.disabled = page === 0; next.disabled = page >= pages - 1;
  }
  form.addEventListener('submit', event => event.preventDefault());
  form.addEventListener('input', () => { page = 0; render(); });
  form.addEventListener('change', () => { page = 0; render(); });
  app.querySelector('.reset').addEventListener('click', () => { form.reset(); page = 0; render(); search.focus(); });
  previous.addEventListener('click', () => { page--; render(); count.scrollIntoView({block:'start'}); });
  next.addEventListener('click', () => { page++; render(); count.scrollIntoView({block:'start'}); });
  function followHash() {
    const hash = decodeURIComponent(location.hash.slice(1));
    let target = stories.find(s => s.id === hash);
    if (!target && hash) target = stories.find(s => s.section === hash);
    if (!target) return;
    form.reset(); page = Math.floor(stories.indexOf(target) / perPage); render();
    const card = document.getElementById(target.id);
    if (card) { card.open = true; card.scrollIntoView({block:'start'}); }
  }
  render();
  document.getElementById('archive-count').textContent = `${stories.length} notícies disponibles`;
  // Sections appended by future archive updates are included too.
  nodes.forEach(node => { const section = node.closest('section.archive'); if (section) section.hidden = true; });
  original.hidden = true;
  app.hidden = false;
  window.addEventListener('hashchange', followHash);
  followHash();
})();
