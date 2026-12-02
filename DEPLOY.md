# Pâtisserie Mrabet : guide de mise en ligne

Site vitrine + commandes + dashboard admin sur **Firebase** (Hosting + Firestore + Auth), avec les photos sur **Cloudinary**.

```
public/index.html              site public
public/admin/                  dashboard administrateur
public/js/firebase-config.js   ← la SEULE chose à remplir (+ .firebaserc)
public/js/demo-data.js         données de départ (produits, catégories, paramètres)
public/js/site.js              site : contenu Firestore + commandes
public/js/fb.js / mock-fb.js   Firebase réel / Firebase simulé (mode démo)
firestore.rules                règles de sécurité
firestore.indexes.json         index (produits visibles triés)
firebase.json, .firebaserc     config Hosting / projet
```

Tant que `public/js/firebase-config.js` n'est pas rempli :
- le site fonctionne en **mode démo** avec les produits locaux ;
- `/admin/` s'ouvre en **mode démo** (n'importe quel e-mail + mot de passe ≥ 4 caractères). Les données restent dans le navigateur. C'est pratique pour montrer le dashboard au client.

---

## 1. Créer le projet Firebase (5 min)

1. Allez sur https://console.firebase.google.com, puis **Ajouter un projet** (ex. `patisserie-mrabet`). Google Analytics n'est pas nécessaire.
2. **Firestore Database**, puis **Créer une base de données** : mode **production**, région `europe-west1` (ou `eur3`).
3. **Authentication**, puis **Commencer**, puis **E-mail/Mot de passe** : activer.
4. **Paramètres du projet** (roue dentée), puis **Vos applications**, puis l'icône **Web `</>`** : donnez un nom, **sans** Hosting à cette étape. Copiez l'objet `firebaseConfig`.
5. Collez-le dans `public/js/firebase-config.js` à la place des valeurs `VOTRE_...`.
6. Dans `.firebaserc`, remplacez `VOTRE_PROJET` par l'**ID du projet** (ex. `patisserie-mrabet`).

## 2. Créer le compte administrateur

1. **Authentication**, puis **Utilisateurs**, puis **Ajouter un utilisateur** : e-mail + mot de passe du client (ou le vôtre). Copiez l'**UID** affiché.
2. **Firestore**, puis **Commencer une collection** :
   - ID de collection : `admins`
   - ID du document : **l'UID copié**
   - Champ : `name` (string) = `Mrabet` (le nom affiché dans le dashboard)
3. Recommencez pour chaque autre administrateur (vous, le gérant…).

> Sans ce document `admins/{uid}`, la connexion est refusée, même avec le bon mot de passe.

## 3. Cloudinary pour les photos (gratuit)

1. Créez un compte sur https://cloudinary.com. Le **Cloud name** est affiché sur le tableau de bord.
2. **Settings**, puis **Upload**, puis **Upload presets**, puis **Add upload preset** :
   - Preset name : `mrabet_unsigned`
   - Signing mode : **Unsigned**
   - Folder : `patisserie-mrabet`
   - (conseillé) Allowed formats : `jpg,png,webp,heic`, et Max file size : `10 MB`
3. Dans `public/js/firebase-config.js`, remplissez `cloudName` (et `uploadPreset` si vous avez choisi un autre nom).

> Ne mettez **jamais** l'API Secret Cloudinary dans le code. Le preset non signé suffit.

## 4. Déployer

Sur votre PC (Node.js installé) :

```bash
npm install -g firebase-tools
firebase login
cd chemin/vers/patisserie-mrabet   # le dossier qui contient firebase.json
firebase deploy
```

`firebase deploy` envoie le dossier `public/` (Hosting), les règles Firestore et les index. L'index des produits peut prendre quelques minutes à se construire après le premier déploiement. À la fin, l'adresse s'affiche : `https://VOTRE_PROJET.web.app`.

Pour redéployer seulement une partie :
```bash
firebase deploy --only hosting
firebase deploy --only firestore:rules
```

## 5. Premier lancement

1. Ouvrez `https://VOTRE_PROJET.web.app/admin/` et connectez-vous.
2. **Paramètres**, puis **Importer les données de départ** : les 5 catégories et les 20 produits actuels du site sont créés dans Firestore.
   Le dashboard de démo (sans Firebase) est toujours accessible avec `/admin/?demo` pour le montrer à un prospect.
3. Vérifiez les téléphones, le numéro WhatsApp, l'adresse, ajoutez les **horaires**, puis **Enregistrer**.
4. **Paramètres**, puis **Notifications**, puis **Activer** : son + alerte à chaque nouvelle commande (dashboard ouvert).
5. Faites une commande test depuis le site. Elle apparaît en direct dans **Commandes** avec son numéro (N° 1, N° 2…).

## 6. Nom de domaine (optionnel)

**Hosting**, puis **Ajouter un domaine personnalisé** (ex. `patisserie-mrabet.tn`), puis ajoutez les enregistrements DNS indiqués chez votre registrar. Le SSL est automatique.

---

## Ce que fait le dashboard

| Page | Contenu |
|---|---|
| Tableau de bord | À traiter, commandes / chiffre / panier moyen sur 30 jours, retards, graphique 14 jours, à préparer sur 7 jours, dernières commandes, répartition par occasion |
| Commandes | Filtres par statut et par date, recherche, fiche détaillée (statut, montant, acompte, reste à payer, note interne), message WhatsApp au client selon le statut, appel, impression du bon (format ticket 80 mm), saisie manuelle des commandes prises par téléphone, export CSV |
| Calendrier | Vue du mois par date de retrait/livraison |
| Produits | Ajout/modification/suppression, photo par clic ou glisser-déposer, compressée puis envoyée sur Cloudinary, prix « à partir de » ou sur demande, taille dans la vitrine, ordre, visible/masqué, section trompe-l'œil (question + révélation) |
| Catégories | Les onglets de la vitrine (ordre, visible) |
| Clients | Liste construite automatiquement depuis les commandes : nombre, total, fidèles, WhatsApp/appel, export CSV |
| Paramètres | Infos boutique, WhatsApp, ouverture/fermeture des commandes, livraison, délai minimum, bandeau d'annonce, import des données, mot de passe |

## Sécurité (firestore.rules)

- Vitrine : produits **visibles** + catégories + paramètres en lecture publique, écriture **admin uniquement**.
- Commandes : le public peut seulement **créer** une commande avec des champs contrôlés (statut forcé à « nouvelle », pas de montant, taille des textes limitée, numéro = compteur `meta/counter`). Lecture, modification et suppression : **admin uniquement**.
- `meta/counter` : ne peut qu'augmenter de 1.
- `admins` : chaque compte lit seulement son propre document ; aucune écriture depuis l'app.
- Tout le reste est fermé.

## Limites à connaître

- Les notifications de commande fonctionnent quand le dashboard est ouvert (onglet ou application). Pour des notifications push téléphone dashboard fermé, il faut des Cloud Functions + FCM (plan Blaze).
- Le plan gratuit Spark suffit largement : 50 000 lectures et 20 000 écritures par jour.
