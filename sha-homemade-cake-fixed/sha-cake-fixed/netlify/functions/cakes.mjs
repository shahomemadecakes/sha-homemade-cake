import { getStore } from '@netlify/blobs';

const STORE_NAME = 'sha-homemade-cake';
const COLLECTION_KEY = 'collection.json';

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }
  });
}

async function readCakes(store) {
  return (await store.get(COLLECTION_KEY, { type: 'json', consistency: 'strong' })) || [];
}

export default async (request) => {
  try {
    const store = getStore(STORE_NAME, { region: 'ap-southeast-1' });
    if (request.method === 'GET') {
      const cakes = await readCakes(store);
      return json({ cakes: Array.isArray(cakes) ? cakes : [] });
    }
    if (request.method !== 'POST') return json({ error: 'Method not allowed.' }, 405);

    const expected = process.env.CAKE_ADMIN_PASSWORD;
    const supplied = request.headers.get('x-admin-password') || '';
    if (!expected) return json({ error: 'The website owner must finish the Netlify password setup first.' }, 503);
    if (supplied !== expected) return json({ error: 'Incorrect owner password.' }, 401);

    const body = await request.json();
    let cakes = await readCakes(store);
    if (!Array.isArray(cakes)) cakes = [];

    if (body.action === 'auth') {
      return json({ cakes });
    } else if (body.action === 'add') {
      const cake = body.cake;
      if (!cake || typeof cake.name !== 'string' || !cake.name.trim() || typeof cake.photo !== 'string' || !cake.photo.startsWith('data:image/')) {
        return json({ error: 'Please provide a cake name and a valid photo.' }, 400);
      }
      if (cake.photo.length > 3_000_000) return json({ error: 'That photo is too large. Please use an image under 2 MB.' }, 413);
      cakes = [{
        id: String(cake.id || Date.now()),
        name: cake.name.trim().slice(0, 70),
        description: String(cake.description || '').slice(0, 180),
        price: String(cake.price || 'Contact for price').slice(0, 30),
        photo: cake.photo
      }, ...cakes];
    } else if (body.action === 'delete') {
      cakes = cakes.filter(cake => String(cake.id) !== String(body.id));
    } else if (body.action === 'import') {
      if (!Array.isArray(body.cakes)) return json({ error: 'No cakes were provided for import.' }, 400);
      const existingIds = new Set(cakes.map(c => String(c.id)));
      let imported = 0;
      for (const cake of body.cakes.slice(0, 100)) {
        if (!cake || !cake.name || typeof cake.photo !== 'string' || !cake.photo.startsWith('data:image/')) continue;
        const id = String(cake.id || `${Date.now()}-${imported}`);
        if (existingIds.has(id)) continue;
        if (cake.photo.length > 3_000_000) continue;
        cakes.push({ id, name: String(cake.name).slice(0, 70), description: String(cake.description || '').slice(0, 180), price: String(cake.price || 'Contact for price').slice(0, 30), photo: cake.photo });
        existingIds.add(id);
        imported++;
      }
      await store.set(COLLECTION_KEY, JSON.stringify(cakes), { contentType: 'application/json' });
      return json({ cakes, imported });
    } else {
      return json({ error: 'Unknown action.' }, 400);
    }

    await store.set(COLLECTION_KEY, JSON.stringify(cakes), { contentType: 'application/json' });
    return json({ cakes });
  } catch (error) {
    console.error('Cake collection function error:', error);
    return json({ error: 'The online cake service could not complete that request. Please try again.' }, 500);
  }
};
