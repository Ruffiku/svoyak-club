// ===== ЕДИНАЯ КОНФИГУРАЦИЯ FIREBASE (используется всеми страницами) =====
const firebaseConfig = {
    apiKey: "AIzaSyAug-cJkUqZ5aQ_nBJjTtm3b3wVdnerFPc",
    authDomain: "svoyak-club.firebaseapp.com",
    databaseURL: "https://svoyak-club-default-rtdb.europe-west1.firebasedatabase.app",
    projectId: "svoyak-club",
    storageBucket: "svoyak-club.firebasestorage.app",
    messagingSenderId: "812947631555",
    appId: "1:812947631555:web:2d630f71a43b1170992176"
};

if (!firebase.apps || firebase.apps.length === 0) {
    firebase.initializeApp(firebaseConfig);
}
const db = firebase.database();
