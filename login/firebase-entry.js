// Google sign-in and build storage for the website, using Firebase. Only loaded when config.js has settings.
import {initializeApp} from 'firebase/app';
import {getAuth,GoogleAuthProvider,signInWithPopup,signOut,onAuthStateChanged} from 'firebase/auth';
import {getFirestore,collection,doc,getDocs,setDoc,deleteDoc} from 'firebase/firestore/lite';
export function start(config,onUser){
 const app=initializeApp(config),auth=getAuth(app),db=getFirestore(app),mine=()=>collection(db,'users',auth.currentUser.uid,'builds');
 onAuthStateChanged(auth,u=>onUser(u&&{id:u.uid,name:u.displayName||u.email||'your account'}));
 return{app,auth,db,
  login:()=>signInWithPopup(auth,new GoogleAuthProvider()),
  logout:()=>signOut(auth),
  list:async()=>(await getDocs(mine())).docs.map(d=>({...d.data(),id:d.id})),
  put:(id,b)=>setDoc(doc(mine(),id),b),
  del:id=>deleteDoc(doc(mine(),id))};
}
