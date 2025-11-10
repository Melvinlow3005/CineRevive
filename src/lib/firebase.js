// src/lib/firebase.js
//Importing of Firebase SDK Modules
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

//Firebase Configuration Object
const firebaseConfig = {
  apiKey: "AIzaSyCS5unW_zxHhSt1fkONgFflMzBcxEnf41I",
  authDomain: "cinerevive.firebaseapp.com",
  projectId: "cinerevive",
  storageBucket: "cinerevive.appspot.com", 
  messagingSenderId: "699244641233",
  appId: "1:699244641233:web:373bc42e86f144c7afbef0"
};

//Initializing Firebase App
const app = initializeApp(firebaseConfig);

//Export Initialized Services
export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;
