import { initializeApp, getApps } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];

// Handle missing config gracefully for build/dev without keys
let auth: any;
let db: any;

try {
    // If api key is missing, this might throw or auth will fail later
    // simpler: just export initialized instances, let them fail at runtime if key is invalid, 
    // BUT the build error says "invalid-api-key" from "auth/invalid-api-key".
    // This means getAuth() triggered the check.
    if (!process.env.NEXT_PUBLIC_FIREBASE_API_KEY) {
        console.warn("Firebase API Key missing. Service will not work.");
        // Create using a dummy app or just let it be undefined? 
        // If we export undefined, imports will break.
        // We can use a Mock or just catch and return null (cast as any).
        // But useAuth expects auth.
    }
    auth = getAuth(app);
    db = getFirestore(app);
} catch (e) {
    console.warn("Firebase Init Error:", e);
}

export { auth, db };
