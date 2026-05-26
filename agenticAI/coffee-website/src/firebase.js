import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";
import { getStorage } from "firebase/storage";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyDkHyB4BkX088IIElm1DriFbmxIWHO9j_g",
  authDomain: "coffee-house-ce34b.firebaseapp.com",
  projectId: "coffee-house-ce34b",
  storageBucket: "coffee-house-ce34b.firebasestorage.app",
  messagingSenderId: "675081700762",
  appId: "1:675081700762:web:0dcd628fdf943cda852623",
  measurementId: "G-E18NN6R6PJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);
const db = getFirestore(app);
const auth = getAuth(app);
const storage = getStorage(app);

export { db, auth, storage };
