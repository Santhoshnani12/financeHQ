import {
  doc,
  getDoc,
  setDoc,
  onSnapshot,
} from "firebase/firestore";
import { db } from "./firebase";

/*
  Data structure in Firestore:
  /users/{uid}/finance/data → single document containing all finance data
  
  This is simpler and cheaper than separate collections.
  For a personal finance app with one user, a single doc is fine
  (Firestore doc limit is 1MB — would need 10,000+ transactions to hit that).
*/

const EMPTY_DATA = {
  income: [],
  expenses: [],
  investments: [],
  emis: [],
  goals: [],
  bills: [],
};

// Get the document reference for a user's finance data
const userDocRef = (uid) => doc(db, "users", uid, "finance", "data");

// Load data once
export async function loadData(uid) {
  try {
    const snap = await getDoc(userDocRef(uid));
    if (snap.exists()) {
      return snap.data();
    }
    // First time user — create empty doc
    await setDoc(userDocRef(uid), EMPTY_DATA);
    return EMPTY_DATA;
  } catch (err) {
    console.error("Failed to load data:", err);
    return EMPTY_DATA;
  }
}

// Save full data (called after every change)
export async function saveData(uid, data) {
  try {
    await setDoc(userDocRef(uid), data);
  } catch (err) {
    console.error("Failed to save data:", err);
  }
}

// Real-time listener (optional — for live sync across tabs)
export function subscribeData(uid, callback) {
  return onSnapshot(userDocRef(uid), (snap) => {
    if (snap.exists()) {
      callback(snap.data());
    }
  });
}
