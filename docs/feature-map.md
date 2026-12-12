# Carte des parcours Nichefield

Lecture du 12 décembre 2026. `GET /api/health` répond `{"app":"Nichefield","status":"ok","stage":"public-beta","version":"v3.6.1"}`.

Deux surfaces. Ne pas les comparer entre elles.

- **Production.** Worker `src/worker.js`. Invité : `/` et `/welcome` sont la page marketing. L’espace de travail est `GET /app` (fichier servi par le binding ASSETS). Avec un cookie de session, `GET /` sert ce même fichier. `public/` dans ce dépôt ne contient que les images et `robots.txt` : le HTML de `/app` n’y est pas. Les textes d’app ci-dessous viennent du document servi par `https://nichefield.aisellerdigital.com/app` et des handlers du worker.
- **Standalone.** `standalone/Nichefield.html`, ouvert en fichier local. Pas de Whop. Interface en anglais sur Discover, Shortlist, Brief studio et Data, et en français sur « Analyse de niches ».

`?lang=` ne change rien. Les documents de `/?lang=en`, `/?lang=fr` et `/welcome` sont identiques. L’app lit seulement `topic` et `market`.

Chaque fiche : entrée, clics, **Attendu**, API, Whop. « Code seul » = pas de session Whop de test ; rien n’a été inventé au-delà du code et du HTML servi.

## Index

| ID | Parcours | Whop | Preuve du 12 déc. 2026 |
| --- | --- | --- | --- |
| M01 | Accueil invité | non | capture |
| M02 | How it works | non | capture |
| M03 | Sources | non | capture |
| M04 | Pricing | non | capture |
| M05 | FAQ | non | capture |
| M06 | Plans invité | non | capture |
| M07 | Échec de connexion | non | capture |
| M08 | Mentions légales | non | capture recadrée |
| M09 | Conditions | non | capture recadrée |
| M10 | Confidentialité | non | capture recadrée |
| M11 | `?lang=` ignoré | non | même document que M01 |
| M12 | Chemin inconnu | non | capture |
| M13 | Boutons Sign in / Start free trial | non pour le bouton ; la suite est Whop | boutons en capture ; redirection code + HTTP 303, sans capture |
| A01 | Research invité | non | capture |
| A02 | Recherche sans plan | non | capture |
| A03 | Sujet trop long | non | capture |
| A04 | `?market=` | non | capture |
| A05 | Idea board | non pour la grille ; un clic de recherche exige un plan | capture |
| A06 | Trending now, flux OK | non | capture |
| A07 | Trending now, source en erreur | non | capture |
| A08 | Niches verrouillé | écran visible sans session ; le contenu exige un plan | capture |
| A09 | Product Studio verrouillé | idem | capture |
| A10 | Compare vide | non | capture |
| A11 | Shortlist vide | non | capture |
| A12 | Hash inconnu | non | capture |
| W01–W16 | Session, recherche, fiches, exports, studio rempli | oui | code seul |
| S01–S08 | Standalone cliqué | non | capture |
| S09–S14 | Standalone non cliqué jusqu’au bout | non | code seul |

## Production — marketing

### M01 — Accueil invité

- **Entrée :** `https://nichefield.aisellerdigital.com/` ou `https://nichefield.aisellerdigital.com/?lang=en`. Le hash `#research` ne change pas cette page tant qu’il n’y a pas de cookie `session`.
- **Clics :** ouvrir l’URL. Ne pas suivre « Start your free trial ».
- **Whop :** non.
- **API :** aucune. HTML de `landingPage`.
- **Attendu :** title `Nichefield | Spot what sells next. Be first to market.` Nav : `How it works`, `Pricing`, `Sign in`, bouton `Start free trial`. Eyebrow `TREND, NICHE & PRODUCT FINDER`. Titre `Spot what sells next.` / `Be first to market.` Bouton `Start your free trial`, lien `See how it works`, ligne `3 days · 5 full searches · no card needed to start`. Plus bas, sans ancre : `What you get` avec `Opportunity Score`, `Competitor flaws`, `Emerging niches`. Pied : `Plans`, `Legal notice`, `Terms of service`, `Privacy policy`.

### M02 — How it works

- **Entrée :** `/welcome#how` (ou `/#how` en invité).
- **Clics :** `See how it works` ou `How it works`.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `How it works`. Cartes `1. Type a seed`, `2. Get scored ideas`, `3. Launch first`.

### M03 — Sources

- **Entrée :** `/welcome#sources`.
- **Clics :** descendre jusqu’au tableau.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `Where the numbers come from`. En-têtes `Signal`, `Source`, `What it measures`. Lignes Demand / Google search suggestions, Competition / Etsy Open API, Competitor weakness / Etsy Open API reviews, Momentum / Wikipedia pageviews, Trending now / Google Trends daily feed. Phrase `Nichefield shows research signals, not sales forecasts.`

### M04 — Pricing

- **Entrée :** `/welcome#pricing`.
- **Clics :** `Pricing`.
- **Whop :** non pour lire ; les boutons payants ouvrent un checkout Whop.
- **API :** aucune. Les URL de checkout viennent des variables d’environnement, pas du dépôt.
- **Attendu :** `Simple pricing`. Cartes `Free trial` `$0` `for 3 days` (`5 full searches`, `Every source and every Pro feature`, `No card needed to start`, bouton `Start free trial`) ; `Basic` `$9` `/ month`, `or $90 / year (2 months free)`, `Up to 15 searches a day` ; `Pro` avec pastille `Most complete`, `$19` `/ month`, `or $190 / year (2 months free)`, `Up to 40 searches a day`. Boutons `Choose Basic monthly`, `Choose Basic yearly`, `Choose Pro monthly`, `Choose Pro yearly` quand les URL Whop sont configurées.

### M05 — FAQ

- **Entrée :** `/welcome#faq`.
- **Clics :** ouvrir le premier `details`.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** titre `Questions`. Résumés : `How do I sign up?`, `What happens after the trial?`, `Can I cancel?`, `Is Nichefield made by Etsy?`, `Where are my searches stored?`. Réponse du premier : `Click “Start free trial” and sign in with Whop (or create a free Whop account). Your trial starts right away.`

### M06 — Plans, invité

- **Entrée :** `https://nichefield.aisellerdigital.com/plans`.
- **Clics :** ouvrir. Ne pas cliquer `Sign up with Whop`.
- **Whop :** non pour lire.
- **API :** `getAccess` côté worker (pas d’appel navigateur séparé). Sans cookie : aperçu.
- **Attendu :** `Plans and billing`. `Current plan`. `Not signed in`. `Sign in with Whop to start your free trial.` Bouton `Sign up with Whop`. Les trois cartes de M04. Nav `Sign in` et `Start free trial`.

### M07 — Échec de connexion

- **Entrée :** `/plans?auth=retry` (le worker ajoute `&stage=` selon l’étape).
- **Clics :** ouvrir l’URL. Ne pas réessayer la connexion.
- **Whop :** non pour lire le message. La cause est un retour OAuth raté.
- **API :** aucune en plus de la page.
- **Attendu :** bandeau `Sign-in did not complete. Please try again.` puis le bloc M06 `Not signed in`.

### M08 — Mentions légales

- **Entrée :** `/legal`.
- **Clics :** ouvrir. Recadrer toute capture avant la ligne de contact.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `Legal notice`. Bandeau `Draft template. Items in brackets must be completed by the operator before this page is relied on.` Titres `Publisher`, `Hosting`, `Payments and accounts`, `Trademarks`. Ne pas copier la ligne de contact dans un ticket, un commit ou une capture.

### M09 — Conditions

- **Entrée :** `/terms`.
- **Clics :** ouvrir. Même recadrage que M08.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `Terms of service`. Même bandeau `Draft template.` `Last updated: 5 December 2026`.

### M10 — Confidentialité

- **Entrée :** `/privacy`.
- **Clics :** ouvrir. Même recadrage que M08.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `Privacy policy`. Même bandeau. `Last updated: 5 December 2026`.

### M11 — Paramètre de langue

- **Entrée :** `/?lang=en` et `/?lang=fr`.
- **Clics :** comparer les deux documents.
- **Whop :** non.
- **API :** aucune. Ni le worker ni `/app` ne lisent `lang`.
- **Attendu :** pages identiques à M01, `html lang="en"`. Pas de sélecteur de langue.

### M12 — Chemin inconnu

- **Entrée :** `/does-not-exist` (tout chemin hors pages, assets et API listées).
- **Clics :** ouvrir.
- **Whop :** non.
- **API :** réponse JSON du worker.
- **Attendu :** HTTP 404, corps `{"error":"Page unavailable."}`.

### M13 — Sign in et essai gratuit

- **Entrée :** boutons `Sign in` (`/auth/whop`) et `Start free trial` ou `Sign up with Whop` (`/start`).
- **Clics :** les boutons sont visibles sur M01 et M06. Ne pas suivre le lien : l’URL Whop contient des paramètres OAuth.
- **Whop :** la page Whop, oui. Le bouton Nichefield, non.
- **API :** `GET /start` sans session répond 303 vers `/auth/whop` (avec `next=start`). `GET /auth/whop` redirige vers l’autorisation Whop. Suite : **W01**, code seul.
- **Attendu :** les libellés des boutons ci-dessus. Pas de formulaire de mot de passe sur Nichefield.

## Production — application (`/app`)

Au chargement, le script appelle `GET /api/account`. Sans cookie, la pastille est `Guest`, avec `Sign in` et `Start free trial`. Nav : `Idea board` `#ideas`, `Research` `#research`, `Trending now` `#trending`, `Niches` `#niches`, `Product Studio` `#studio`, `Compare` `#compare`, `Shortlist` `#shortlist`. Hash absent ou inconnu : Research (A12).

### A01 — Research, invité

- **Entrée :** `https://nichefield.aisellerdigital.com/app#research`.
- **Clics :** ouvrir. Ne pas lancer de recherche.
- **Whop :** non.
- **API :** `GET /api/account`.
- **Attendu :** `Research` courant. Eyebrow `TREND & PRODUCT FINDER`. Titre `Spot what sells next. Be first to market.` Champ `e.g. sublimation png`, marché `United States`, bouton `Find ideas`. Essais : `sublimation png`, `teacher shirt svg`, `christmas mug wrap`, `wedding planner printable`. Encadré : `1. Search` a seed such as “sublimation png”. `2. Save` the ideas worth making to your shortlist. `3. Create` a product plan in the Product Studio, or export your shortlist as CSV. Bouton `Got it` (le masquer écrit `nf-v2-hint-done` dans ce navigateur ; ce clic n’a pas été fait). Pied : trademark Etsy, liens Plans / Legal notice / Terms of service / Privacy policy.

### A02 — Recherche sans plan

- **Entrée :** A01.
- **Clics :** cliquer l’essai `sublimation png`, ou saisir un sujet court et `Find ideas`.
- **Whop :** le parcours s’arrête sur l’invitation. La recherche elle-même est W03.
- **API :** aucun POST si le compte est `preview` : le client n’appelle pas `/api/research`. Un POST direct répond 401 `{"error":"Start your free trial or choose a plan to run searches."}`.
- **Attendu :** le sujet se copie dans le champ. Panneau `Start your free trial to run searches`. Texte `The 3-day free trial includes 5 full searches with every source. Sign up with Whop in one step.` Boutons `Start free trial` et `See plans`.

### A03 — Sujet invalide

- **Entrée :** A01.
- **Clics :** saisir plus de 10 mots ou plus de 80 caractères, puis `Find ideas`. Le champ a `maxlength="80"` et `required` : la limite de mots se teste avec 11 mots courts.
- **Whop :** non. Le contrôle est local, avant l’appel.
- **API :** aucune.
- **Attendu :** alerte `Enter a topic of 1 to 80 characters and up to 10 words.`

### A04 — Marché dans l’URL

- **Entrée :** `/app?market=GB#research`. Valeurs acceptées : `US`, `GB`, `CA`, `AU`.
- **Clics :** ouvrir.
- **Whop :** non.
- **API :** `GET /api/account` seulement. `?topic=` ne lance une recherche que si `canSearch()` est vrai (W03).
- **Attendu :** le select Market affiche `United Kingdom`.

### A05 — Idea board

- **Entrée :** `/app#ideas`.
- **Clics :** `Idea board`. Ne pas cliquer une audience (cela lance A02 ou W03).
- **Whop :** non pour la grille. Chaque puce est une recherche, donc un plan.
- **API :** aucune tant qu’aucune puce n’est cliquée.
- **Attendu :** `IDEA BOARD`. `Not sure where to start?` `103 buyer audiences in 12 groups and 22 product types.` Select `Product type` avec `Printables` sélectionné, et `Market`. Groupes : `Makers & crafters`, `Pets & animals`, `Careers`, `Wellness & health`, `Family & kids`, `School & study`, `Weddings & parties`, `Home & garden`, `Hobbies`, `Faith`, `Money & business`, `Seasons & holidays`. Sans plan : `Start your free trial or choose a plan to run these searches.` et lien `See plans`.

### A06 — Trending now, flux reçu

- **Entrée :** `/app#trending` avec marché `United States` (marché par défaut, ou après A04 seulement si on ne l’a pas changé).
- **Clics :** `Trending now`. Attendre la fin de `Loading…`.
- **Whop :** non.
- **API :** `GET /api/trending?market=US` (200 le 12 déc. 2026). Le worker ne sert ce flux que si `ENABLE_TRENDING_RSS` vaut `1`.
- **Attendu :** `TRENDING FOR SELLERS`. `What to make next`. `Trending now on Google · seller topics`. Ce jour-là, aucun sujet produit : `None of today’s 10 Google Trends topics are about products, gifts, holidays, seasons, crafts, home or fashion (sports, politics, celebrities and news are left out).` et `0 of 10 trending topics kept`. Section `Coming up · next 60 days` avec `Calendar dates, not trend data.` Les occasions et les chiffres Etsy changent avec la date. Bouton `Find products` (mène à A02 sans plan). Ligne `Not included:` cite Reddit (approbation écrite) et Pinterest Trends (clé approuvée).

### A07 — Trending now, source indisponible

- **Entrée :** même écran, marché dont le flux Google échoue. Le 12 déc. 2026, `market=GB` a répondu 200 avec `google.error` = `HTTP 429`.
- **Clics :** choisir `United Kingdom` dans Market.
- **Whop :** non.
- **API :** `GET /api/trending?market=GB`.
- **Attendu :** le calendrier reste affiché. À la place de la liste Google : `Google Trends is temporarily unavailable.` Si la réponse HTTP n’est pas 200, la page entière affiche `Google Trends is temporarily unavailable.` (texte d’erreur renvoyé, sinon cette phrase).

### A08 — Niches sans plan

- **Entrée :** `/app#niches`.
- **Clics :** `Niches`.
- **Whop :** l’écran de verrouillage est visible sans session. Les niches scorées sont W07.
- **API :** `GET /api/account`.
- **Attendu :** `NICHES`. `Scored niches`. `Niches is part of Basic, Pro and the free trial`. `Start your free trial or choose a plan to turn research into ready-to-sell products.` Boutons `Start free trial` et `See plans`.

### A09 — Product Studio sans plan

- **Entrée :** `/app#studio`.
- **Clics :** `Product Studio`.
- **Whop :** verrouillage visible sans session. Le studio rempli est W10.
- **API :** `GET /api/account`.
- **Attendu :** `PRODUCT STUDIO`. `From niche to ready-to-sell product`. `Product Studio is part of Basic, Pro and the free trial` et les deux mêmes boutons que A08.

### A10 — Compare vide

- **Entrée :** `/app#compare`.
- **Clics :** `Compare`.
- **Whop :** non pour l’état vide. Le tableau rempli est W09.
- **API :** `GET /api/account`.
- **Attendu :** `COMPARE`. `Niches side by side`. `Tick “Compare” on up to 4 niches in the Niches view. Figures come from your last search.` Encadré `Run a search first` et `Go to Research`.

### A11 — Shortlist vide

- **Entrée :** `/app#shortlist`.
- **Clics :** `Shortlist`.
- **Whop :** non pour l’état vide. Enregistrer une idée exige une recherche (W06).
- **API :** `GET /api/account`. Stockage local `nf-v2-shortlist`, pas le serveur.
- **Attendu :** `SHORTLIST`. `Your shortlist`. `Saved in this browser. Etsy figures older than 24 hours are removed (Etsy API Terms); run the search again to refresh them.` Encadré `Nothing saved yet` / `Run a search and use “Save to shortlist” on the ideas worth making.` Pas de bouton `Export CSV` ni `Copy to clipboard` tant que la liste est vide (ces boutons sont dans W06).

### A12 — Hash inconnu

- **Entrée :** `/app#not-a-route`.
- **Clics :** ouvrir.
- **Whop :** non.
- **API :** `GET /api/account`.
- **Attendu :** le même écran que A01, nav `Research` courant. Pas de page d’erreur.

## Production — derrière connexion Whop, code seul

Pas de compte de test. Textes lus dans `src/worker.js` et dans le script de `/app`. Non vérifiés à l’écran.

### W01 — Parcours Whop

- **Entrée :** `GET /auth/whop` ou `GET /start`.
- **Clics :** `Sign in` ou `Start free trial`.
- **Whop :** oui.
- **API :** `/auth/whop`, `/auth/whop/callback`, parfois `POST /auth/whop/complete`.
- **Attendu :** sans session, `/start` redirige vers `/auth/whop?next=start`. Succès : `/start` puis `/app#research` si l’essai est créé ou si le plan est trial, basic, pro ou admin ; sinon `/plans#compare-plans`. Échec : `/plans?auth=retry` (M07). Échange navigateur : title `Signing in · Nichefield`, `Checking your Whop sign-in…`, et sans JavaScript `Turn on JavaScript, then sign in again.`

### W02 — Compte connecté

- **Entrée :** `/app` ou `/plans`, avec cookie de session.
- **Whop :** oui.
- **API :** `GET /api/account`, `GET /api/status` (pastilles et capacités).
- **Attendu :** pastille `Free trial · {n} searches left`, `Basic`, `Pro`, `Pro · Admin`, ou `No plan`. Liens `Upgrade` ou `Plan`, bouton `Sign out` (`POST /auth/logout` vers `/plans`). Sur `/plans`, titre `Free trial`, `Basic`, `Pro` ou `No active plan`, et `Open app`. Essai expiré : `Your trial has ended. Choose a plan to keep searching.` Basic ou Pro : `Manage billing in Whop`.

### W03 — Recherche

- **Entrée :** `/app#research`, compte trial, basic, pro ou admin.
- **Clics :** sujet puis `Find ideas`, ou une puce d’A05, ou `Find products` sur A06.
- **Whop :** oui.
- **API :** suggestions navigateur vers `suggestqueries.google.com`, puis `POST /api/research` (NDJSON). Corps : `topic`, `market`, `suggest`.
- **Attendu :** bouton `Searching…`. `Collecting sources for “{sujet}”…` puis `Ideas for “{sujet}”`. Tri `Sort by` : `Best evidenced`, `Opportunity Score`, `Demand`, `Lowest competition`, `Momentum`, `Competitor price`. Filtre `Product type` avec `All`. Erreurs : `A search is already running.` ; `The search took too long. Please try again.` ; `The search failed. Please try again.` ; `Data collection was interrupted. Please try again.` ; `Public sources could not be reached. Please try again.` Vide : `No topic-specific ideas yet`.

### W04 — Limites de plan

- **Whop :** oui.
- **API :** `POST /api/research`.
- **Attendu :** essai épuisé, 429 `Your free trial searches are used up or your trial has ended. Choose a plan to keep searching.` Quota du jour (15 Basic, 40 Pro), 429 `You reached today’s search limit for your plan. It resets at 00:00 UTC.` Trop de requêtes, 429 `Too many requests. Try again in a minute.` Sujet refusé, 400 `Enter a topic of up to 80 characters and 10 words.` Marché refusé, 400 `Choose a supported market.` Si une source tombe et qu’aucune idée n’est scorée, bandeau `A data source failed, so this search was not counted against your plan.`

### W05 — Fiche idée

- **Clics :** après W03, ouvrir `Listing kit` sur une carte. `Save to shortlist` ou `Create product`.
- **Whop :** oui.
- **API :** les chiffres sont dans la réponse de W03. Pas d’endpoint de détail.
- **Attendu :** `Product to create`, score `/100`, `from {n} of 4 sourced components`. Composants `Demand`, `Low competition`, `Momentum`, `Competitor weakness`, ou `no data`. `Listing kit` : `Listing title draft`, `Etsy tags to use` ou `Etsy tags: no data`, `Competitor price` ou `Competitor price: no data`, lien `Check competitors on Etsy`. Bouton enregistré : `Saved ✓ · remove`.

### W06 — Shortlist remplie et export

- **Entrée :** `/app#shortlist` après `Save to shortlist`.
- **Clics :** `Export CSV`, `Copy to clipboard`, `Refresh`, `Create product`, `remove`.
- **Whop :** oui pour obtenir une idée à enregistrer. L’export lit le navigateur.
- **API :** aucune pour le CSV.
- **Attendu :** une ligne par idée, score `/100`. `Export CSV` télécharge `nichefield-{sujet}.csv`. `Copy to clipboard` : toast `Shortlist copied`, sinon `Copy failed: use Export CSV`. Stockage plein : `Browser storage is full. Export your shortlist.` Au-delà de 24 h : `Etsy figures removed after 24 h`. Anciennes données locales : `Saved with an earlier version` et `Delete data from earlier versions`.

### W07 — Niches scorées

- **Entrée :** `/app#niches` après W03.
- **Whop :** oui (trial, basic, pro ou admin).
- **API :** aucune nouvelle ; calcul dans le navigateur à partir de W03.
- **Attendu :** `{n} niches for “{sujet}”`. `Niche score`. Pastilles `Go`, `Test small` ou `No-go`, case `Compare` (4 maximum). `Low data` si une seule phrase. `Products to make` et `Create product`. Vide : `No niches for “{sujet}”` / `Run a search first` avec `Go to Research`. Export : `Niches (CSV)` et `Full report (.html)`.

### W08 — Panneaux de la recherche

- **Whop :** Emerging niches et Competitor flaws : Pro, essai ou admin (`deep`). Basic voit le texte de verrouillage.
- **API :** inclus dans W03. `POST /api/research-metrics` seulement si un jeton d’enrichissement est renvoyé (Pro, quota).
- **Attendu :** `Emerging niches`. Sans droit : `Emerging niches (Wikipedia topic interest and Google Trends (Trending now); Pinterest Trends (coming soon, pending Pinterest approval)) are part of Pro and the free trial.` `Competitor flaws to fix`, ou `Competitor flaws from Etsy reviews are part of Pro and the free trial.` `Reddit discussions` seulement si la source est connectée.

### W09 — Compare rempli

- **Entrée :** `/app#compare` après avoir coché jusqu’à 4 niches.
- **Whop :** oui, parce qu’il faut W07.
- **API :** aucune.
- **Attendu :** tableau `Verdict`, `Niche score`, `Demand`, `Low competition`, `Momentum`, `Competitor weakness`, `Topic interest, year over year`, `Peak month`, `Median Etsy price`, `Most favorites on a top listing`, `Phrases`. Bouton `Clear selection`. Rien de coché : `Nothing selected` / `Open Niches`.

### W10 — Product Studio rempli

- **Entrée :** `/app#studio` via `Create product`, ou après avoir choisi une idée.
- **Whop :** oui.
- **API :** aucune pour les prompts (composés dans le navigateur). `POST /api/ai` existe mais répond 401 `AI writing is part of Basic and Pro.` ou 501 si l’IA n’est pas activée. L’UI dit de coller le prompt dans un outil externe.
- **Attendu :** `1 · Idea`, `2 · Format`, `3 · Output`. Onglets `Build prompt`, `Launch prompt`, `Listing kit`, `Must-fix checklist`, `App idea`, `Cover image`, `One-page report`. Actions `Copy` (`Copied. Paste it into your AI tool.`), `Download .txt`, `Print or save as PDF`, `Download report (.html)`, `Download PNG`, `All ideas from this search (ZIP)`, `Save product` (`Saved to your products`). Sans idée : `No idea selected` / `Go to Research`. `Brand voice (optional)` : `Save voice` / `Voice saved`.

### W11 — Essai

- **Entrée :** `POST /auth/trial` depuis `/plans`, une fois connecté et sans plan.
- **Whop :** oui.
- **Attendu :** bouton `Start my 3-day trial`. Déjà en essai : `Open app`. Essai fini : `Your trial has ended.` Plan payant : `Included in your plan.`

### W12 — Déconnexion

- **Clics :** `Sign out`.
- **Whop :** oui (il faut être connecté).
- **API :** `POST /auth/logout`.
- **Attendu :** retour à `/plans`, pastille invité de M06.

### W13 — Page d’accueil connectée

- **Entrée :** `GET /` avec cookie `session`, ou `GET /app`.
- **Whop :** oui pour `/`.
- **Attendu :** le même document que `/app`, pas la page marketing. `/welcome` reste la page marketing même connecté. La nav marketing affiche `Open app` au lieu de `Sign in`.

### W14 — Santé et statut

- **Entrée :** `GET /api/health`, `GET /api/status`.
- **Whop :** non pour les appeler. `signedIn` et `tier` reflètent la session. `sources` n’est ajouté que si `signedIn` et `pro`.
- **Attendu :** health comme en tête de ce document. Status invité observé : `tier` `preview`, `signedIn` false, `research` true, `freeFeed` true.

### W15 — Origine et débit

- **API :** POST d’API avec une mauvaise origine : 403 `Use the Nichefield app to send requests.` Mauvais verbe : 405 `Method not allowed.`
- **Whop :** non.

### W16 — IA

- **API :** `POST /api/ai`, corps `{kind: "text"|"image", prompt}`.
- **Whop :** oui, Basic, Pro ou admin.
- **Attendu :** sans plan, 401 `AI writing is part of Basic and Pro.` Désactivé : 501 `AI writing is not enabled. Use the free templates.` ou `AI images are not enabled. Use the free templates.`

## Standalone — `standalone/Nichefield.html`

Ouvrir `http://127.0.0.1:4173/Nichefield.html` (ou le fichier). Aucun Whop. `GET /api/status` n’est tenté que si l’hôte est `127.0.0.1` en HTTP. Marchés du select Discover : United States, United Kingdom, Canada, Australia, France. Hash inconnu : on reste sur Discover (contrairement à A12).

### S01 — Discover

- **Entrée :** `#discover`.
- **Clics :** nav `Discover`.
- **Whop :** non.
- **API :** aucune sans provider local.
- **Attendu :** `PRODUCT HUNTER`. Titre `Find your next` / `digital product.` Champ `Try a topic, e.g. crochet patterns`, bouton `Search niches`. `Try` : `Crochet patterns`, `Wedding budget`, `Canva templates`, `Homeschool`. Nav `Discover`, `Analyse de niches`, `Shortlist`, `Brief studio`, `Data & sources`. Fil d’Ariane `Research / Discover`. Bouton `New search`. Lien `Free sources`.

### S02 — Shortlist vide

- **Entrée :** `#shortlist`.
- **Clics :** `Shortlist`.
- **Whop :** non.
- **API :** aucune. `localStorage` clé `nichefield-workspace-v1`.
- **Attendu :** `Shortlist`. `Your shortlist is empty`. `Bookmark a niche in Discover to build a list of ideas worth investigating.` Bouton `Browse niches`. Le bouton `Export shortlist` est dans l’en-tête ; sans idée, le clic affiche `Save a niche before exporting.` (S09, non cliqué).

### S03 — Brief studio vide

- **Entrée :** `#studio`.
- **Clics :** `Brief studio`.
- **Whop :** non.
- **API :** aucune.
- **Attendu :** `Brief studio`. `Choose a niche to start`. Formulaire `Start with your own topic`, placeholder `e.g. packing for a family road trip`, bouton `Create brief`.

### S04 — Data & sources

- **Entrée :** `#data`.
- **Clics :** `Data & sources`.
- **Whop :** non.
- **API :** aucune tant qu’on n’enregistre pas de clé. Ne pas saisir de clé.
- **Attendu :** `Data & sources`. `Etsy Marketplace Insights`. `Google Trends`. `Add keyword measurements`. `My records` / `Saved and imported keyword records appear here.` `Export my data`. `Import a CSV`. `Automatic data sources` avec la phrase sur `Start Nichefield.cmd` quand aucun provider n’est branché.

### S05 — Analyse de niches

- **Entrée :** `#research`.
- **Clics :** `Analyse de niches`. Ne pas lancer l’analyse sans worker.
- **Whop :** non.
- **API :** au submit, `POST /api/research` vers l’origine de la page. Sur un serveur statique, cet appel ne va pas au worker de production.
- **Attendu :** kicker `NICHEFIELD / RECHERCHE`. Titre `Analyse d’opportunités`. Champ `Sujet ou besoin`, placeholder `Ex. ADHD, mariage à petit budget, crochet`. Label `Marché`. Bouton `Lancer l’analyse`. Puces `adhd`, `wedding budget`, `crochet patterns`, `Canva templates`. Bouton `Opportunités sauvegardées (0)`.

### S06 — Recherche Discover

- **Entrée :** `#discover`.
- **Clics :** une puce, par exemple `Crochet patterns`, ou le formulaire.
- **Whop :** non.
- **API :** aucune en mode Research sans provider.
- **Attendu :** titre `Results for “Crochet patterns”`. Onglets de format `All formats`, `Printables`, `Templates`, `Mini apps`, `Guides`, `Design assets`. Contrôle `Research data` : `Research`, `My data`, `Sample`. Toast si le champ est vide : `Enter a product, buyer problem or hobby to search.`

### S07 — Filtres sans résultat

- **Entrée :** S06.
- **Clics :** bouton `Filters`, Trend `Rising` (ou un format qui ne correspond à rien).
- **Whop :** non.
- **API :** aucune.
- **Attendu :** select Trend `Any trend`, `Rising`, `Steady`, `Cooling`, `Unknown`, et Minimum opportunity. Si rien ne passe : `No matches for these filters` / `Try another format, trend or minimum score.` et `Reset filters`.

### S08 — Détail d’une niche

- **Entrée :** S06, mode `Sample` si les cartes Research ne montrent pas `Explore`, puis `Explore` sur une carte.
- **Clics :** `Sample`, `Reset filters` si un filtre vide l’écran, puis `Explore`.
- **Whop :** non.
- **API :** aucune. Les chiffres sample sont illustratifs.
- **Attendu :** dialogue, exemple observé `Crochet pattern inventory`, sur-titre `SAMPLE DATA · UNITED STATES`, `Templates · Hobbies`, `Opportunity`, `Google monthly searches`, `Competing results`, `Demand over time`, `Product angle`, `Evidence & sources`, `Numbers on this card are illustrative.` Boutons `Save niche`, `Add measurements`, `Create brief`. Fermeture : `Close niche details`.

### S09 — Exports et vues non cliqués

Code seul, fichier standalone.

- **Export shortlist** sans idée : toast `Save a niche before exporting.` Avec idées : fichier `nichefield-shortlist.csv`. Comparer : cases `Compare`, maximum trois, toast `Select up to three niches.` Tableau `Compare niches`.
- **Export data** sans enregistrement : `Add a source record before exporting.` Sinon `nichefield-research.csv`.
- **Vues** `Grid view` / `List view`. Tri : `Relevance`, `Top score`, `Search demand`, `Least competition`, `Growth`, `Name`.
- **My data** vide : `No matching source records`. **Sample** hors US : `Samples are for the United States`.
- **Brief rempli :** onglets `Build` et `Launch`, `Copy prompt` (`Prompt copied.`), `Save brief` (`Brief saved.`), `Download`. Sujet vide : `Enter a topic to get started.`
- **Enregistrer une niche :** toasts `Added to shortlist.` et `Removed from shortlist.`
- **CSV Trends / import :** erreurs `Choose a Google Trends CSV under 2 MB.` et `Choose a CSV under 2 MB.`
- **Fetch live data · paid** et clés SerpApi, Brave, DataForSEO : visibles seulement si `/api/status` dit les providers activés. Ne pas coller de clé dans le dépôt.
- **Fiche `#opportunity` :** pas dans la nav. Atteinte depuis une carte `Explorer la niche`. Titre de route `Fiche de niche`. Bouton `← Retour aux résultats`.

### S10 — Langue du standalone

Pas de `?lang=`. `html lang="en"`. Discover et le détail sont en anglais. `#research` est en français, y compris `Lancer l’analyse` et `Analyse d’opportunités`.

## Règle de mise à jour

Une PR qui change un parcours (URL, clic, texte attendu, endpoint ou besoin Whop) met à jour ce fichier dans la même PR. Le skill `.cursor/skills/verify-nichefield/SKILL.md` dit comment rejouer ces fiches.
