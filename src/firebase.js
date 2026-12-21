import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: 'AIzaSyDjoL5uKTFKD4ZS57DhKVnNY7ehdZceh64',
  authDomain: 'personalcount-5c0ca.firebaseapp.com',
  projectId: 'personalcount-5c0ca',
  storageBucket: 'personalcount-5c0ca.firebasestorage.app',
  messagingSenderId: '461342058356',
  appId: '1:461342058356:web:be5186fee12c87698f2e21'
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
