// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth, GoogleAuthProvider, RecaptchaVerifier, signInWithPhoneNumber, signInWithPopup } from "firebase/auth";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAso8Il4ibRPIDr_ZaTi-mX8uNYtjWLqjk",
  authDomain: "hacktono-73e1f.firebaseapp.com",
  projectId: "hacktono-73e1f",
  storageBucket: "hacktono-73e1f.firebasestorage.app",
  messagingSenderId: "505188445859",
  appId: "1:505188445859:web:4d1b6a623f9a149bfdd916",
  measurementId: "G-9F5X45L6Z1"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = typeof window !== 'undefined' ? getAnalytics(app) : null;
const auth = getAuth(app);
const googleProvider = new GoogleAuthProvider();

export { app, auth, googleProvider, RecaptchaVerifier, signInWithPhoneNumber, signInWithPopup };
