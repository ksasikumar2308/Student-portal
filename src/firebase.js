import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyA116ywm_VPuNtw2goY307-FAU--P78LaU",
  authDomain: "universal-student-portal.firebaseapp.com",
 projectId: "universal-student-portal-6e9a9",
  storageBucket: "universal-student-portal.firebasestorage.app",
  messagingSenderId: "310606518516",
  appId: "1:310606518516:web:4accb9aceca4956fd0e6a1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);