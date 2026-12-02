SHA HOMEMADE CAKE - ONLINE CAKE COLLECTION SETUP

WHAT THIS FIX DOES
- Stores cake details and photos in Netlify Blobs (shared online storage).
- Customers can view the same cake collection on any device.
- Adding/removing cakes requires the owner password.
- Keeps the existing website design and logo.

IMPORTANT: the new collection will be empty until you import your old cakes or add cakes again.
Your old cakes are stored in the browser that originally added them. After deploying this version,
open the site on that same browser/device, click + Add a cake, enter the owner password, then click
"Import cakes saved on this device". Keep that browser's site data intact until the import succeeds.

DEPLOYMENT
1. Connect this entire project folder to a GitHub repository and import that repository in Netlify.
   The project has a public/ folder for the website and netlify/functions/ for the backend. Do not
   upload only the public/ folder; the backend function and package.json are required.
2. In Netlify, open your site dashboard -> Site configuration -> Environment variables.
3. Add an environment variable named CAKE_ADMIN_PASSWORD and set a strong private password.
   Do not share this password with customers.
4. Trigger a new deploy after adding the environment variable. Netlify Blobs is available to the
   deployed Netlify site; no separate database account is needed.
5. Open the live site and test by adding a cake with its name, description, price and photo.
6. Open the site in a private/incognito window or another phone. The cake should be visible there.

OWNER ACCESS
The + Add a cake dialog asks for the owner password. Use “Unlock cake management” with the owner password to show Remove buttons in that browser session.
The password is not saved in browser storage; after a page refresh, unlock again. The password is checked by the server function, not hard-coded in JS.

PHOTO SIZE
For reliable uploads, use photos smaller than 2 MB each.
