# How to Switch from Demo Mode to Firebase

This takes about 5 minutes once you have your Firebase config.

---

## 1. Install Firebase

```bash
cd financehq-local
npm install firebase
```

## 2. Set up config files

The following files are already created in your project:
- `src/firebase.js` — Firebase initialization
- `src/auth.js` — Auth hook
- `src/db.js` — Firestore data layer

## 3. Create `.env.local`

Copy `.env.example` to `.env.local` and fill in your Firebase config:

```bash
cp .env.example .env.local
```

Then edit `.env.local` with your values from Firebase Console.

## 4. Modify `src/App.jsx`

Only 3 changes needed in App.jsx:

### Change 1: Add imports (top of file, after existing imports)

```javascript
import { useAuth } from "./auth";
import { loadData, saveData } from "./db";
import { useEffect, useRef as useR } from "react";
```

### Change 2: Replace state initialization (inside FinanceHQ function)

Find these lines:
```javascript
const [auth,setAuth]=useState(false);
const [email,setEmail]=useState("");
...
const [D,setD]=useState(DEMO);
```

Replace with:
```javascript
const { user, loading, loginEmail, loginGoogle, logout } = useAuth();
const [D,setD]=useState(null);
const [dataLoaded,setDataLoaded]=useState(false);

// Load data from Firestore when user logs in
useEffect(() => {
  if (user && !dataLoaded) {
    loadData(user.uid).then(data => {
      // If empty (new user), load demo data
      if (!data.income?.length && !data.expenses?.length) {
        setD(DEMO);
      } else {
        setD(data);
      }
      setDataLoaded(true);
    });
  }
  if (!user) {
    setD(null);
    setDataLoaded(false);
  }
}, [user, dataLoaded]);

// Auto-save to Firestore whenever data changes
const saveTimeout = useR(null);
useEffect(() => {
  if (user && D && dataLoaded) {
    clearTimeout(saveTimeout.current);
    saveTimeout.current = setTimeout(() => {
      saveData(user.uid, D);
    }, 1000); // debounce 1 second
  }
}, [D, user, dataLoaded]);
```

### Change 3: Replace login screen logic

Find:
```javascript
if(!auth) return (
```

Replace with:
```javascript
if(loading) return (
  <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:T.bg}}>
    <p style={{color:T.t3}}>Loading...</p>
  </div>
);

if(!user) return (
```

Then in the login screen, find the Sign In button:
```javascript
<PrimaryBtn T={T} full onClick={()=>{setEmail("demo@financehq.app");setAuth(true);}}>Sign In</PrimaryBtn>
```

Replace with (you'll need to add email/password state back):
```javascript
<PrimaryBtn T={T} full onClick={async ()=>{
  const res = await loginEmail(emailVal, passVal);
  if(!res.ok) flash(res.error, "err");
}}>Sign In</PrimaryBtn>
```

And the Google button:
```javascript
<button onClick={async ()=>{
  const res = await loginGoogle();
  if(!res.ok) flash(res.error, "err");
}} ...>
  Continue with Google
</button>
```

### Change 4: Replace sign out

Find:
```javascript
onClick={()=>setAuth(false)}
```

Replace with:
```javascript
onClick={()=>logout()}
```

### Change 5: Add null check for data

Find:
```javascript
if(!user) return (
```

After the login screen closing, before the main app code, add:
```javascript
if(!D) return (
  <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:T.bg}}>
    <p style={{color:T.t3}}>Loading your data...</p>
  </div>
);
```

---

That's it. 5 changes. Your data now persists in Firestore, login is real, and it works across devices.

## 5. Test locally

```bash
npm run dev
```

1. Sign in with email/password (it auto-creates account on first login)
2. Or click Google sign-in
3. Add some data
4. Refresh page — data persists
5. Export/Import still works as backup

## 6. Deploy to Vercel

```bash
vercel
```

Add environment variables in Vercel dashboard (Settings → Environment Variables) — same values from your `.env.local`.
