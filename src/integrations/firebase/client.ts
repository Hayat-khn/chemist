// Firebase configuration
// Replace these with your Firebase project credentials from https://console.firebase.google.com
import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyABm-BrxiVAOoaBXat1iq8NeGdNY0m3HbU",
  authDomain: "chemist-2ed97.firebaseapp.com",
  projectId: "chemist-2ed97",
  storageBucket: "chemist-2ed97.firebasestorage.app",
  messagingSenderId: "260128400137",
  appId: "1:260128400137:web:a337dc8e99ff94fe38a9d8",
  measurementId: "G-3LDJ4JZ0MP"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);
