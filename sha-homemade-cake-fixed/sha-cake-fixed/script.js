const cakeGrid = document.getElementById('cakeGrid');
const emptyNote = document.getElementById('emptyNote');
const dialog = document.getElementById('adminDialog');
const form = document.getElementById('cakeForm');
const statusText = document.getElementById('adminStatus');
const STORAGE_KEY = 'shaHomemadeCakeCollectionV1';
const WHATSAPP = '94771715121';
let cakes = [];
let adminPassword = '';

function orderUrl(name) {
  const msg = `Hello Sha Homemade Cake! I would like to ask about ordering ${name}.`;
  return `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(msg)}`;
}

async function loadCakes() {
  try {
    const response = await fetch('/.netlify/functions/cakes');
    if (!response.ok) throw new Error('Could not load the online cake collection.');
    const data = await response.json();
    cakes = Array.isArray(data.cakes) ? data.cakes : [];
    renderCakes();
  } catch (error) {
    emptyNote.hidden = false;
    emptyNote.textContent = 'The online cake collection is not connected yet. Please try again after the website owner finishes setup.';
    console.error(error);
  }
}

function renderCakes() {
  cakeGrid.innerHTML = '';
  emptyNote.hidden = cakes.length !== 0;
  if (!cakes.length) emptyNote.textContent = 'Our cake collection is being prepared. Please check back soon!';

  cakes.forEach(cake => {
    const card = document.createElement('article');
    card.className = 'cake-card';
    const photo = document.createElement('div');
    photo.className = 'cake-photo';
    if (cake.photo) {
      const img = document.createElement('img');
      img.src = cake.photo;
      img.alt = cake.name;
      img.loading = 'lazy';
      photo.appendChild(img);
    } else {
      const span = document.createElement('span');
      span.className = 'cake-placeholder';
      span.textContent = '🎂';
      photo.appendChild(span);
    }

    const info = document.createElement('div');
    info.className = 'cake-info';
    const title = document.createElement('h3');
    title.textContent = cake.name;
    const desc = document.createElement('p');
    desc.textContent = cake.description || 'A homemade cake made with care and love.';
    const bottom = document.createElement('div');
    bottom.className = 'cake-bottom';
    const price = document.createElement('span');
    price.className = 'cake-price';
    price.textContent = cake.price || 'Contact for price';
    const link = document.createElement('a');
    link.className = 'order-small';
    link.href = orderUrl(cake.name);
    link.target = '_blank';
    link.rel = 'noopener';
    link.textContent = 'Ask / Order ↗';
    bottom.append(price, link);
    info.append(title, desc, bottom);

    if (adminPassword) {
      const del = document.createElement('button');
      del.className = 'delete-cake';
      del.type = 'button';
      del.textContent = 'Remove';
      del.addEventListener('click', async () => {
        if (!confirm(`Remove “${cake.name}” from the online cake collection?`)) return;
        try {
          const response = await fetch('/.netlify/functions/cakes', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-admin-password': adminPassword },
            body: JSON.stringify({ action: 'delete', id: cake.id })
          });
          const result = await response.json();
          if (!response.ok) throw new Error(result.error || 'Could not remove this cake.');
          cakes = result.cakes;
          renderCakes();
        } catch (error) { alert(error.message); }
      });
      info.appendChild(del);
    }
    card.append(photo, info);
    cakeGrid.appendChild(card);
  });
}

function readPhoto(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error('Could not read this photo. Please try another one.'));
    reader.readAsDataURL(file);
  });
}

async function postAction(payload, password) {
  const response = await fetch('/.netlify/functions/cakes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-admin-password': password },
    body: JSON.stringify(payload)
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.error || 'Something went wrong.');
  return result;
}

document.getElementById('adminOpen').addEventListener('click', () => {
  statusText.textContent = '';
  dialog.showModal();
});
document.getElementById('dialogClose').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });

form.addEventListener('submit', async event => {
  event.preventDefault();
  const data = new FormData(form);
  const file = data.get('photo');
  const password = String(data.get('adminPassword') || '');
  if (!file || !file.type.startsWith('image/')) { statusText.textContent = 'Please choose a cake photo.'; return; }
  if (file.size > 2 * 1024 * 1024) { statusText.textContent = 'Please choose a photo smaller than 2 MB.'; return; }
  statusText.textContent = 'Uploading your cake to the online collection…';
  try {
    const cake = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: String(data.get('name') || '').trim(),
      description: String(data.get('description') || '').trim(),
      price: String(data.get('price') || '').trim() || 'Contact for price',
      photo: await readPhoto(file)
    };
    const result = await postAction({ action: 'add', cake }, password);
    adminPassword = password;
    cakes = result.cakes;
    renderCakes();
    form.reset();
    statusText.textContent = 'Cake saved online! Your customers can now see it.';
  } catch (error) {
    statusText.textContent = error.message;
  }
});

document.getElementById('unlockManagement').addEventListener('click', async () => {
  const password = String(form.elements.adminPassword.value || '');
  if (!password) { statusText.textContent = 'Enter your owner password first.'; return; }
  try {
    const result = await postAction({ action: 'auth' }, password);
    adminPassword = password;
    cakes = result.cakes;
    renderCakes();
    statusText.textContent = 'Cake management unlocked for this browser session.';
  } catch (error) { statusText.textContent = error.message; }
});

document.getElementById('importCakes').addEventListener('click', async () => {
  const password = String(form.elements.adminPassword.value || '');
  if (!password) { statusText.textContent = 'Enter your owner password first.'; return; }
  let localCakes;
  try { localCakes = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch { localCakes = []; }
  localCakes = Array.isArray(localCakes) ? localCakes.filter(c => c && !c.sample && c.name && c.photo) : [];
  if (!localCakes.length) { statusText.textContent = 'No previously saved cakes were found in this browser.'; return; }
  statusText.textContent = `Importing ${localCakes.length} cake(s)…`;
  try {
    const result = await postAction({ action: 'import', cakes: localCakes }, password);
    adminPassword = password;
    cakes = result.cakes;
    renderCakes();
    statusText.textContent = `${result.imported} cake(s) imported to the online collection.`;
  } catch (error) { statusText.textContent = error.message; }
});

document.getElementById('menuToggle').addEventListener('click', () => document.getElementById('mainNav').classList.toggle('open'));
document.querySelectorAll('#mainNav a').forEach(a => a.addEventListener('click', () => document.getElementById('mainNav').classList.remove('open')));
document.getElementById('year').textContent = new Date().getFullYear();
loadCakes();
