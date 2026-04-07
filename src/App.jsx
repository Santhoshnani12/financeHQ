import { useState, useMemo, useRef, useEffect, useCallback } from "react";

// ═══ FIREBASE (loaded lazily — app works without it) ═══
let _fb = null; // { auth, db, fns } — set by initFirebase()
let _fbChecked = false;

async function initFirebase() {
  if (_fbChecked) return _fb;
  _fbChecked = true;
  try {
    const envKey = import.meta.env?.VITE_FIREBASE_API_KEY;
    const envProj = import.meta.env?.VITE_FIREBASE_PROJECT_ID;
    if (!envKey || !envProj) return null;
    const { initializeApp } = await import("firebase/app");
    const { getAuth, GoogleAuthProvider, signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, signOut, onAuthStateChanged, sendEmailVerification } = await import("firebase/auth");
    const { getFirestore, doc, getDoc, setDoc } = await import("firebase/firestore");
    const app = initializeApp({
      apiKey: envKey, authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
      projectId: envProj, storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
      messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
      appId: import.meta.env.VITE_FIREBASE_APP_ID,
    });
    const auth = getAuth(app);
    const db = getFirestore(app);
    _fb = { auth, db, gp: new GoogleAuthProvider(), signInWithEmailAndPassword, createUserWithEmailAndPassword, signInWithPopup, signOut, onAuthStateChanged, sendEmailVerification, doc, getDoc, setDoc,
      udRef: (uid) => doc(db, "users", uid, "finance", "data") };
    console.log("Firebase connected");
    return _fb;
  } catch(e) { console.log("Firebase not available:", e.message); return null; }
}
import {
  LayoutDashboard, Wallet, CreditCard, TrendingUp, ArrowRightLeft,
  Landmark, Target, Receipt, BarChart3, LogOut, Menu, X, Plus,
  Edit3, Trash2, Download, Upload, ChevronDown, ChevronRight,
  IndianRupee, AlertTriangle, CheckCircle, Clock, ArrowUpRight,
  ArrowDownRight, PiggyBank, Shield, Zap, Eye, EyeOff, ChevronLeft,
  Calendar, Banknote, CircleDollarSign, Home, Car, Utensils, Wifi,
  Heart, ShoppingBag, Film, MoreHorizontal, Info, Award, Fuel,
  Briefcase, GraduationCap, Plane, Gift, Sparkles, Sun, Moon
} from "lucide-react";
import {
  PieChart, Pie, Cell, ResponsiveContainer, LineChart, Line,
  XAxis, YAxis, Tooltip, CartesianGrid, BarChart, Bar, AreaChart, Area, Legend
} from "recharts";

/* ═══ THEME SYSTEM ═══ */
const DARK = {
  bg:'#09090b', bg2:'#111113', bg3:'#18181b',
  card:'rgba(255,255,255,0.025)', border:'rgba(255,255,255,0.06)',
  jade:'#14b8a6', jade2:'#0d9488', jadeGlow:'rgba(20,184,166,0.12)',
  t1:'rgba(255,255,255,0.92)', t2:'rgba(255,255,255,0.55)',
  t3:'rgba(255,255,255,0.28)', t4:'rgba(255,255,255,0.12)',
  red:'#f43f5e', green:'#10b981', amber:'#f59e0b', blue:'#3b82f6',
  purple:'#8b5cf6', cyan:'#06b6d4', pink:'#ec4899', orange:'#f97316',
  scrollThumb:'rgba(255,255,255,0.08)', inputBg:'rgba(255,255,255,0.03)',
  hoverBg:'rgba(255,255,255,0.02)', tableHover:'rgba(255,255,255,0.015)',
  modalOverlay:'rgba(0,0,0,0.75)', chartGrid:'rgba(255,255,255,0.04)',
};
const LIGHT = {
  bg:'#f8f9fa', bg2:'#ffffff', bg3:'#eef0f2',
  card:'rgba(0,0,0,0.025)', border:'rgba(0,0,0,0.08)',
  jade:'#0d9488', jade2:'#0f766e', jadeGlow:'rgba(13,148,136,0.1)',
  t1:'rgba(0,0,0,0.88)', t2:'rgba(0,0,0,0.55)',
  t3:'rgba(0,0,0,0.35)', t4:'rgba(0,0,0,0.12)',
  red:'#e11d48', green:'#059669', amber:'#d97706', blue:'#2563eb',
  purple:'#7c3aed', cyan:'#0891b2', pink:'#db2777', orange:'#ea580c',
  scrollThumb:'rgba(0,0,0,0.12)', inputBg:'rgba(0,0,0,0.03)',
  hoverBg:'rgba(0,0,0,0.02)', tableHover:'rgba(0,0,0,0.02)',
  modalOverlay:'rgba(0,0,0,0.4)', chartGrid:'rgba(0,0,0,0.06)',
};

const GCSS = `
@import url('https://fonts.googleapis.com/css2?family=Sora:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:ital,wght@0,300;0,400;0,500;0,600;0,700;1,400&display=swap');
* { box-sizing: border-box; margin: 0; padding: 0; }
input, select, textarea, button { font-family: inherit; }
@keyframes pageIn { from { opacity:0; transform:translateY(12px) } to { opacity:1; transform:translateY(0) } }
@keyframes fadeIn { from { opacity:0 } to { opacity:1 } }
@keyframes slideUp { from { opacity:0; transform:translateY(24px) } to { opacity:1; transform:translateY(0) } }
.page-enter { animation: pageIn .35s cubic-bezier(.22,1,.36,1) both; }
.fade-in { animation: fadeIn .25s ease both; }
.slide-up { animation: slideUp .35s cubic-bezier(.22,1,.36,1) both; }
`;

// ═══ UTILITIES ═══
const INR = n => { if(!n&&n!==0) return "₹0"; const a=Math.abs(n),s=n<0?"-":""; if(a>=1e7) return s+"₹"+(a/1e7).toFixed(2)+"Cr"; if(a>=1e5) return s+"₹"+(a/1e5).toFixed(2)+"L"; if(a>=1e3) return s+"₹"+(a/1e3).toFixed(1)+"K"; return s+"₹"+a.toLocaleString("en-IN"); };
const INRF = n => "₹"+Number(n||0).toLocaleString("en-IN");
const uid = () => Math.random().toString(36).substr(2,12);
const MO = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const curMo = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; };
const fmtDate = d => { const dt=new Date(d); return `${dt.getDate()} ${MO[dt.getMonth()]} ${dt.getFullYear()}`; };
const dLeft = d => Math.ceil((new Date(d)-new Date())/864e5);
// Helper: creates rgba from hex with opacity
const hexAlpha = (hex, a) => { const r=parseInt(hex.slice(1,3),16),g=parseInt(hex.slice(3,5),16),b=parseInt(hex.slice(5,7),16); return `rgba(${r},${g},${b},${a})`; };

// ═══ CATEGORIES ═══
const CATS = [
  {n:"Rent",icon:Home,c:"#f43f5e"},{n:"Food",icon:Utensils,c:"#f97316"},{n:"Transport",icon:Car,c:"#eab308"},
  {n:"Subscriptions",icon:Wifi,c:"#8b5cf6"},{n:"Entertainment",icon:Film,c:"#ec4899"},
  {n:"Shopping",icon:ShoppingBag,c:"#14b8a6"},{n:"Utilities",icon:Zap,c:"#06b6d4"},
  {n:"Medical",icon:Heart,c:"#f43f5e"},{n:"Fuel",icon:Fuel,c:"#d97706"},
  {n:"Education",icon:GraduationCap,c:"#7c3aed"},{n:"Travel",icon:Plane,c:"#0ea5e9"},
  {n:"Gifts",icon:Gift,c:"#a855f7"},{n:"Other",icon:MoreHorizontal,c:"#6b7280"},
];
const catOf = n => CATS.find(c=>c.n===n)||CATS[CATS.length-1];
const INV_T = ["Mutual Funds","Stocks","FD","PPF","NPS","Gold","Crypto","SIP","Other"];
const INV_C = {"Mutual Funds":"#8b5cf6","Stocks":"#06b6d4","FD":"#f59e0b","PPF":"#10b981","NPS":"#3b82f6","Gold":"#eab308","Crypto":"#f97316","SIP":"#ec4899","Other":"#6b7280"};

// ═══ SAMPLE DATA ═══
const DEMO = {
  income:[
    {id:uid(),month:"2026-04",gross:85000,pf:5100,tax:4500,ded:1200,net:74200,type:"salary",note:"April Salary"},
    {id:uid(),month:"2026-03",gross:85000,pf:5100,tax:4500,ded:1200,net:74200,type:"salary",note:"March Salary"},
    {id:uid(),month:"2026-02",gross:85000,pf:5100,tax:4500,ded:1200,net:74200,type:"salary",note:"Feb Salary"},
    {id:uid(),month:"2026-01",gross:80000,pf:4800,tax:4000,ded:1000,net:70200,type:"salary",note:"Jan Salary"},
    {id:uid(),month:"2025-12",gross:80000,pf:4800,tax:4000,ded:1000,net:70200,type:"salary",note:"Dec Salary"},
    {id:uid(),month:"2025-11",gross:80000,pf:4800,tax:4000,ded:1000,net:70200,type:"salary",note:"Nov Salary"},
  ],
  expenses:[
    {id:uid(),date:"2026-04-01",amount:12000,cat:"Rent",note:"Monthly rent"},
    {id:uid(),date:"2026-04-03",amount:3500,cat:"Food",note:"Groceries"},
    {id:uid(),date:"2026-04-05",amount:799,cat:"Subscriptions",note:"Netflix"},
    {id:uid(),date:"2026-04-02",amount:2000,cat:"Transport",note:"Petrol"},
    {id:uid(),date:"2026-04-04",amount:1500,cat:"Entertainment",note:"Movies & dinner"},
    {id:uid(),date:"2026-04-06",amount:600,cat:"Fuel",note:"Petrol"},
    {id:uid(),date:"2026-04-07",amount:450,cat:"Food",note:"Zomato"},
    {id:uid(),date:"2026-03-01",amount:12000,cat:"Rent",note:"Rent"},
    {id:uid(),date:"2026-03-10",amount:4200,cat:"Food",note:"Groceries"},
    {id:uid(),date:"2026-03-15",amount:5000,cat:"Shopping",note:"Clothes"},
    {id:uid(),date:"2026-03-20",amount:1800,cat:"Utilities",note:"Bills"},
    {id:uid(),date:"2026-03-25",amount:2500,cat:"Entertainment",note:"Weekend outing"},
    {id:uid(),date:"2026-02-01",amount:12000,cat:"Rent",note:"Rent"},
    {id:uid(),date:"2026-02-12",amount:3800,cat:"Food",note:"Groceries"},
    {id:uid(),date:"2026-02-18",amount:1200,cat:"Medical",note:"Checkup"},
    {id:uid(),date:"2026-01-01",amount:12000,cat:"Rent",note:"Rent"},
    {id:uid(),date:"2026-01-14",amount:3200,cat:"Food",note:"Groceries"},
  ],
  investments:[
    {id:uid(),name:"Axis Bluechip Fund",type:"Mutual Funds",invested:50000,current:58000,date:"2025-06-15"},
    {id:uid(),name:"Reliance Industries",type:"Stocks",invested:30000,current:35500,date:"2025-08-01"},
    {id:uid(),name:"SBI FD",type:"FD",invested:100000,current:107000,date:"2025-01-10"},
    {id:uid(),name:"PPF Account",type:"PPF",invested:150000,current:162000,date:"2024-04-01"},
    {id:uid(),name:"HDFC SIP",type:"SIP",invested:24000,current:26500,date:"2025-09-01"},
    {id:uid(),name:"Nifty Index Fund",type:"Mutual Funds",invested:36000,current:41200,date:"2025-03-01"},
  ],
  emis:[{id:uid(),name:"Bike Loan",total:150000,emi:5500,tenure:36,remaining:18,start:"2024-10-01"}],
  goals:[
    {id:uid(),name:"Emergency Fund",target:300000,saved:120000,deadline:"2026-12-31"},
    {id:uid(),name:"New Laptop",target:80000,saved:35000,deadline:"2026-08-01"},
    {id:uid(),name:"Vacation Fund",target:50000,saved:12000,deadline:"2027-03-01"},
  ],
  bills:[
    {id:uid(),name:"Netflix",amount:799,due:15,cat:"Subscriptions"},
    {id:uid(),name:"Electricity",amount:1800,due:5,cat:"Utilities"},
    {id:uid(),name:"Mobile Recharge",amount:599,due:20,cat:"Subscriptions"},
    {id:uid(),name:"Internet",amount:999,due:10,cat:"Utilities"},
    {id:uid(),name:"Gym",amount:1500,due:1,cat:"Other"},
  ],
};

// ═══ DESIGN ATOMS (all inline styles, zero Tailwind) ═══
const Card = ({children, T, style:s, ...p}) => (
  <div style={{borderRadius:16,padding:20,background:T.card,border:`1px solid ${T.border}`,...s}} {...p}>{children}</div>
);

const Modal = ({open,onClose,title,children,T,formErr}) => {
  if(!open) return null;
  return (
    <div className="fade-in" onClick={onClose} style={{position:'fixed',inset:0,zIndex:50,display:'flex',alignItems:'center',justifyContent:'center',padding:16}}>
      <div style={{position:'absolute',inset:0,background:T.modalOverlay,backdropFilter:'blur(8px)'}}/>
      <div onClick={e=>e.stopPropagation()} className="slide-up"
        style={{position:'relative',width:'100%',maxWidth:480,maxHeight:'85vh',overflowY:'auto',borderRadius:20,background:T.bg2,border:`1px solid ${T.border}`}}>
        <div style={{position:'sticky',top:0,zIndex:10,display:'flex',alignItems:'center',justifyContent:'space-between',padding:'18px 22px',background:T.bg2,borderBottom:`1px solid ${T.border}`}}>
          <h3 style={{fontFamily:"'Sora',sans-serif",fontSize:15,fontWeight:600,color:T.t1}}>{title}</h3>
          <button onClick={onClose} style={{width:32,height:32,borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',background:'none',border:'none',color:T.t3,cursor:'pointer'}}><X size={16}/></button>
        </div>
        <div style={{padding:'16px 22px 22px'}}>
          {formErr&&<p style={{fontSize:13,color:T.red,padding:'10px 14px',borderRadius:10,marginBottom:14,background:hexAlpha(T.red,0.06),border:`1px solid ${hexAlpha(T.red,0.12)}`}}>{formErr}</p>}
          {children}
        </div>
      </div>
    </div>
  );
};

const Inp = ({label,T,...p}) => (
  <div style={{marginBottom:0}}>
    {label&&<label style={{display:'block',fontFamily:"'Sora',sans-serif",color:T.t3,fontSize:11,fontWeight:500,letterSpacing:'.06em',textTransform:'uppercase',marginBottom:6}}>{label}</label>}
    <input {...p} style={{background:T.inputBg,border:`1px solid ${T.border}`,color:T.t1,width:'100%',padding:'10px 14px',borderRadius:12,fontSize:14,outline:'none',transition:'border .2s',...(p.style||{})}}
      onFocus={e=>{e.target.style.borderColor=T.jade;if(p.onFocus)p.onFocus(e);}} onBlur={e=>{e.target.style.borderColor=T.border;if(p.onBlur)p.onBlur(e);}}/>
  </div>
);

const Sel = ({label,options,T,...p}) => (
  <div>
    {label&&<label style={{display:'block',fontFamily:"'Sora',sans-serif",color:T.t3,fontSize:11,fontWeight:500,letterSpacing:'.06em',textTransform:'uppercase',marginBottom:6}}>{label}</label>}
    <select {...p} style={{background:T.inputBg,border:`1px solid ${T.border}`,color:T.t1,width:'100%',padding:'10px 14px',borderRadius:12,fontSize:14,outline:'none',appearance:'none'}}>
      {options.map(o=><option key={o.value||o} value={o.value||o} style={{background:T.bg3,color:T.t1}}>{o.label||o}</option>)}
    </select>
  </div>
);

const PrimaryBtn = ({children,full,T,...p}) => (
  <button {...p} style={{display:'flex',alignItems:'center',justifyContent:'center',gap:8,padding:'12px 20px',borderRadius:12,fontSize:14,fontWeight:600,background:`linear-gradient(135deg,${T.jade2},${T.jade})`,color:'#000',border:'none',cursor:'pointer',transition:'all .15s',width:full?'100%':'auto',...(p.style||{})}}>
    {children}
  </button>
);

const GhostBtn = ({children,T,...p}) => (
  <button {...p} style={{display:'flex',alignItems:'center',gap:8,padding:'8px 14px',borderRadius:12,fontSize:13,color:T.t2,border:`1px solid ${T.border}`,background:'none',cursor:'pointer',transition:'all .15s',...(p.style||{})}}>
    {children}
  </button>
);

const Metric = ({label,value,sub,icon:I,color,T}) => (
  <Card T={T}>
    <div style={{display:'flex',alignItems:'center',gap:10,marginBottom:10}}>
      <div style={{width:36,height:36,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(color,0.08)}}>
        <I size={17} style={{color}}/>
      </div>
      <span style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:500,color:T.t3,letterSpacing:'.05em',textTransform:'uppercase'}}>{label}</span>
    </div>
    <p style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:700,letterSpacing:'-.02em',color:T.t1}}>{value}</p>
    {sub&&<p style={{fontSize:12,color:T.t3,marginTop:4}}>{sub}</p>}
  </Card>
);

const Empty = ({icon:I,title,desc,action,onAction,T}) => (
  <div style={{display:'flex',flexDirection:'column',alignItems:'center',padding:'60px 0',textAlign:'center'}}>
    <div style={{width:56,height:56,borderRadius:16,display:'flex',alignItems:'center',justifyContent:'center',marginBottom:16,background:T.card}}><I size={24} style={{color:T.t4}}/></div>
    <p style={{fontFamily:"'Sora',sans-serif",fontWeight:600,color:T.t2}}>{title}</p>
    <p style={{color:T.t3,fontSize:13,maxWidth:280,marginTop:4}}>{desc}</p>
    {action&&<div style={{marginTop:20}}><PrimaryBtn T={T} onClick={onAction}><Plus size={15}/>{action}</PrimaryBtn></div>}
  </div>
);

const PageHead = ({title,sub,goBack,right,T}) => (
  <div style={{display:'flex',alignItems:'flex-start',justifyContent:'space-between',gap:16,marginBottom:20}}>
    <div>
      {goBack&&<button onClick={goBack} style={{display:'flex',alignItems:'center',gap:4,marginBottom:8,fontSize:12,color:T.t3,background:'none',border:'none',cursor:'pointer'}}><ChevronLeft size={14}/>Back</button>}
      <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:26,fontWeight:700,letterSpacing:'-.03em',color:T.t1}}>{title}</h1>
      {sub&&<p style={{fontSize:13,color:T.t3,marginTop:2}}>{sub}</p>}
    </div>
    {right&&<div style={{flexShrink:0}}>{right}</div>}
  </div>
);

// ═══ LOGIN SCREEN ═══
const LoginScreen = ({T,dark,setDark,signIn,signUp,loginGoogle,loginErr,setLoginErr,ThemeBtn}) => {
  const [tab,setTab]=useState("signin"); // "signin" or "signup"
  const [em,setEm]=useState("");
  const [pw,setPw]=useState("");
  const [showPw,setShowPw]=useState(false);
  const [busy,setBusy]=useState(false);
  const [verifyMsg,setVerifyMsg]=useState("");

  const isValidEmail = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e);

  const handleSubmit = async () => {
    setLoginErr(""); setVerifyMsg("");
    if(!em.trim()){setLoginErr("Enter your email");return;}
    if(!isValidEmail(em)){setLoginErr("Enter a valid email address");return;}
    if(!pw){setLoginErr("Enter your password");return;}
    if(pw.length<6){setLoginErr("Password must be at least 6 characters");return;}

    setBusy(true);
    if(tab==="signup") {
      const res = await signUp(em,pw);
      setBusy(false);
      if(res.ok && res.needsVerify) {
        setVerifyMsg("Account created! Check your email inbox and verify, then come back and sign in.");
        setTab("signin"); setPw("");
      } else if(!res.ok) {
        setLoginErr(res.error);
      }
    } else {
      const res = await signIn(em,pw);
      setBusy(false);
      if(!res.ok) setLoginErr(res.error);
    }
  };

  const handleGoogle = async () => {
    setLoginErr(""); setVerifyMsg(""); setBusy(true);
    const res = await loginGoogle();
    setBusy(false);
    if(!res.ok) setLoginErr(res.error);
  };

  const switchTab = (t) => { setTab(t); setLoginErr(""); setVerifyMsg(""); };

  const tabStyle = (active) => ({
    flex:1, padding:'10px 0', textAlign:'center', fontSize:14, fontWeight:active?600:400,
    color:active?T.t1:T.t3, background:'none', border:'none', cursor:'pointer',
    borderBottom:active?`2px solid ${T.jade}`:`2px solid transparent`, transition:'all .2s'
  });

  return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',padding:20,background:T.bg,fontFamily:"'Plus Jakarta Sans',sans-serif",backgroundImage:`radial-gradient(ellipse at 25% 0%,${hexAlpha(T.jade,0.06)},transparent 55%),radial-gradient(ellipse at 75% 100%,${hexAlpha(T.blue,0.04)},transparent 55%)`}}>
      <style>{GCSS}{`body{background:${T.bg};color:${T.t1};font-family:'Plus Jakarta Sans',sans-serif;-webkit-font-smoothing:antialiased;} ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-thumb{background:${T.scrollThumb};border-radius:10px}`}</style>
      <div style={{width:'100%',maxWidth:400}}>
        <div style={{textAlign:'center',marginBottom:36}}>
          <div style={{display:'inline-flex',alignItems:'center',justifyContent:'center',width:52,height:52,borderRadius:16,background:`linear-gradient(135deg,${T.jade2},${T.jade})`,marginBottom:20}}><IndianRupee size={24} color="#000"/></div>
          <h1 style={{fontFamily:"'Sora',sans-serif",fontSize:32,fontWeight:800,letterSpacing:'-.04em',color:T.t1}}>FinanceHQ</h1>
          <p style={{color:T.t3,fontSize:14,marginTop:6}}>Your personal financial command center</p>
        </div>
        <Card T={T} style={{padding:0,overflow:'hidden'}}>
          {/* Tabs */}
          <div style={{display:'flex',borderBottom:`1px solid ${T.border}`}}>
            <button onClick={()=>switchTab("signin")} style={tabStyle(tab==="signin")}>Sign In</button>
            <button onClick={()=>switchTab("signup")} style={tabStyle(tab==="signup")}>Sign Up</button>
          </div>
          <div style={{padding:28,display:'flex',flexDirection:'column',gap:16}}>
            {/* Verification success message */}
            {verifyMsg&&<p style={{fontSize:13,color:T.green,padding:'10px 14px',borderRadius:10,background:hexAlpha(T.green,0.06),border:`1px solid ${hexAlpha(T.green,0.12)}`,lineHeight:1.5}}>{verifyMsg}</p>}

            <Inp T={T} label="Email" type="email" value={em} onChange={e=>setEm(e.target.value)} placeholder="you@email.com" onKeyDown={e=>e.key==='Enter'&&handleSubmit()}/>
            <div>
              <label style={{display:'block',fontFamily:"'Sora',sans-serif",color:T.t3,fontSize:11,fontWeight:500,letterSpacing:'.06em',textTransform:'uppercase',marginBottom:6}}>Password</label>
              <div style={{position:'relative'}}>
                <input type={showPw?"text":"password"} value={pw} onChange={e=>setPw(e.target.value)} placeholder="Min 6 characters" onKeyDown={e=>e.key==='Enter'&&handleSubmit()}
                  style={{background:T.inputBg,border:`1px solid ${T.border}`,color:T.t1,width:'100%',padding:'10px 42px 10px 14px',borderRadius:12,fontSize:14,outline:'none'}}/>
                <button onClick={()=>setShowPw(!showPw)} style={{position:'absolute',right:12,top:'50%',transform:'translateY(-50%)',color:T.t3,background:'none',border:'none',cursor:'pointer'}}>{showPw?<EyeOff size={16}/>:<Eye size={16}/>}</button>
              </div>
            </div>

            {/* Error message */}
            {loginErr&&<p style={{fontSize:12,color:T.red,padding:'8px 12px',borderRadius:10,background:hexAlpha(T.red,0.06),border:`1px solid ${hexAlpha(T.red,0.12)}`}}>{loginErr}</p>}

            <PrimaryBtn T={T} full onClick={handleSubmit} style={{opacity:busy?0.6:1,marginTop:4}}>
              {busy ? (tab==="signup"?"Creating account...":"Signing in...") : (tab==="signup"?"Create Account":"Sign In")}
            </PrimaryBtn>

            {tab==="signup"&&<p style={{fontSize:11,color:T.t3,textAlign:'center',lineHeight:1.5}}>A verification email will be sent to confirm your address</p>}

            <div style={{display:'flex',alignItems:'center',gap:12}}><div style={{flex:1,height:1,background:T.border}}/><span style={{fontSize:10,color:T.t4,textTransform:'uppercase',letterSpacing:'.1em'}}>or</span><div style={{flex:1,height:1,background:T.border}}/></div>

            <button onClick={handleGoogle} style={{display:'flex',alignItems:'center',justifyContent:'center',gap:10,width:'100%',padding:'12px 0',borderRadius:12,border:`1px solid ${T.border}`,color:T.t2,fontSize:14,fontWeight:500,background:'transparent',cursor:'pointer',opacity:busy?0.6:1}}>
              <svg viewBox="0 0 24 24" width="16" height="16"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
              Continue with Google
            </button>
          </div>
        </Card>
        <div style={{display:'flex',justifyContent:'center',marginTop:16}}><ThemeBtn/></div>
      </div>
    </div>
  );
};

// ═══ EMPTY STATE (outside component — stable reference) ═══
const EMPTY_DATA = { income:[], expenses:[], investments:[], emis:[], goals:[], bills:[] };

// ═══ MAIN APP ═══
export default function FinanceHQ() {
  const [fb, setFb] = useState(null);
  const [fbReady, setFbReady] = useState(false);
  const [fbUser, setFbUser] = useState(null);
  const [demoAuthed, setDemoAuthed] = useState(false);

  // Firebase init
  useEffect(() => {
    initFirebase().then(f => { setFb(f); setFbReady(true); });
  }, []);

  // Auth listener
  useEffect(() => {
    if (!fb) return;
    const unsub = fb.onAuthStateChanged(fb.auth, u => setFbUser(u));
    return unsub;
  }, [fb]);

  const isFirebase = !!fb;
  const authLoading = !fbReady;
  const user = isFirebase ? fbUser : (demoAuthed ? { email: "demo@local", uid: "demo" } : null);

  // ─── Load data helper (called explicitly after login) ───
  const loadUserData = async (u) => {
    if (!fb || !u) return;
    console.log("[FinanceHQ] Loading data for:", u.uid);
    try {
      await u.getIdToken(true); // force fresh token
      const snap = await fb.getDoc(fb.udRef(u.uid));
      if (snap.exists()) {
        const d = snap.data();
        const loaded = {
          income: Array.isArray(d.income) ? d.income : [],
          expenses: Array.isArray(d.expenses) ? d.expenses : [],
          investments: Array.isArray(d.investments) ? d.investments : [],
          emis: Array.isArray(d.emis) ? d.emis : [],
          goals: Array.isArray(d.goals) ? d.goals : [],
          bills: Array.isArray(d.bills) ? d.bills : [],
        };
        console.log("[FinanceHQ] Loaded:", Object.entries(loaded).map(([k,v])=>`${k}:${v.length}`).join(", "));
        setD(loaded);
      } else {
        console.log("[FinanceHQ] New user — empty data");
        setD({...EMPTY_DATA});
        await fb.setDoc(fb.udRef(u.uid), EMPTY_DATA);
      }
      setDataLoaded(true);
    } catch (err) {
      console.error("[FinanceHQ] Load FAILED:", err);
      setD({...EMPTY_DATA});
      setDataLoaded(true);
    }
  };

  // ─── Auth functions (each loads data after successful auth) ───
  const signIn = async (email, pw) => {
    if (!isFirebase) { setDemoAuthed(true); return { ok: true }; }
    try {
      const cred = await fb.signInWithEmailAndPassword(fb.auth, email, pw);
      if (!cred.user.emailVerified) {
        await fb.signOut(fb.auth);
        return { ok: false, error: "Please verify your email first. Check your inbox." };
      }
      await loadUserData(cred.user);
      return { ok: true };
    } catch (err) {
      const msg = { "auth/user-not-found":"No account found. Sign up first.", "auth/invalid-credential":"Wrong email or password.", "auth/wrong-password":"Incorrect password.", "auth/invalid-email":"Enter a valid email.", "auth/too-many-requests":"Too many attempts. Try later." }[err.code] || err.message;
      return { ok: false, error: msg };
    }
  };

  const signUp = async (email, pw) => {
    if (!isFirebase) { setDemoAuthed(true); return { ok: true }; }
    try {
      const cred = await fb.createUserWithEmailAndPassword(fb.auth, email, pw);
      await fb.sendEmailVerification(cred.user);
      await fb.signOut(fb.auth);
      return { ok: true, needsVerify: true };
    } catch (err) {
      const msg = { "auth/email-already-in-use":"Email already has an account. Sign in instead.", "auth/invalid-email":"Enter a valid email.", "auth/weak-password":"Password must be at least 6 characters." }[err.code] || err.message;
      return { ok: false, error: msg };
    }
  };

  const loginGoogle = async () => {
    if (!isFirebase) { setDemoAuthed(true); return { ok: true }; }
    try {
      const result = await fb.signInWithPopup(fb.auth, fb.gp);
      await loadUserData(result.user);
      return { ok: true };
    } catch (err) { return { ok: false, error: err.message }; }
  };

  // ─── App state ───
  const [page,setPage]=useState("home");
  const [menuOpen,setMenuOpen]=useState(false);
  const [D,setD]=useState(null);
  const [dataLoaded,setDataLoaded]=useState(false);
  const [modal,setModal]=useState(null);
  const [editing,setEditing]=useState(null);
  const [toast,setToast]=useState(null);
  const [dark,setDark]=useState(true);
  const [loginErr,setLoginErr]=useState("");
  const [formErr,setFormErr]=useState("");
  const fRef=useRef(null);
  const [pk,setPk]=useState(0);

  // ─── Refs for save ───
  const dataRef = useRef(null);
  const userRef = useRef(null);
  const fbRef = useRef(null);
  useEffect(() => { dataRef.current = D; }, [D]);
  useEffect(() => { userRef.current = user; }, [user]);
  useEffect(() => { fbRef.current = fb; }, [fb]);

  // ─── Save helper ───
  const saveToFirestore = useCallback(async (data) => {
    const f = fbRef.current;
    const u = userRef.current;
    if (!f || !u || u.uid === "demo" || !data) return false;
    try {
      await f.setDoc(f.udRef(u.uid), data);
      console.log("[FinanceHQ] Saved ✓");
      return true;
    } catch (e) { console.error("[FinanceHQ] Save FAILED:", e); return false; }
  }, []);

  // ─── On page refresh: if already logged in, load data ───
  useEffect(() => {
    if (fbUser && !dataLoaded && isFirebase) {
      loadUserData(fbUser);
    }
  }, [fbUser, isFirebase]);

  // ─── Demo mode: load sample data ───
  useEffect(() => {
    if (demoAuthed && !dataLoaded) { setD(DEMO); setDataLoaded(true); }
  }, [demoAuthed, dataLoaded]);

  // ─── Auto-save on data change ───
  const lastSaveJson = useRef("");
  useEffect(() => {
    if (!fb || !user || user.uid === "demo" || !D || !dataLoaded) return;
    const json = JSON.stringify(D);
    if (json === lastSaveJson.current) return;
    lastSaveJson.current = json;
    saveToFirestore(D);
  }, [D, fb, user, dataLoaded, saveToFirestore]);

  // ─── Logout ───
  const logoutFn = useCallback(async () => {
    const saved = await saveToFirestore(dataRef.current);
    console.log("[FinanceHQ] Logout save:", saved ? "OK" : "skipped");
    setD(null); setDataLoaded(false); lastSaveJson.current = "";
    setDemoAuthed(false); setPage("home");
    if (fbRef.current) await fbRef.current.signOut(fbRef.current.auth);
    console.log("[FinanceHQ] Signed out");
  }, [saveToFirestore]);

  const T = dark ? DARK : LIGHT;
  const TT_STYLE = {background:T.bg3,border:`1px solid ${T.border}`,borderRadius:12,color:T.t1,boxShadow:'0 12px 40px rgba(0,0,0,.5)',fontFamily:"'Plus Jakarta Sans',sans-serif",fontSize:12};
  const AX = {fill:T.t3,fontSize:11,fontFamily:"'Plus Jakarta Sans',sans-serif"};

  const toastTimer = useRef(null);
  const flash=(m,t="ok")=>{
    clearTimeout(toastTimer.current);
    setToast({m,t});
    toastTimer.current = setTimeout(()=>setToast(null), t==="err" ? 4000 : 2000);
  };
  const vErr=(m)=>{ setFormErr(m); }; // set inline validation error
  const clearErr=()=>setFormErr("");
  const nav=p=>{setPage(p);setMenuOpen(false);setPk(k=>k+1);clearErr();};

  const add=(k,item)=>{setD(d=>({...d,[k]:[{...item,id:uid()},...d[k]]}));flash("Added");};
  const upd=(k,id,u)=>{setD(d=>({...d,[k]:d[k].map(i=>i.id===id?{...i,...u}:i)}));flash("Updated");};
  const del=(k,id)=>{setD(d=>({...d,[k]:d[k].filter(i=>i.id!==id)}));flash("Removed","info");};
  const exportJSON=()=>{const b=new Blob([JSON.stringify(D,null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=`financehq-${new Date().toISOString().slice(0,10)}.json`;a.click();flash("Exported!");};
  const importJSON=e=>{const f=e.target.files?.[0];if(!f)return;const r=new FileReader();r.onload=ev=>{try{const d=JSON.parse(ev.target.result);if(d.income&&d.expenses){setD(d);flash("Imported!");}else flash("Invalid file","err");}catch{flash("Parse error","err");}};r.readAsText(f);};

  const CM=curMo();
  const mI=useMemo(()=>(D?.income||[]).filter(i=>i.month===CM),[D?.income,CM]);
  const mE=useMemo(()=>(D?.expenses||[]).filter(e=>e.date?.startsWith(CM)),[D?.expenses,CM]);
  const tI=mI.reduce((s,i)=>s+i.net,0);
  const tE=mE.reduce((s,e)=>s+e.amount,0);
  const tInv=(D?.investments||[]).reduce((s,i)=>s+i.invested,0);
  const tInvC=(D?.investments||[]).reduce((s,i)=>s+i.current,0);
  const tEMI=(D?.emis||[]).reduce((s,e)=>s+e.emi,0);
  const tBills=(D?.bills||[]).reduce((s,b)=>s+b.amount,0);
  const savings=tI-tE-tEMI;
  const savR=tI>0?Math.round((savings/tI)*100):0;
  const nw = tInvC + (D?.goals||[]).reduce((s,g)=>s+g.saved,0) - (D?.emis||[]).reduce((s,e)=>s+e.emi*e.remaining,0) + (tI - tE - tEMI);
  const health=useMemo(()=>{if(!D)return 50;let s=45;if(savR>=20)s+=20;else if(savR>=10)s+=10;if(tInv>0)s+=10;const r=tI>0?tEMI/tI:0;if(r<.2)s+=10;else if(r<.4)s+=5;else s-=10;if(D.goals?.some(g=>g.name.toLowerCase().includes("emergency")&&g.saved>=g.target*.3))s+=10;if(D.investments?.length>=3)s+=5;return Math.min(100,Math.max(0,s));},[savR,tInv,tI,tEMI,D?.goals,D?.investments]);

  const ThemeBtn = () => (
    <button onClick={()=>setDark(!dark)} style={{display:'flex',alignItems:'center',justifyContent:'center',width:36,height:36,borderRadius:12,background:T.card,border:`1px solid ${T.border}`,color:T.t2,cursor:'pointer',transition:'all .15s'}} title={dark?"Light mode":"Dark mode"}>
      {dark ? <Sun size={16}/> : <Moon size={16}/>}
    </button>
  );

  // ═══ LOADING STATE ═══
  const bodyCSS = `body{background:${T.bg};color:${T.t1};font-family:'Plus Jakarta Sans',sans-serif;-webkit-font-smoothing:antialiased;} ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-thumb{background:${T.scrollThumb};border-radius:10px} select option{background:${T.bg3};color:${T.t1}}`;

  if(authLoading) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:T.bg,fontFamily:"'Plus Jakarta Sans',sans-serif"}}>
      <style>{GCSS}{bodyCSS}</style>
      <div style={{textAlign:'center'}}>
        <div style={{width:40,height:40,borderRadius:12,display:'inline-flex',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${T.jade2},${T.jade})`,marginBottom:16}}><IndianRupee size={18} color="#000"/></div>
        <p style={{color:T.t3,fontSize:14}}>Loading...</p>
      </div>
    </div>
  );

  // ═══ LOGIN ═══
  if(!user) return (
    <LoginScreen T={T} dark={dark} setDark={setDark} signIn={signIn} signUp={signUp} loginGoogle={loginGoogle} loginErr={loginErr} setLoginErr={setLoginErr} ThemeBtn={ThemeBtn}/>
  );

  // ═══ DATA LOADING STATE ═══
  if(!D) return (
    <div style={{minHeight:'100vh',display:'flex',alignItems:'center',justifyContent:'center',background:T.bg,fontFamily:"'Plus Jakarta Sans',sans-serif"}}>
      <style>{GCSS}{bodyCSS}</style>
      <div style={{textAlign:'center'}}>
        <div style={{width:40,height:40,borderRadius:12,display:'inline-flex',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${T.jade2},${T.jade})`,marginBottom:16}}><IndianRupee size={18} color="#000"/></div>
        <p style={{color:T.t3,fontSize:14}}>Loading your data...</p>
      </div>
    </div>
  );

  const TABS=[
    {id:"home",label:"Home",icon:LayoutDashboard},{id:"income",label:"Income",icon:Wallet},
    {id:"expenses",label:"Expenses",icon:CreditCard},{id:"investments",label:"Invest",icon:TrendingUp},
    {id:"flow",label:"Flow",icon:ArrowRightLeft},{id:"emis",label:"EMIs",icon:Landmark},
    {id:"goals",label:"Goals",icon:Target},{id:"bills",label:"Bills",icon:Receipt},
    {id:"analytics",label:"Analytics",icon:BarChart3},
  ];
  const BTABS=[TABS[0],TABS[2],TABS[3],TABS[8]];

  // ═══ HOME ═══
  const PgHome = () => {
    const rTx=[...D.expenses].sort((a,b)=>new Date(b.date)-new Date(a.date)).slice(0,5);
    const uBills=D.bills.filter(b=>b.due>=new Date().getDate()).sort((a,b)=>a.due-b.due).slice(0,4);
    const hr=new Date().getHours();
    const greet=hr<12?"Good morning":hr<17?"Good afternoon":"Good evening";
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:22}}>
      <div style={{display:'flex',justifyContent:'space-between',alignItems:'flex-end',flexWrap:'wrap',gap:12}}>
        <div><p style={{color:T.t3,fontSize:13}}>{greet}</p><h1 style={{fontFamily:"'Sora',sans-serif",fontSize:28,fontWeight:800,letterSpacing:'-.04em',marginTop:2,color:T.t1}}>{MO[new Date().getMonth()]} Overview</h1></div>
        <div style={{display:'flex',gap:8}}><GhostBtn T={T} onClick={exportJSON}><Download size={14}/>Export</GhostBtn><GhostBtn T={T} onClick={()=>fRef.current?.click()}><Upload size={14}/>Import</GhostBtn><input ref={fRef} type="file" accept=".json" style={{display:'none'}} onChange={importJSON}/></div>
      </div>
      {/* Hero */}
      <div style={{borderRadius:22,padding:'26px 26px',position:'relative',overflow:'hidden',background:`linear-gradient(135deg,${hexAlpha(T.jade,0.1)},${hexAlpha(T.blue,0.06)},${hexAlpha(T.purple,0.04)})`,border:`1px solid ${hexAlpha(T.jade,0.12)}`}}>
        <div style={{position:'absolute',top:-40,right:-40,width:200,height:200,borderRadius:'50%',background:`radial-gradient(circle,${hexAlpha(T.jade,0.15)},transparent 70%)`}}/>
        <p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:hexAlpha(T.jade,0.7),textTransform:'uppercase',letterSpacing:'.08em'}}>Net Worth</p>
        <p style={{fontFamily:"'Sora',sans-serif",fontSize:40,fontWeight:800,letterSpacing:'-.04em',marginTop:4,color:T.t1}}>{INRF(nw)}</p>
        <div style={{display:'flex',gap:8,marginTop:12,flexWrap:'wrap'}}>
          <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'4px 10px',borderRadius:20,fontSize:12,fontWeight:600,background:hexAlpha(health>=60?T.green:T.amber,0.12),color:health>=60?T.green:T.amber}}><Shield size={12}/>Health: {health}/100</span>
          <span style={{display:'inline-flex',alignItems:'center',gap:4,padding:'4px 10px',borderRadius:20,fontSize:12,fontWeight:600,background:hexAlpha(savR>=20?T.green:T.amber,0.12),color:savR>=20?T.green:T.amber}}><PiggyBank size={12}/>Saving {savR}%</span>
        </div>
      </div>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
        <Metric T={T} label="Income" value={INR(tI)} icon={ArrowDownRight} color={T.green} sub="Net this month"/>
        <Metric T={T} label="Spent" value={INR(tE)} icon={ArrowUpRight} color={T.red} sub="This month"/>
        <Metric T={T} label="Investments" value={INR(tInvC)} icon={TrendingUp} color={T.purple} sub={`${tInv>0?((tInvC-tInv)/tInv*100).toFixed(1):0}% returns`}/>
        <Metric T={T} label="Recurring" value={INR(tEMI+tBills)} icon={Receipt} color={T.amber} sub="EMIs + Bills"/>
      </div>
      {/* Quick Actions */}
      <div>
        <p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:10}}>Quick Actions</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(140px,1fr))',gap:8}}>
          {[{l:"Add Expense",i:CreditCard,c:T.red,a:()=>{setEditing(null);setModal("qexp");}},{l:"Add Income",i:Wallet,c:T.green,a:()=>{setEditing(null);setModal("qinc");}},{l:"Analytics",i:BarChart3,c:T.purple,a:()=>nav("analytics")},{l:"Money Flow",i:ArrowRightLeft,c:T.cyan,a:()=>nav("flow")}].map(x=>(
            <button key={x.l} onClick={x.a} style={{display:'flex',alignItems:'center',gap:10,padding:14,borderRadius:16,background:T.card,border:`1px solid ${T.border}`,cursor:'pointer',transition:'all .2s',textAlign:'left'}}>
              <div style={{width:36,height:36,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(x.c,0.08),flexShrink:0}}><x.i size={16} style={{color:x.c}}/></div>
              <span style={{fontSize:12,fontWeight:600,color:T.t2}}>{x.l}</span>
            </button>
          ))}
        </div>
      </div>
      {/* Recent + Bills */}
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(280px,1fr))',gap:12}}>
        <Card T={T}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em'}}>Recent Transactions</p><button onClick={()=>nav("expenses")} style={{fontSize:11,color:T.jade,background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:2}}>View all<ChevronRight size={12}/></button></div>
          {rTx.length===0?<p style={{color:T.t4,fontSize:13,textAlign:'center',padding:'20px 0'}}>No expenses yet</p>:
            <div style={{display:'flex',flexDirection:'column',gap:2}}>{rTx.map(tx=>{const c=catOf(tx.cat);const IC=c.icon;return(
              <div key={tx.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 4px',borderRadius:10}}>
                <div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:34,height:34,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(c.c,0.08)}}><IC size={14} style={{color:c.c}}/></div><div><p style={{fontSize:13,color:T.t2}}>{tx.note||tx.cat}</p><p style={{fontSize:11,color:T.t4}}>{fmtDate(tx.date)}</p></div></div>
                <span style={{fontSize:13,fontWeight:600,color:T.t2}}>-{INR(tx.amount)}</span>
              </div>);})}</div>}
        </Card>
        <Card T={T}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:12}}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em'}}>Upcoming Bills</p><button onClick={()=>nav("bills")} style={{fontSize:11,color:T.jade,background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:2}}>Manage<ChevronRight size={12}/></button></div>
          {uBills.length===0?<p style={{color:T.t4,fontSize:13,textAlign:'center',padding:'20px 0'}}>All clear</p>:
            <div style={{display:'flex',flexDirection:'column',gap:2}}>{uBills.map(b=>(
              <div key={b.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'8px 4px'}}>
                <div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:34,height:34,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(T.amber,0.08)}}><Clock size={14} style={{color:T.amber}}/></div><div><p style={{fontSize:13,color:T.t2}}>{b.name}</p><p style={{fontSize:11,color:T.t4}}>Due {b.due}th</p></div></div>
                <span style={{fontSize:13,fontWeight:600,color:T.amber}}>{INR(b.amount)}</span>
              </div>))}</div>}
        </Card>
      </div>
      {/* Goals */}
      {D.goals.length>0&&<Card T={T}><div style={{display:'flex',justifyContent:'space-between',alignItems:'center',marginBottom:14}}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em'}}>Goals</p><button onClick={()=>nav("goals")} style={{fontSize:11,color:T.jade,background:'none',border:'none',cursor:'pointer',display:'flex',alignItems:'center',gap:2}}>View all<ChevronRight size={12}/></button></div>
        <div style={{display:'flex',flexDirection:'column',gap:14}}>{D.goals.slice(0,3).map(g=>{const p=g.target>0?Math.min(Math.round((g.saved/g.target)*100),100):0;return(<div key={g.id}><div style={{display:'flex',justifyContent:'space-between',marginBottom:6}}><span style={{fontSize:13,color:T.t2}}>{g.name}</span><span style={{fontSize:11,color:T.t3}}>{p}%</span></div><div style={{height:6,borderRadius:10,background:T.card,overflow:'hidden'}}><div style={{height:'100%',borderRadius:10,width:`${p}%`,background:p>=100?T.green:`linear-gradient(90deg,${T.purple},${T.cyan})`,transition:'width .7s'}}/></div></div>);})}</div>
      </Card>}
    </div>);
  };

  // ═══ INCOME ═══
  const PgIncome = () => {
    const [f,sf]=useState({month:CM,gross:"",pf:"",tax:"",ded:"",type:"salary",note:""});
    const cn=x=>(+x.gross||0)-(+x.pf||0)-(+x.tax||0)-(+x.ded||0);
    const save=()=>{
      if(!f.month){ vErr("Select a month"); return; }
      if(!f.gross || +f.gross <= 0){ vErr("Gross amount must be greater than 0"); return; }
      if(+f.pf < 0 || +f.tax < 0 || +f.ded < 0){ vErr("Deductions cannot be negative"); return; }
      clearErr();
      const i={...f,gross:+f.gross,pf:+f.pf||0,tax:+f.tax||0,ded:+f.ded||0,net:cn(f)};
      if(editing){upd("income",editing.id,i);setEditing(null);}else add("income",i);
      setModal(null);sf({month:CM,gross:"",pf:"",tax:"",ded:"",type:"salary",note:""});
    };
    const cd=[];for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);const m=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;cd.push({month:MO[d.getMonth()],net:D.income.filter(x=>x.month===m).reduce((s,x)=>s+x.net,0)});}
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Income" sub="Track salary & earnings" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({month:CM,gross:"",pf:"",tax:"",ded:"",type:"salary",note:""});setModal("income");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
        <Metric T={T} label="Net (Month)" value={INR(tI)} icon={Wallet} color={T.green}/>
        <Metric T={T} label="Gross" value={INR(mI.reduce((s,i)=>s+i.gross,0))} icon={Banknote} color={T.blue}/>
        <Metric T={T} label="Deductions" value={INR(mI.reduce((s,i)=>s+i.pf+i.tax+i.ded,0))} icon={ArrowDownRight} color={T.red}/>
      </div>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:14}}>6-Month Trend</p>
        <ResponsiveContainer width="100%" height={200}><AreaChart data={cd}><CartesianGrid strokeDasharray="3 3" stroke={T.chartGrid}/><XAxis dataKey="month" tick={AX} axisLine={false} tickLine={false}/><YAxis tick={AX} axisLine={false} tickLine={false} tickFormatter={v=>INR(v)} width={55}/><Tooltip contentStyle={TT_STYLE} formatter={v=>INRF(v)}/><defs><linearGradient id="ig" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={T.green} stopOpacity={.25}/><stop offset="100%" stopColor={T.green} stopOpacity={0}/></linearGradient></defs><Area type="monotone" dataKey="net" stroke={T.green} fill="url(#ig)" strokeWidth={2}/></AreaChart></ResponsiveContainer>
      </Card>
      {D.income.length===0?<Empty T={T} icon={Wallet} title="No income" desc="Add your salary or earnings" action="Add Income" onAction={()=>setModal("income")}/>:
        <Card T={T} style={{padding:0,overflow:'hidden'}}><div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:13,borderCollapse:'collapse'}}>
          <thead><tr style={{background:T.tableHover}}>{["Month","Type","Gross","Ded.","Net",""].map(h=><th key={h} style={{padding:'12px 16px',textAlign:h==="Month"||h==="Type"?'left':'right',color:T.t3,fontSize:11,fontWeight:600,textTransform:'uppercase',letterSpacing:'.05em'}}>{h}</th>)}</tr></thead>
          <tbody>{D.income.sort((a,b)=>b.month.localeCompare(a.month)).map(i=>(
            <tr key={i.id} style={{borderTop:`1px solid ${T.border}`}}>
              <td style={{padding:'12px 16px',color:T.t2}}>{i.month}</td>
              <td style={{padding:'12px 16px'}}><span style={{padding:'2px 8px',borderRadius:6,fontSize:10,fontWeight:600,textTransform:'uppercase',background:hexAlpha(i.type==='salary'?T.green:T.purple,0.1),color:i.type==='salary'?T.green:T.purple}}>{i.type}</span></td>
              <td style={{padding:'12px 16px',textAlign:'right',color:T.t2}}>{INRF(i.gross)}</td>
              <td style={{padding:'12px 16px',textAlign:'right',color:hexAlpha(T.red,0.6)}}>{INRF(i.pf+i.tax+i.ded)}</td>
              <td style={{padding:'12px 16px',textAlign:'right',fontWeight:600,color:T.green}}>{INRF(i.net)}</td>
              <td style={{padding:'12px 16px',textAlign:'right'}}><div style={{display:'flex',justifyContent:'flex-end',gap:4}}>
                <button onClick={()=>{setEditing(i);sf(i);setModal("income");}} style={{padding:4,borderRadius:8,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={13}/></button>
                <button onClick={()=>del("income",i.id)} style={{padding:4,borderRadius:8,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={13}/></button>
              </div></td>
            </tr>))}</tbody>
        </table></div></Card>}
      <Modal T={T} formErr={formErr} open={modal==="income"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit Income":"Add Income"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Month" type="month" value={f.month} onChange={e=>sf({...f,month:e.target.value})}/><Sel T={T} label="Type" value={f.type} onChange={e=>sf({...f,type:e.target.value})} options={["salary","bonus","freelance","other"]}/></div>
          <Inp T={T} label="Gross Amount" type="number" value={f.gross} onChange={e=>sf({...f,gross:e.target.value})} placeholder="85000"/>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}><Inp T={T} label="PF" type="number" value={f.pf} onChange={e=>sf({...f,pf:e.target.value})}/><Inp T={T} label="Tax" type="number" value={f.tax} onChange={e=>sf({...f,tax:e.target.value})}/><Inp T={T} label="Other Ded." type="number" value={f.ded} onChange={e=>sf({...f,ded:e.target.value})}/></div>
          <div style={{padding:14,borderRadius:14,background:hexAlpha(T.green,0.06),border:`1px solid ${hexAlpha(T.green,0.12)}`}}><p style={{fontSize:11,color:T.t3,textTransform:'uppercase',letterSpacing:'.06em'}}>Net In-Hand</p><p style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:700,color:T.green,marginTop:4}}>{INRF(cn(f))}</p></div>
          <Inp T={T} label="Note" value={f.note} onChange={e=>sf({...f,note:e.target.value})} placeholder="April salary"/>
          <PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn>
        </div>
      </Modal>
    </div>);
  };

  // ═══ EXPENSES ═══
  const PgExpenses = () => {
    const [f,sf]=useState({date:new Date().toISOString().slice(0,10),amount:"",cat:"Food",note:""});
    const save=()=>{
      if(!f.date){ vErr("Select a date"); return; }
      if(!f.amount || +f.amount <= 0){ vErr("Amount must be greater than 0"); return; }
      if(!f.cat){ vErr("Select a category"); return; }
      clearErr();
      const i={...f,amount:+f.amount};
      if(editing){upd("expenses",editing.id,i);setEditing(null);}else add("expenses",i);
      setModal(null);sf({date:new Date().toISOString().slice(0,10),amount:"",cat:"Food",note:""});
    };
    const bc={};mE.forEach(e=>{bc[e.cat]=(bc[e.cat]||0)+e.amount;});
    const pd=Object.entries(bc).map(([n,v])=>({name:n,value:v,fill:catOf(n).c})).sort((a,b)=>b.value-a.value);
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Expenses" sub="Track every rupee" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({date:new Date().toISOString().slice(0,10),amount:"",cat:"Food",note:""});setModal("expense");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
        <Metric T={T} label="This Month" value={INR(tE)} icon={CreditCard} color={T.red}/>
        <Metric T={T} label="Daily Avg" value={INR(Math.round(tE/Math.max(new Date().getDate(),1)))} icon={Calendar} color={T.amber}/>
        <Metric T={T} label="Top Category" value={pd[0]?.name||"—"} icon={BarChart3} color={T.purple} sub={pd[0]?INR(pd[0].value):""}/>
      </div>
      {pd.length>0&&<Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>Breakdown</p>
        <div style={{display:'flex',flexDirection:'column',gap:16,alignItems:'center'}}>
          <ResponsiveContainer width="100%" height={200}><PieChart><Pie data={pd} innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3} strokeWidth={0}>{pd.map((e,i)=><Cell key={i} fill={e.fill}/>)}</Pie><Tooltip contentStyle={TT_STYLE} formatter={v=>INRF(v)}/></PieChart></ResponsiveContainer>
          <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:'6px 24px',width:'100%'}}>{pd.map(p=><div key={p.name} style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:8,height:8,borderRadius:4,background:p.fill,flexShrink:0}}/><span style={{fontSize:12,color:T.t3,flex:1}}>{p.name}</span><span style={{fontSize:12,fontWeight:600,color:T.t2}}>{INR(p.value)}</span></div>)}</div>
        </div></Card>}
      {mE.length===0?<Empty T={T} icon={CreditCard} title="No expenses" desc="Start tracking" action="Add Expense" onAction={()=>setModal("expense")}/>:
        <Card T={T} style={{padding:0,overflow:'hidden'}}><div style={{padding:'14px 18px',borderBottom:`1px solid ${T.border}`}}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em'}}>{mE.length} transactions</p></div>
          {mE.sort((a,b)=>new Date(b.date)-new Date(a.date)).map(e=>{const c=catOf(e.cat);const IC=c.icon;return(
            <div key={e.id} style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'10px 18px',borderTop:`1px solid ${T.border}`}}>
              <div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:34,height:34,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(c.c,0.08)}}><IC size={14} style={{color:c.c}}/></div><div><p style={{fontSize:13,color:T.t2}}>{e.note||e.cat}</p><p style={{fontSize:11,color:T.t4}}>{fmtDate(e.date)} · {e.cat}</p></div></div>
              <div style={{display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:13,fontWeight:600,color:T.t2}}>{INRF(e.amount)}</span>
                <button onClick={()=>{setEditing(e);sf(e);setModal("expense");}} style={{padding:3,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={12}/></button>
                <button onClick={()=>del("expenses",e.id)} style={{padding:3,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={12}/></button></div>
            </div>);})}
        </Card>}
      <Modal T={T} formErr={formErr} open={modal==="expense"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit Expense":"Add Expense"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Date" type="date" value={f.date} onChange={e=>sf({...f,date:e.target.value})}/><Inp T={T} label="Amount (₹)" type="number" value={f.amount} onChange={e=>sf({...f,amount:e.target.value})} placeholder="500"/></div><Sel T={T} label="Category" value={f.cat} onChange={e=>sf({...f,cat:e.target.value})} options={CATS.map(c=>c.n)}/><Inp T={T} label="Note" value={f.note} onChange={e=>sf({...f,note:e.target.value})} placeholder="What for?"/><PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn></div>
      </Modal>
    </div>);
  };

  // ═══ INVESTMENTS ═══
  const PgInvest = () => {
    const [f,sf]=useState({name:"",type:"Mutual Funds",invested:"",current:"",date:new Date().toISOString().slice(0,10)});
    const save=()=>{
      if(!f.name.trim()){ vErr("Enter investment name"); return; }
      if(!f.invested || +f.invested <= 0){ vErr("Invested amount must be greater than 0"); return; }
      if(+f.current < 0){ vErr("Current value cannot be negative"); return; }
      if(!f.date){ vErr("Select a date"); return; }
      clearErr();
      const i={...f,invested:+f.invested,current:+f.current||0};
      if(editing){upd("investments",editing.id,i);setEditing(null);}else add("investments",i);
      setModal(null);sf({name:"",type:"Mutual Funds",invested:"",current:"",date:new Date().toISOString().slice(0,10)});
    };
    const bt={};D.investments.forEach(i=>{bt[i.type]=(bt[i.type]||0)+i.current;});const ad=Object.entries(bt).map(([n,v])=>({name:n,value:v,fill:INV_C[n]||"#6b7280"}));const tr=tInvC-tInv;
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Investments" sub="Portfolio overview" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({name:"",type:"Mutual Funds",invested:"",current:"",date:new Date().toISOString().slice(0,10)});setModal("invest");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
        <Metric T={T} label="Invested" value={INR(tInv)} icon={TrendingUp} color={T.purple}/><Metric T={T} label="Current" value={INR(tInvC)} icon={CircleDollarSign} color={T.cyan}/><Metric T={T} label="Returns" value={INR(tr)} icon={tr>=0?ArrowUpRight:ArrowDownRight} color={tr>=0?T.green:T.red} sub={`${tInv>0?((tr/tInv)*100).toFixed(1):0}%`}/><Metric T={T} label="Holdings" value={D.investments.length} icon={Briefcase} color={T.blue}/>
      </div>
      {ad.length>0&&<Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>Allocation</p>
        <div style={{display:'flex',flexDirection:'column',gap:16,alignItems:'center'}}><ResponsiveContainer width="100%" height={200}><PieChart><Pie data={ad} innerRadius={55} outerRadius={90} dataKey="value" paddingAngle={3} strokeWidth={0}>{ad.map((e,i)=><Cell key={i} fill={e.fill}/>)}</Pie><Tooltip contentStyle={TT_STYLE} formatter={v=>INRF(v)}/></PieChart></ResponsiveContainer>
          <div style={{display:'flex',flexDirection:'column',gap:6,width:'100%'}}>{ad.sort((a,b)=>b.value-a.value).map(p=><div key={p.name} style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:8,height:8,borderRadius:4,background:p.fill,flexShrink:0}}/><span style={{fontSize:12,color:T.t3,flex:1}}>{p.name}</span><span style={{fontSize:12,fontWeight:600,color:T.t2}}>{INR(p.value)}</span></div>)}</div></div></Card>}
      {D.investments.length===0?<Empty T={T} icon={TrendingUp} title="No investments" desc="Track portfolio" action="Add" onAction={()=>setModal("invest")}/>:
        <div style={{display:'flex',flexDirection:'column',gap:8}}>{D.investments.map(inv=>{const r=inv.current-inv.invested;const p=inv.invested>0?((r/inv.invested)*100).toFixed(1):0;return(
          <Card key={inv.id} T={T} style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <div style={{display:'flex',alignItems:'center',gap:12}}><div style={{width:40,height:40,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(INV_C[inv.type]||'#6b7280',0.08)}}><TrendingUp size={16} style={{color:INV_C[inv.type]}}/></div><div><p style={{fontSize:14,fontWeight:600,color:T.t1}}>{inv.name}</p><p style={{fontSize:11,color:T.t4}}>{inv.type} · {INR(inv.invested)}</p></div></div>
            <div style={{display:'flex',alignItems:'center',gap:14}}><div style={{textAlign:'right'}}><p style={{fontSize:14,fontWeight:600,color:T.t1}}>{INR(inv.current)}</p><p style={{fontSize:11,color:r>=0?T.green:T.red}}>{r>=0?'+':''}{p}%</p></div>
              <div style={{display:'flex',gap:2}}><button onClick={()=>{setEditing(inv);sf(inv);setModal("invest");}} style={{padding:4,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={13}/></button><button onClick={()=>del("investments",inv.id)} style={{padding:4,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={13}/></button></div></div>
          </Card>)})}</div>}
      <Modal T={T} formErr={formErr} open={modal==="invest"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit":"Add Investment"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}><Inp T={T} label="Name" value={f.name} onChange={e=>sf({...f,name:e.target.value})} placeholder="Axis Bluechip"/><Sel T={T} label="Type" value={f.type} onChange={e=>sf({...f,type:e.target.value})} options={INV_T}/><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Invested (₹)" type="number" value={f.invested} onChange={e=>sf({...f,invested:e.target.value})}/><Inp T={T} label="Current (₹)" type="number" value={f.current} onChange={e=>sf({...f,current:e.target.value})}/></div><Inp T={T} label="Date" type="date" value={f.date} onChange={e=>sf({...f,date:e.target.value})}/><PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn></div>
      </Modal>
    </div>);
  };

  // ═══ MONEY FLOW ═══
  const PgFlow = () => {
    const gr=mI.reduce((s,i)=>s+i.gross,0);const dd=mI.reduce((s,i)=>s+i.pf+i.tax+i.ded,0);const n=tI;const ex=tE;const em=tEMI;const sv=n-ex-em;const pc=v=>n>0?Math.round((v/n)*100):0;
    const suggs=[];if(pc(ex)>50)suggs.push({t:"warn",m:`Spending ${pc(ex)}% — cut non-essentials.`});if(pc(em)>35)suggs.push({t:"err",m:`EMIs at ${pc(em)}% — prepay high-interest loans.`});if(pc(sv)<20)suggs.push({t:"warn",m:`Saving only ${pc(sv)}%. Target 20%+.`});else suggs.push({t:"ok",m:`Great ${pc(sv)}% savings! Direct surplus to SIPs.`});if(!D.goals.some(g=>g.name.toLowerCase().includes("emergency")))suggs.push({t:"info",m:"Create an emergency fund — target 6 months expenses."});
    const ideal={needs:n*.5,wants:n*.3,savs:n*.2};const nc=["Rent","Utilities","Medical","Transport","Fuel","Education"];const an=mE.filter(e=>nc.includes(e.cat)).reduce((s,e)=>s+e.amount,0)+em;const aw=ex-mE.filter(e=>nc.includes(e.cat)).reduce((s,e)=>s+e.amount,0);
    const FB=({label,amount,color,pct})=>(<div style={{marginBottom:12}}><div style={{display:'flex',justifyContent:'space-between',marginBottom:4}}><span style={{fontSize:13,color:T.t3}}>{label}</span><span style={{fontSize:13,fontWeight:600,color:T.t2}}>{INR(amount)} <span style={{color:T.t4}}>({pct}%)</span></span></div><div style={{height:10,borderRadius:8,background:T.card,overflow:'hidden'}}><div style={{height:'100%',borderRadius:8,width:`${Math.min(pct,100)}%`,background:color,transition:'width 1s'}}/></div></div>);
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Money Flow" sub="Where your money goes" goBack={()=>nav("home")}/>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>Monthly Flow</p>
        <FB label="Gross Salary" amount={gr} color={T.blue} pct={100}/><div style={{textAlign:'center',padding:'4px 0'}}><ChevronDown size={16} style={{color:T.t4}}/></div>
        <FB label="Deductions (PF + Tax)" amount={dd} color={T.amber} pct={gr>0?Math.round((dd/gr)*100):0}/><div style={{textAlign:'center',padding:'4px 0'}}><ChevronDown size={16} style={{color:T.t4}}/></div>
        <FB label="Net Income" amount={n} color={T.green} pct={gr>0?Math.round((n/gr)*100):0}/><p style={{textAlign:'center',fontSize:10,color:T.t4,textTransform:'uppercase',letterSpacing:'.1em',padding:'8px 0'}}>splits into</p>
        <FB label="Expenses" amount={ex} color={T.red} pct={pc(ex)}/><FB label="EMIs" amount={em} color={T.orange} pct={pc(em)}/><FB label="Savings" amount={Math.max(sv,0)} color={T.purple} pct={Math.max(pc(sv),0)}/>
      </Card>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>50 / 30 / 20 Rule</p>
        <ResponsiveContainer width="100%" height={180}><BarChart data={[{name:"Needs (50%)",ideal:ideal.needs,actual:an},{name:"Wants (30%)",ideal:ideal.wants,actual:aw},{name:"Save (20%)",ideal:ideal.savs,actual:Math.max(sv,0)}]} layout="vertical" barGap={4}><CartesianGrid strokeDasharray="3 3" stroke={T.chartGrid}/><XAxis type="number" tick={AX} axisLine={false} tickLine={false} tickFormatter={v=>INR(v)}/><YAxis type="category" dataKey="name" tick={AX} axisLine={false} tickLine={false} width={90}/><Tooltip contentStyle={TT_STYLE} formatter={v=>INRF(v)}/><Bar dataKey="ideal" fill={hexAlpha(T.jade,0.15)} radius={[0,6,6,0]} name="Ideal"/><Bar dataKey="actual" fill={T.jade} radius={[0,6,6,0]} name="Actual"/></BarChart></ResponsiveContainer>
      </Card>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:14}}>Suggestions</p>
        <div style={{display:'flex',flexDirection:'column',gap:10}}>{suggs.map((s,i)=>{const cs={warn:T.amber,err:T.red,ok:T.green,info:T.blue};const ic={warn:AlertTriangle,err:AlertTriangle,ok:CheckCircle,info:Info};const IC=ic[s.t];return(<div key={i} style={{display:'flex',gap:10,padding:14,borderRadius:14,border:`1px solid ${hexAlpha(cs[s.t],0.15)}`,background:hexAlpha(cs[s.t],0.04),color:cs[s.t]}}><IC size={16} style={{flexShrink:0,marginTop:1}}/><p style={{fontSize:13,lineHeight:1.5}}>{s.m}</p></div>);})}</div>
      </Card>
    </div>);
  };

  // ═══ EMIs ═══
  const PgEMIs = () => {
    const [f,sf]=useState({name:"",total:"",emi:"",tenure:"",remaining:"",start:new Date().toISOString().slice(0,10)});
    const save=()=>{
      if(!f.name.trim()){ vErr("Enter loan name"); return; }
      if(!f.total || +f.total <= 0){ vErr("Loan amount must be greater than 0"); return; }
      if(!f.emi || +f.emi <= 0){ vErr("EMI must be greater than 0"); return; }
      if(!f.tenure || +f.tenure <= 0){ vErr("Tenure must be greater than 0"); return; }
      if(+f.remaining < 0){ vErr("Remaining months cannot be negative"); return; }
      if(+f.remaining > +f.tenure){ vErr("Remaining cannot exceed tenure"); return; }
      clearErr();
      const i={...f,total:+f.total,emi:+f.emi,tenure:+f.tenure,remaining:+f.remaining||0};
      if(editing){upd("emis",editing.id,i);setEditing(null);}else add("emis",i);setModal(null);
    };
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="EMIs & Loans" sub="Track liabilities" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({name:"",total:"",emi:"",tenure:"",remaining:"",start:new Date().toISOString().slice(0,10)});setModal("emi");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(150px,1fr))',gap:12}}>
        <Metric T={T} label="Monthly EMI" value={INR(tEMI)} icon={Landmark} color={T.amber}/><Metric T={T} label="Outstanding" value={INR(D.emis.reduce((s,e)=>s+e.emi*e.remaining,0))} icon={AlertTriangle} color={T.red}/><Metric T={T} label="Active" value={D.emis.length} icon={Briefcase} color={T.blue}/>
      </div>
      {D.emis.length===0?<Empty T={T} icon={Landmark} title="No loans" desc="Track EMIs here" action="Add Loan" onAction={()=>setModal("emi")}/>:
        D.emis.map(l=>{const pd=l.tenure-l.remaining;const pc=Math.round((pd/l.tenure)*100);return(
          <Card key={l.id} T={T}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:16}}><div><p style={{fontFamily:"'Sora',sans-serif",fontSize:18,fontWeight:700,color:T.t1}}>{l.name}</p><p style={{fontSize:11,color:T.t4,marginTop:2}}>Started {fmtDate(l.start)} · {l.remaining} mo left</p></div><div style={{display:'flex',gap:4}}><button onClick={()=>{setEditing(l);sf(l);setModal("emi");}} style={{padding:6,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={14}/></button><button onClick={()=>del("emis",l.id)} style={{padding:6,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={14}/></button></div></div>
            <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(100px,1fr))',gap:12,marginBottom:16}}><div><p style={{fontSize:10,color:T.t4,textTransform:'uppercase'}}>Loan</p><p style={{fontWeight:600,marginTop:2,color:T.t1}}>{INRF(l.total)}</p></div><div><p style={{fontSize:10,color:T.t4,textTransform:'uppercase'}}>EMI</p><p style={{fontWeight:600,color:T.amber,marginTop:2}}>{INRF(l.emi)}</p></div><div><p style={{fontSize:10,color:T.t4,textTransform:'uppercase'}}>Left</p><p style={{fontWeight:600,marginTop:2,color:T.t1}}>{l.remaining} mo</p></div><div><p style={{fontSize:10,color:T.t4,textTransform:'uppercase'}}>Due</p><p style={{fontWeight:600,color:T.red,marginTop:2}}>{INRF(l.emi*l.remaining)}</p></div></div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:T.t4,marginBottom:6}}><span>{pc}% paid</span><span>{pd}/{l.tenure}</span></div>
            <div style={{height:8,borderRadius:10,background:T.card,overflow:'hidden'}}><div style={{height:'100%',borderRadius:10,background:`linear-gradient(90deg,${T.jade2},${T.jade})`,width:`${pc}%`,transition:'width .7s'}}/></div>
          </Card>);})}
      <Modal T={T} formErr={formErr} open={modal==="emi"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit Loan":"Add Loan"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}><Inp T={T} label="Name" value={f.name} onChange={e=>sf({...f,name:e.target.value})} placeholder="Home Loan"/><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Total (₹)" type="number" value={f.total} onChange={e=>sf({...f,total:e.target.value})}/><Inp T={T} label="EMI (₹)" type="number" value={f.emi} onChange={e=>sf({...f,emi:e.target.value})}/></div><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Tenure (mo)" type="number" value={f.tenure} onChange={e=>sf({...f,tenure:e.target.value})}/><Inp T={T} label="Remaining" type="number" value={f.remaining} onChange={e=>sf({...f,remaining:e.target.value})}/></div><Inp T={T} label="Start Date" type="date" value={f.start} onChange={e=>sf({...f,start:e.target.value})}/><PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn></div>
      </Modal>
    </div>);
  };

  // ═══ GOALS ═══
  const PgGoals = () => {
    const [f,sf]=useState({name:"",target:"",saved:"",deadline:""});
    const save=()=>{
      if(!f.name.trim()){ vErr("Enter goal name"); return; }
      if(!f.target || +f.target <= 0){ vErr("Target amount must be greater than 0"); return; }
      if(+f.saved < 0){ vErr("Saved amount cannot be negative"); return; }
      clearErr();
      const i={...f,target:+f.target,saved:+f.saved||0};
      if(editing){upd("goals",editing.id,i);setEditing(null);}else add("goals",i);setModal(null);
    };
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Financial Goals" sub="Track savings targets" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({name:"",target:"",saved:"",deadline:""});setModal("goal");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      {D.goals.length===0?<Empty T={T} icon={Target} title="No goals" desc="Set savings targets" action="Add Goal" onAction={()=>setModal("goal")}/>:
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fill,minmax(300px,1fr))',gap:14}}>{D.goals.map(g=>{const p=g.target>0?Math.min(Math.round((g.saved/g.target)*100),100):0;const rem=g.target-g.saved;const dl=g.deadline?dLeft(g.deadline):null;const mo=dl&&dl>0&&rem>0?Math.ceil(rem/(dl/30)):null;return(
          <Card key={g.id} T={T}>
            <div style={{display:'flex',justifyContent:'space-between',marginBottom:14}}><div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:42,height:42,borderRadius:14,display:'flex',alignItems:'center',justifyContent:'center',background:p>=100?hexAlpha(T.green,0.1):`linear-gradient(135deg,${hexAlpha(T.purple,0.1)},${hexAlpha(T.cyan,0.06)})`}}>{p>=100?<Award size={20} style={{color:T.green}}/>:<Target size={20} style={{color:T.purple}}/>}</div><div><p style={{fontWeight:600,fontSize:15,color:T.t1}}>{g.name}</p>{dl!==null&&<p style={{fontSize:11,color:T.t4,marginTop:1}}>{dl>0?`${dl} days left`:"Overdue"}</p>}</div></div>
              <div style={{display:'flex',gap:2}}><button onClick={()=>{setEditing(g);sf(g);setModal("goal");}} style={{padding:4,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={13}/></button><button onClick={()=>del("goals",g.id)} style={{padding:4,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={13}/></button></div></div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:13,marginBottom:6}}><span style={{color:T.green,fontWeight:600}}>{INRF(g.saved)}</span><span style={{color:T.t3}}>{INRF(g.target)}</span></div>
            <div style={{height:8,borderRadius:10,background:T.card,overflow:'hidden',marginBottom:6}}><div style={{height:'100%',borderRadius:10,width:`${p}%`,background:p>=100?T.green:`linear-gradient(90deg,${T.purple},${T.cyan})`,transition:'width .7s'}}/></div>
            <div style={{display:'flex',justifyContent:'space-between',fontSize:11,color:T.t4}}><span>{p}%</span>{rem>0&&<span>{INR(rem)} to go</span>}</div>
            {mo&&rem>0&&<div style={{marginTop:12,padding:10,borderRadius:12,fontSize:12,display:'flex',alignItems:'center',gap:6,background:hexAlpha(T.blue,0.05),border:`1px solid ${hexAlpha(T.blue,0.1)}`,color:T.blue}}><Sparkles size={13}/>Save {INRF(mo)}/month</div>}
            {p>=100&&<div style={{marginTop:12,padding:10,borderRadius:12,fontSize:12,display:'flex',alignItems:'center',gap:6,background:hexAlpha(T.green,0.05),border:`1px solid ${hexAlpha(T.green,0.1)}`,color:T.green}}><Award size={13}/>Goal achieved!</div>}
          </Card>)})}</div>}
      <Modal T={T} formErr={formErr} open={modal==="goal"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit Goal":"Add Goal"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}><Inp T={T} label="Name" value={f.name} onChange={e=>sf({...f,name:e.target.value})} placeholder="Emergency Fund"/><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Target (₹)" type="number" value={f.target} onChange={e=>sf({...f,target:e.target.value})}/><Inp T={T} label="Saved (₹)" type="number" value={f.saved} onChange={e=>sf({...f,saved:e.target.value})}/></div><Inp T={T} label="Deadline" type="date" value={f.deadline} onChange={e=>sf({...f,deadline:e.target.value})}/><PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn></div>
      </Modal>
    </div>);
  };

  // ═══ BILLS ═══
  const PgBills = () => {
    const [f,sf]=useState({name:"",amount:"",due:"",cat:"Subscriptions"});
    const save=()=>{
      if(!f.name.trim()){ vErr("Enter bill name"); return; }
      if(!f.amount || +f.amount <= 0){ vErr("Amount must be greater than 0"); return; }
      if(!f.due || +f.due < 1 || +f.due > 31){ vErr("Due date must be between 1 and 31"); return; }
      clearErr();
      const i={...f,amount:+f.amount,due:+f.due};
      if(editing){upd("bills",editing.id,i);setEditing(null);}else add("bills",i);setModal(null);
    };
    const td=new Date().getDate();
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Bills & Subscriptions" sub="Recurring expenses" goBack={()=>nav("home")} right={<PrimaryBtn T={T} onClick={()=>{setEditing(null);sf({name:"",amount:"",due:"",cat:"Subscriptions"});setModal("bill");}}><Plus size={15}/>Add</PrimaryBtn>}/>
      <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:12}}><Metric T={T} label="Monthly" value={INR(tBills)} icon={Receipt} color={T.blue}/><Metric T={T} label="Yearly" value={INR(tBills*12)} icon={Calendar} color={T.purple}/></div>
      {D.bills.length===0?<Empty T={T} icon={Receipt} title="No bills" desc="Track recurring bills" action="Add Bill" onAction={()=>setModal("bill")}/>:
        <div style={{display:'flex',flexDirection:'column',gap:8}}>{D.bills.sort((a,b)=>a.due-b.due).map(b=>{const past=b.due<td;const soon=!past&&b.due-td<=3;return(
          <Card key={b.id} T={T} style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
            <div style={{display:'flex',alignItems:'center',gap:10}}><div style={{width:38,height:38,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:hexAlpha(past?T.green:soon?T.amber:T.blue,0.08)}}>{past?<CheckCircle size={16} style={{color:T.green}}/>:soon?<AlertTriangle size={16} style={{color:T.amber}}/>:<Clock size={16} style={{color:T.blue}}/>}</div><div><p style={{fontSize:14,fontWeight:600,color:T.t1}}>{b.name}</p><p style={{fontSize:11,color:T.t4}}>Due {b.due}th · {b.cat}</p></div></div>
            <div style={{display:'flex',alignItems:'center',gap:10}}><span style={{fontSize:14,fontWeight:600,color:T.t2}}>{INRF(b.amount)}</span><button onClick={()=>{setEditing(b);sf(b);setModal("bill");}} style={{padding:3,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Edit3 size={12}/></button><button onClick={()=>del("bills",b.id)} style={{padding:3,background:'none',border:'none',color:T.t4,cursor:'pointer'}}><Trash2 size={12}/></button></div>
          </Card>)})}</div>}
      <Modal T={T} formErr={formErr} open={modal==="bill"} onClose={()=>{setModal(null);setEditing(null);clearErr();}} title={editing?"Edit Bill":"Add Bill"}>
        <div style={{display:'flex',flexDirection:'column',gap:14}}><Inp T={T} label="Name" value={f.name} onChange={e=>sf({...f,name:e.target.value})} placeholder="Netflix"/><div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Amount (₹)" type="number" value={f.amount} onChange={e=>sf({...f,amount:e.target.value})}/><Inp T={T} label="Due Date" type="number" value={f.due} onChange={e=>sf({...f,due:e.target.value})} placeholder="15"/></div><Sel T={T} label="Category" value={f.cat} onChange={e=>sf({...f,cat:e.target.value})} options={["Subscriptions","Utilities","Rent","Insurance","Other"]}/><PrimaryBtn T={T} full onClick={save}>{editing?"Update":"Add"}</PrimaryBtn></div>
      </Modal>
    </div>);
  };

  // ═══ ANALYTICS ═══
  const PgAnalytics = () => {
    const mos=[];for(let i=5;i>=0;i--){const d=new Date();d.setMonth(d.getMonth()-i);const m=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;const inc=D.income.filter(x=>x.month===m).reduce((s,x)=>s+x.net,0);const exp=D.expenses.filter(x=>x.date?.startsWith(m)).reduce((s,x)=>s+x.amount,0);mos.push({month:MO[d.getMonth()],income:inc,expenses:exp,savings:inc-exp-tEMI,savRate:inc>0?Math.round(((inc-exp-tEMI)/inc)*100):0});}
    const prev=mos[mos.length-2];const cur=mos[mos.length-1];const ec=prev?.expenses>0?Math.round(((cur.expenses-prev.expenses)/prev.expenses)*100):0;
    const lk=(()=>{const d=new Date();d.setMonth(d.getMonth()-1);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`;})();const lme=D.expenses.filter(e=>e.date?.startsWith(lk));
    const cc=CATS.map(c=>{const t=mE.filter(e=>e.cat===c.n).reduce((s,e)=>s+e.amount,0);const l=lme.filter(e=>e.cat===c.n).reduce((s,e)=>s+e.amount,0);return{n:c.n,cur:t,prev:l,diff:t-l,c:c.c};}).filter(c=>c.cur>0||c.prev>0).sort((a,b)=>b.cur-a.cur);
    return (<div key={pk} className="page-enter" style={{display:'flex',flexDirection:'column',gap:20}}>
      <PageHead T={T} title="Analytics" sub="Deep dive into patterns" goBack={()=>nav("home")}/>
      <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(140px,1fr))',gap:12}}>
        <Metric T={T} label="Savings Rate" value={`${cur.savRate}%`} icon={PiggyBank} color={cur.savRate>=20?T.green:T.amber}/><Metric T={T} label="Expense Δ" value={`${ec>=0?'+':''}${ec}%`} icon={ec>0?ArrowUpRight:ArrowDownRight} color={ec>0?T.red:T.green} sub="vs last month"/><Metric T={T} label="Health" value={health} icon={Shield} color={health>=70?T.green:T.amber}/><Metric T={T} label="Returns" value={`${tInv>0?((tInvC-tInv)/tInv*100).toFixed(1):0}%`} icon={TrendingUp} color={T.purple}/>
      </div>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>Income vs Expenses</p>
        <ResponsiveContainer width="100%" height={220}><BarChart data={mos} barGap={3}><CartesianGrid strokeDasharray="3 3" stroke={T.chartGrid}/><XAxis dataKey="month" tick={AX} axisLine={false} tickLine={false}/><YAxis tick={AX} axisLine={false} tickLine={false} tickFormatter={v=>INR(v)} width={55}/><Tooltip contentStyle={TT_STYLE} formatter={v=>INRF(v)}/><Bar dataKey="income" fill={T.green} radius={[6,6,0,0]} name="Income"/><Bar dataKey="expenses" fill={T.red} radius={[6,6,0,0]} name="Expenses"/><Legend wrapperStyle={{fontSize:11,color:T.t3}}/></BarChart></ResponsiveContainer>
      </Card>
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:16}}>Savings Rate Trend</p>
        <ResponsiveContainer width="100%" height={180}><LineChart data={mos}><CartesianGrid strokeDasharray="3 3" stroke={T.chartGrid}/><XAxis dataKey="month" tick={AX} axisLine={false} tickLine={false}/><YAxis tick={AX} axisLine={false} tickLine={false} unit="%"/><Tooltip contentStyle={TT_STYLE}/><Line type="monotone" dataKey="savRate" stroke={T.green} strokeWidth={2.5} dot={{fill:T.green,r:4}} name="Savings %"/></LineChart></ResponsiveContainer>
      </Card>
      <Card T={T} style={{padding:0,overflow:'hidden'}}><div style={{padding:'14px 18px',borderBottom:`1px solid ${T.border}`}}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em'}}>Monthly Summary</p></div>
        <div style={{overflowX:'auto'}}><table style={{width:'100%',fontSize:13,borderCollapse:'collapse'}}><thead><tr style={{background:T.tableHover}}>{["Month","Income","Expenses","Savings","Rate"].map(h=><th key={h} style={{padding:'10px 16px',textAlign:h==="Month"?'left':'right',color:T.t3,fontSize:11,fontWeight:600,textTransform:'uppercase'}}>{h}</th>)}</tr></thead>
          <tbody>{mos.map((m,i)=>(<tr key={i} style={{borderTop:`1px solid ${T.border}`}}><td style={{padding:'10px 16px',color:T.t2}}>{m.month}</td><td style={{padding:'10px 16px',textAlign:'right',color:T.green}}>{INR(m.income)}</td><td style={{padding:'10px 16px',textAlign:'right',color:T.red}}>{INR(m.expenses)}</td><td style={{padding:'10px 16px',textAlign:'right',color:T.blue}}>{INR(m.savings)}</td><td style={{padding:'10px 16px',textAlign:'right'}}><span style={{padding:'2px 8px',borderRadius:6,fontSize:10,fontWeight:600,background:hexAlpha(m.savRate>=20?T.green:T.amber,0.1),color:m.savRate>=20?T.green:T.amber}}>{m.savRate}%</span></td></tr>))}</tbody></table></div>
      </Card>
      {cc.length>0&&<Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:14}}>This vs Last Month</p>
        <div style={{display:'flex',flexDirection:'column',gap:8}}>{cc.map(c=>{const mx=Math.max(...cc.map(x=>x.cur),1);return(<div key={c.n} style={{display:'flex',alignItems:'center',gap:10,fontSize:12}}><span style={{width:80,color:T.t3,flexShrink:0,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap'}}>{c.n}</span><div style={{flex:1,height:8,borderRadius:6,background:T.card,overflow:'hidden'}}><div style={{height:'100%',borderRadius:6,background:c.c,width:`${(c.cur/mx)*100}%`}}/></div><span style={{width:50,textAlign:'right',color:T.t2,fontWeight:600}}>{INR(c.cur)}</span><span style={{width:50,textAlign:'right',fontSize:11,color:c.diff>0?T.red:c.diff<0?T.green:T.t4}}>{c.diff>0?'+':''}{c.diff!==0?INR(c.diff):'—'}</span></div>);})}</div>
      </Card>}
      <Card T={T}><p style={{fontFamily:"'Sora',sans-serif",fontSize:11,fontWeight:600,color:T.t3,textTransform:'uppercase',letterSpacing:'.07em',marginBottom:4}}>Budget Planner</p><p style={{fontSize:11,color:T.t4,marginBottom:14}}>Based on net {INRF(tI)}</p>
        <div style={{display:'grid',gridTemplateColumns:'repeat(auto-fit,minmax(160px,1fr))',gap:10}}>{[{l:"Needs (50%)",a:Math.round(tI*.5),c:T.blue,d:"Rent, bills, EMIs"},{l:"Wants (30%)",a:Math.round(tI*.3),c:T.purple,d:"Entertainment, shopping"},{l:"Savings (20%)",a:Math.round(tI*.2),c:T.green,d:"Invest, emergency"}].map(b=>(<div key={b.l} style={{padding:18,borderRadius:16,background:hexAlpha(b.c,0.04),border:`1px solid ${hexAlpha(b.c,0.1)}`}}><p style={{fontSize:11,textTransform:'uppercase',letterSpacing:'.06em',color:b.c,marginBottom:6}}>{b.l}</p><p style={{fontFamily:"'Sora',sans-serif",fontSize:20,fontWeight:700,color:T.t1}}>{INRF(b.a)}</p><p style={{fontSize:11,color:T.t4,marginTop:4}}>{b.d}</p></div>))}</div>
      </Card>
    </div>);
  };

  // ═══ QUICK ADD MODALS ═══
  const QExp = () => {
    const [f,sf]=useState({date:new Date().toISOString().slice(0,10),amount:"",cat:"Food",note:""});
    const qSave=()=>{
      if(!f.date){ vErr("Select a date"); return; }
      if(!f.amount || +f.amount <= 0){ vErr("Amount must be greater than 0"); return; }
      clearErr();
      add("expenses",{...f,amount:+f.amount});setModal(null);
    };
    return <Modal T={T} formErr={formErr} open={modal==="qexp"} onClose={()=>{setModal(null);clearErr();}} title="Quick Add Expense">
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Date" type="date" value={f.date} onChange={e=>sf({...f,date:e.target.value})}/><Inp T={T} label="Amount" type="number" value={f.amount} onChange={e=>sf({...f,amount:e.target.value})} placeholder="₹500"/></div><Sel T={T} label="Category" value={f.cat} onChange={e=>sf({...f,cat:e.target.value})} options={CATS.map(c=>c.n)}/><Inp T={T} label="Note" value={f.note} onChange={e=>sf({...f,note:e.target.value})} placeholder="What for?"/><PrimaryBtn T={T} full onClick={qSave}>Add Expense</PrimaryBtn>
      </div>
    </Modal>;
  };
  const QInc = () => {
    const [f,sf]=useState({month:CM,gross:"",pf:"",tax:"",ded:"",type:"salary",note:""});const n=(+f.gross||0)-(+f.pf||0)-(+f.tax||0)-(+f.ded||0);
    const qSave=()=>{
      if(!f.month){ vErr("Select a month"); return; }
      if(!f.gross || +f.gross <= 0){ vErr("Gross amount must be greater than 0"); return; }
      clearErr();
      add("income",{...f,gross:+f.gross,pf:+f.pf||0,tax:+f.tax||0,ded:+f.ded||0,net:n});setModal(null);
    };
    return <Modal T={T} formErr={formErr} open={modal==="qinc"} onClose={()=>{setModal(null);clearErr();}} title="Quick Add Income">
      <div style={{display:'flex',flexDirection:'column',gap:14}}>
        <div style={{display:'grid',gridTemplateColumns:'1fr 1fr',gap:10}}><Inp T={T} label="Month" type="month" value={f.month} onChange={e=>sf({...f,month:e.target.value})}/><Sel T={T} label="Type" value={f.type} onChange={e=>sf({...f,type:e.target.value})} options={["salary","bonus","freelance","other"]}/></div><Inp T={T} label="Gross" type="number" value={f.gross} onChange={e=>sf({...f,gross:e.target.value})} placeholder="85000"/><div style={{display:'grid',gridTemplateColumns:'1fr 1fr 1fr',gap:10}}><Inp T={T} label="PF" type="number" value={f.pf} onChange={e=>sf({...f,pf:e.target.value})}/><Inp T={T} label="Tax" type="number" value={f.tax} onChange={e=>sf({...f,tax:e.target.value})}/><Inp T={T} label="Other" type="number" value={f.ded} onChange={e=>sf({...f,ded:e.target.value})}/></div>
        <div style={{padding:14,borderRadius:14,background:hexAlpha(T.green,0.06),border:`1px solid ${hexAlpha(T.green,0.12)}`}}><p style={{fontSize:11,color:T.t3,textTransform:'uppercase'}}>Net</p><p style={{fontFamily:"'Sora',sans-serif",fontSize:22,fontWeight:700,color:T.green,marginTop:4}}>{INRF(n)}</p></div>
        <Inp T={T} label="Note" value={f.note} onChange={e=>sf({...f,note:e.target.value})} placeholder="Salary"/><PrimaryBtn T={T} full onClick={qSave}>Add Income</PrimaryBtn>
      </div>
    </Modal>;
  };

  // ═══ ROUTER ═══
  const PG={home:PgHome,income:PgIncome,expenses:PgExpenses,investments:PgInvest,flow:PgFlow,emis:PgEMIs,goals:PgGoals,bills:PgBills,analytics:PgAnalytics};
  const Cur=PG[page]||PgHome;

  // ═══ LAYOUT ═══
  const sideBtn = (t) => ({display:'flex',alignItems:'center',gap:10,padding:'9px 12px',borderRadius:12,fontSize:13,fontWeight:page===t.id?600:400,background:page===t.id?T.jadeGlow:'transparent',color:page===t.id?T.jade:T.t3,border:'none',cursor:'pointer',transition:'all .15s',width:'100%',textAlign:'left'});

  return (
    <div style={{minHeight:'100vh',background:T.bg,fontFamily:"'Plus Jakarta Sans',sans-serif",color:T.t1}}>
      <style>{GCSS}{`body{background:${T.bg};color:${T.t1};font-family:'Plus Jakarta Sans',sans-serif;-webkit-font-smoothing:antialiased;} ::-webkit-scrollbar{width:5px} ::-webkit-scrollbar-thumb{background:${T.scrollThumb};border-radius:10px} select option{background:${T.bg3};color:${T.t1}}`}</style>

      {toast&&<div className="fade-in" style={{position:'fixed',top:16,right:16,zIndex:60,padding:'10px 18px',borderRadius:14,fontSize:13,fontWeight:600,background:T.bg3,border:`1px solid ${T.border}`,boxShadow:'0 8px 32px rgba(0,0,0,.5)',color:toast.t==='err'?T.red:toast.t==='info'?T.blue:T.green}}>{toast.m}</div>}

      {/* Mobile Header */}
      <header style={{display:'none',position:'sticky',top:0,zIndex:40,padding:'12px 18px',background:dark?'rgba(9,9,11,0.88)':'rgba(248,249,250,0.88)',backdropFilter:'blur(12px)',borderBottom:`1px solid ${T.border}`}}>
        <div style={{display:'flex',alignItems:'center',justifyContent:'space-between'}}>
          <div style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:30,height:30,borderRadius:10,display:'flex',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${T.jade2},${T.jade})`}}><IndianRupee size={14} color="#000"/></div><span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,fontSize:17,color:T.t1}}>FinanceHQ</span></div>
          <div style={{display:'flex',gap:8}}><ThemeBtn/><button onClick={()=>setMenuOpen(!menuOpen)} style={{width:36,height:36,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:'none',border:'none',color:T.t2,cursor:'pointer'}}>{menuOpen?<X size={18}/>:<Menu size={18}/>}</button></div>
        </div>
      </header>
      <style>{`@media(max-width:1023px){header{display:block!important}}`}</style>

      <div style={{display:'flex'}}>
        {/* Desktop Sidebar */}
        <aside className="desk-side" style={{width:220,minHeight:'100vh',position:'sticky',top:0,height:'100vh',padding:'24px 12px',borderRight:`1px solid ${T.border}`,display:'flex',flexDirection:'column',background:T.bg}}>
          <div style={{display:'flex',alignItems:'center',gap:10,padding:'0 10px',marginBottom:36}}><div style={{width:34,height:34,borderRadius:12,display:'flex',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${T.jade2},${T.jade})`}}><IndianRupee size={16} color="#000"/></div><span style={{fontFamily:"'Sora',sans-serif",fontWeight:800,fontSize:18,letterSpacing:'-.03em',color:T.t1}}>FinanceHQ</span></div>
          <nav style={{flex:1,display:'flex',flexDirection:'column',gap:2}}>{TABS.map(t=><button key={t.id} onClick={()=>nav(t.id)} style={sideBtn(t)}><t.icon size={17}/>{t.label}</button>)}</nav>
          <div style={{borderTop:`1px solid ${T.border}`,paddingTop:14,marginTop:14,display:'flex',flexDirection:'column',gap:4}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',padding:'0 12px'}}><p style={{fontSize:11,color:T.t4,overflow:'hidden',textOverflow:'ellipsis',whiteSpace:'nowrap',maxWidth:120}}>{user?.email||""}</p><ThemeBtn/></div>
            <button onClick={()=>logoutFn()} style={{display:'flex',alignItems:'center',gap:10,padding:'9px 12px',borderRadius:12,fontSize:13,color:T.t3,background:'none',border:'none',cursor:'pointer',width:'100%'}}><LogOut size={16}/>Sign Out</button>
          </div>
        </aside>
        <style>{`@media(max-width:1023px){.desk-side{display:none!important}}`}</style>

        {/* Mobile Nav Overlay */}
        {menuOpen&&<div className="fade-in" style={{position:'fixed',inset:0,zIndex:50}}>
          <div style={{position:'absolute',inset:0,background:T.modalOverlay,backdropFilter:'blur(4px)'}} onClick={()=>setMenuOpen(false)}/>
          <aside className="slide-up" style={{position:'absolute',left:0,top:0,bottom:0,width:260,padding:16,overflowY:'auto',background:T.bg,borderRight:`1px solid ${T.border}`}}>
            <div style={{display:'flex',alignItems:'center',justifyContent:'space-between',marginBottom:24}}><div style={{display:'flex',alignItems:'center',gap:8}}><div style={{width:28,height:28,borderRadius:8,display:'flex',alignItems:'center',justifyContent:'center',background:`linear-gradient(135deg,${T.jade2},${T.jade})`}}><IndianRupee size={13} color="#000"/></div><span style={{fontFamily:"'Sora',sans-serif",fontWeight:700,color:T.t1}}>FinanceHQ</span></div><button onClick={()=>setMenuOpen(false)} style={{padding:4,background:'none',border:'none',color:T.t3,cursor:'pointer'}}><X size={16}/></button></div>
            <nav style={{display:'flex',flexDirection:'column',gap:2}}>{TABS.map(t=><button key={t.id} onClick={()=>nav(t.id)} style={sideBtn(t)}><t.icon size={17}/>{t.label}</button>)}</nav>
            <div style={{borderTop:`1px solid ${T.border}`,paddingTop:14,marginTop:14}}><button onClick={()=>logoutFn()} style={{display:'flex',alignItems:'center',gap:10,padding:'10px 12px',fontSize:13,color:T.t3,background:'none',border:'none',cursor:'pointer'}}><LogOut size={16}/>Sign Out</button></div>
          </aside>
        </div>}

        <main style={{flex:1,padding:'24px 20px 100px',minHeight:'100vh'}}><div style={{maxWidth:960,margin:'0 auto'}}><Cur/></div></main>
      </div>

      {/* Bottom Nav */}
      <nav className="mob-nav" style={{position:'fixed',bottom:0,left:0,right:0,zIndex:40,display:'none',background:dark?'rgba(9,9,11,0.92)':'rgba(248,249,250,0.92)',backdropFilter:'blur(12px)',borderTop:`1px solid ${T.border}`}}>
        <div style={{display:'flex',justifyContent:'space-around',padding:'6px 0'}}>{BTABS.map(t=>(
          <button key={t.id} onClick={()=>nav(t.id)} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:2,padding:'6px 12px',background:'none',border:'none',cursor:'pointer',color:page===t.id?T.jade:T.t3,transition:'color .15s'}}><t.icon size={18}/><span style={{fontSize:10,fontWeight:500}}>{t.label}</span></button>
        ))}<button onClick={()=>setMenuOpen(true)} style={{display:'flex',flexDirection:'column',alignItems:'center',gap:2,padding:'6px 12px',background:'none',border:'none',cursor:'pointer',color:T.t3}}><Menu size={18}/><span style={{fontSize:10,fontWeight:500}}>More</span></button></div>
      </nav>
      <style>{`@media(max-width:1023px){.mob-nav{display:block!important}}`}</style>

      <QExp/><QInc/>
    </div>
  );
}
