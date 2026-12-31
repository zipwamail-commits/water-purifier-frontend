import { initializeApp } from "firebase/app";
import { getAuth, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyC0NowCFv207znVeMHEOwMfOPbdYu_92LQ",
  authDomain: "water-purifier-e48f0.firebaseapp.com",
  projectId: "water-purifier-e48f0",
  storageBucket: "water-purifier-e48f0.firebasestorage.app",
  messagingSenderId: "271703554075",
  appId: "1:271703554075:web:70e3ae825da7e241dfe0be",
  measurementId: "G-PR3T7DJYJ8"
};

const auth = getAuth(initializeApp(firebaseConfig));
let verifier;

export function sendOtp(mobile) {
  verifier ??= new RecaptchaVerifier(auth, "recaptcha", { size: "invisible" });
  return signInWithPhoneNumber(auth, "+91" + mobile, verifier);
}