import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { 
    getAuth, 
    createUserWithEmailAndPassword, 
    signInWithEmailAndPassword, 
    signOut, 
    onAuthStateChanged 
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import { 
    getFirestore, 
    collection, 
    addDoc, 
    query, 
    orderBy, 
    limit, 
    onSnapshot,
    serverTimestamp
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyDbUv5VvTDG7cY6jpGbbPb8I-JwMaYal3Q",
    authDomain: "techweekgame-b5783.firebaseapp.com",
    projectId: "techweekgame-b5783",
    storageBucket: "techweekgame-b5783.firebasestorage.app",
    messagingSenderId: "25813140837",
    appId: "1:25813140837:web:2aa33d1c4d93cdb0728d8c",
    measurementId: "G-KRJCCJP7MD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// DOM Elements
const authView = document.getElementById('auth-view');
const menuView = document.getElementById('menu-view');
const gameView = document.getElementById('game-view');

const emailInput = document.getElementById('email-input');
const passwordInput = document.getElementById('password-input');
const loginBtn = document.getElementById('login-btn');
const signupBtn = document.getElementById('signup-btn');
const authError = document.getElementById('auth-error');
const logoutBtn = document.getElementById('logout-btn');
const userEmailDisplay = document.getElementById('user-email-display');

const previewList = document.getElementById('leaderboard-preview-list');
const fullList = document.getElementById('leaderboard-full-list');

// Global User State
let currentUser = null;

// Auth State Observer
onAuthStateChanged(auth, (user) => {
    if (user) {
        // User is signed in
        currentUser = user;
        userEmailDisplay.textContent = user.email;
        showView(menuView);
    } else {
        // User is signed out
        currentUser = null;
        showView(authView);
    }
});

// View Navigation
export function showView(viewToShow) {
    [authView, menuView, gameView].forEach(view => {
        view.classList.remove('active');
        view.classList.add('hidden');
    });
    viewToShow.classList.remove('hidden');
    // small delay for transition
    setTimeout(() => viewToShow.classList.add('active'), 10);
}

// Authentication Handlers
loginBtn.addEventListener('click', async () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    try {
        await signInWithEmailAndPassword(auth, email, password);
        emailInput.value = '';
        passwordInput.value = '';
        authError.textContent = '';
    } catch (error) {
        authError.textContent = getFriendlyErrorMessage(error.code);
    }
});

signupBtn.addEventListener('click', async () => {
    const email = emailInput.value;
    const password = passwordInput.value;
    try {
        await createUserWithEmailAndPassword(auth, email, password);
        emailInput.value = '';
        passwordInput.value = '';
        authError.textContent = '';
    } catch (error) {
        authError.textContent = getFriendlyErrorMessage(error.code);
    }
});

logoutBtn.addEventListener('click', () => {
    signOut(auth);
});

function getFriendlyErrorMessage(errorCode) {
    switch (errorCode) {
        case 'auth/invalid-email': return 'Invalid email format.';
        case 'auth/user-not-found': return 'User not found.';
        case 'auth/wrong-password': return 'Incorrect password.';
        case 'auth/email-already-in-use': return 'Email is already registered.';
        case 'auth/weak-password': return 'Password should be at least 6 characters.';
        case 'auth/invalid-credential': return 'Invalid credentials provided.';
        default: return 'Authentication failed. Please try again.';
    }
}

// Firestore Leaderboard Logic
export async function saveScore(score) {
    if (!currentUser) return;
    
    try {
        await addDoc(collection(db, "leaderboard"), {
            userId: currentUser.uid,
            email: currentUser.email,
            score: score,
            timestamp: serverTimestamp()
        });
        console.log("Score saved!");
    } catch (error) {
        console.error("Error saving score: ", error);
        throw error;
    }
}

// Listen to Leaderboard Updates Realtime
function setupLeaderboardListener() {
    const q = query(collection(db, "leaderboard"), orderBy("score", "desc"), limit(10));
    
    onSnapshot(q, (snapshot) => {
        const scores = [];
        snapshot.forEach((doc) => {
            scores.push(doc.data());
        });
        renderLeaderboard(scores);
    }, (error) => {
        console.error("Error fetching leaderboard:", error);
        previewList.innerHTML = "<li>Error loading scores</li>";
        fullList.innerHTML = "<li>Error loading scores</li>";
    });
}

function renderLeaderboard(scores) {
    let html = '';
    if (scores.length === 0) {
        html = '<li>No scores yet. Be the first!</li>';
    } else {
        scores.forEach((entry, index) => {
            const emailPrefix = entry.email ? entry.email.split('@')[0] : 'Unknown';
            html += `
                <li>
                    <span>${index + 1}. ${emailPrefix}</span>
                    <span class="score">${entry.score}</span>
                </li>
            `;
        });
    }
    previewList.innerHTML = html;
    fullList.innerHTML = html;
}

// Start listener
setupLeaderboardListener();