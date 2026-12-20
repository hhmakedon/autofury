const menu = document.querySelector('.menu-toggle');
const nav = document.querySelector('#site-nav');

function setMenu(open) {
  menu.setAttribute('aria-expanded', String(open));
  menu.textContent = open ? 'Close menu' : 'Menu';
}

menu.hidden = false;
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') === 'false'));
nav.addEventListener('click', () => setMenu(false));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    menu.focus();
  }
});

const sticky = document.querySelector('.sticky-cta');
if (sticky) {
  const updateSticky = () => sticky.classList.toggle('visible', window.scrollY > 400);
  updateSticky();
  window.addEventListener('scroll', updateSticky, { passive: true });
}

const zipPattern = /^[0-9]{5}(-[0-9]{4})?$/;
const quote = document.querySelector('#quote-form');
if (quote) {
  const fieldsets = Array.from(quote.querySelectorAll('fieldset[data-step]'));
  const progress = quote.querySelector('.quote-progress');
  const status = quote.querySelector('#quote-status');
  const back = quote.querySelector('#quote-back');
  const next = quote.querySelector('#quote-next');
  const submit = quote.querySelector('#quote-submit');
  const summary = document.querySelector('#quote-summary');
  const query = new URLSearchParams(location.search);
  let step = 0;

  const read = (name) => quote.elements.namedItem(name).value.trim();

  function updateSummary() {
    const route = [read('pickup_zip'), read('delivery_zip')];
    const vehicle = ['car_year', 'car_make', 'car_model'].map(read).filter(Boolean).join(' ');
    summary.querySelector('[data-summary="route"]').textContent = route.some(Boolean)
      ? (route[0] || 'Pickup ZIP') + ' to ' + (route[1] || 'Delivery ZIP')
      : 'Pending';
    summary.querySelector('[data-summary="vehicle"]').textContent = vehicle || 'Pending';
    summary.querySelector('[data-summary="transport"]').textContent = read('transport_type') || 'Pending';
  }

  function showStep(index, moveFocus = true) {
    step = index;
    fieldsets.forEach((item, i) => { item.hidden = i !== step; });
    Array.from(progress.children).forEach((item, i) => {
      item.classList.toggle('done', i < step);
      if (i === step) item.setAttribute('aria-current', 'step');
      else item.removeAttribute('aria-current');
    });
    back.hidden = step === 0;
    next.hidden = step === fieldsets.length - 1;
    submit.hidden = !next.hidden;
    status.textContent = 'Step ' + (step + 1) + ' of ' + fieldsets.length;
    if (moveFocus) {
      const legend = fieldsets[step].querySelector('legend');
      legend.tabIndex = -1;
      legend.focus({ preventScroll: true });
      quote.scrollIntoView({ block: 'start' });
    }
  }

  function firstInvalid(index) {
    return Array.from(fieldsets[index].querySelectorAll('input, textarea'))
      .find((field) => !field.validity.valid);
  }

  function advance() {
    const invalid = firstInvalid(step);
    if (invalid) invalid.reportValidity();
    else showStep(step + 1);
  }

  for (const name of ['pickup_zip', 'delivery_zip']) {
    const value = query.get(name)?.trim();
    if (zipPattern.test(value || '')) quote.elements.namedItem(name).value = value;
  }
  for (const radio of quote.querySelectorAll('[name="transport_type"]')) {
    radio.checked = radio.value.toLowerCase() === query.get('type')?.toLowerCase();
  }

  quote.noValidate = true;
  progress.hidden = false;
  status.hidden = false;
  summary.hidden = false;
  showStep(read('pickup_zip') && read('delivery_zip') ? 1 : 0, false);
  updateSummary();

  quote.addEventListener('input', updateSummary);
  back.addEventListener('click', () => showStep(step - 1));
  next.addEventListener('click', advance);
  quote.addEventListener('submit', (event) => {
    if (step < fieldsets.length - 1) {
      event.preventDefault();
      advance();
      return;
    }
    for (let index = 0; index < fieldsets.length; index++) {
      const invalid = firstInvalid(index);
      if (invalid) {
        event.preventDefault();
        showStep(index);
        invalid.reportValidity();
        return;
      }
    }
  });
}

document.querySelectorAll('form[method="post"]').forEach((form) => {
  form.addEventListener('submit', (event) => {
    if (form.elements.namedItem('_honey').value.trim()) event.preventDefault();
  });
});

const gallery = document.querySelector('#transport-gallery');
const viewer = document.querySelector('.gallery-dialog');
if (gallery && viewer && typeof viewer.showModal === 'function') {
  const photos = Array.from(gallery.querySelectorAll('.photo-link'));
  const photo = viewer.querySelector('#gallery-preview');
  const count = viewer.querySelector('#photo-count');
  let selected = 0;

  function showPhoto(index) {
    selected = (index + photos.length) % photos.length;
    photo.src = photos[selected].href;
    photo.alt = photos[selected].querySelector('img').alt;
    count.textContent = (selected + 1) + ' of ' + photos.length;
  }

  gallery.addEventListener('click', (event) => {
    const link = event.target.closest('.photo-link');
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showPhoto(photos.indexOf(link));
    viewer.showModal();
  });
  viewer.querySelector('[data-viewer="close"]').addEventListener('click', () => viewer.close());
  viewer.querySelector('[data-viewer="previous"]').addEventListener('click', () => showPhoto(selected - 1));
  viewer.querySelector('[data-viewer="next"]').addEventListener('click', () => showPhoto(selected + 1));
  viewer.addEventListener('keydown', (event) => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault();
      showPhoto(selected + (event.key === 'ArrowLeft' ? -1 : 1));
    }
  });
  viewer.addEventListener('click', (event) => {
    if (event.target === viewer) {
      const bounds = viewer.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right ||
          event.clientY < bounds.top || event.clientY > bounds.bottom) viewer.close();
    }
  });
  viewer.addEventListener('close', () => photos[selected].focus({ preventScroll: true }));
}
