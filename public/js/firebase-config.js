// ============================================================
//  CONFIGURATION — à remplir après la création du projet Firebase
//  (Console Firebase > Paramètres du projet > Vos applications > Web)
//  Ces clés sont publiques par nature : la sécurité vient des règles
//  Firestore (firestore.rules), pas du secret de ces valeurs.
// ============================================================
export const firebaseConfig = {
  apiKey: "AIzaSyBG13LEfes0sXa-VgKs81pKdBt_UQhITR4",
  authDomain: "patisserie-mrabet.firebaseapp.com",
  projectId: "patisserie-mrabet",
  storageBucket: "patisserie-mrabet.firebasestorage.app",
  messagingSenderId: "171537760181",
  appId: "1:171537760181:web:bd9a17fc4929d1e711e3fc"
};

// Cloudinary : upload des photos produits depuis le dashboard.
// Créer un "Upload preset" NON SIGNÉ (voir GUIDE-DEPLOIEMENT.md).
// Ne JAMAIS mettre l'API Secret ici.
export const cloudinary = {
  cloudName: "VOTRE_CLOUD_NAME",
  uploadPreset: "mrabet_unsigned",
  folder: "patisserie-mrabet"
};

// Tant que la config n'est pas remplie, le site tourne en mode démo
// (données locales de js/demo-data.js) et le dashboard affiche un avertissement.
export const isConfigured = !firebaseConfig.apiKey.startsWith("VOTRE");
export const cloudinaryReady = !cloudinary.cloudName.startsWith("VOTRE");
