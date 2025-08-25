/* ===== Utilities ===== */
const $ = (s,sc=document)=>sc.querySelector(s);
const $$ = (s,sc=document)=>[...sc.querySelectorAll(s)];
const openDlg = d => { if(!d.open) d.showModal(); };
const closeDlg = d => { if(d.open) d.close(); };

/* ===== Elements ===== */
const trailerModal = $("#trailerModal");
const trailerFrame = $("#trailerFrame");
const adminLogin = $("#adminLogin");
const adminDash  = $("#adminDash");
const openAdminBtn = $("#openAdmin");
const loginForm = $("#loginForm");
const loginError = $("#loginError");
const authNotice = $("#authNotice");

/* ===== UI handlers ===== */
document.addEventListener("click",(e)=>{
  const t = e.target;

  if (t.matches("[data-action='playTrailer']")) {
    const url = t.getAttribute("data-trailer");
    trailerFrame.src = url;
    openDlg(trailerModal);
  }
  if (t.hasAttribute("data-close")) {
    const dlg = t.closest("dialog");
    if (dlg === trailerModal) trailerFrame.src = "";
    closeDlg(dlg);
  }
});

openAdminBtn?.addEventListener("click", async ()=>{
  if (await Auth.isLoggedIn()) openDlg(adminDash);
  else openDlg(adminLogin);
});

adminDash.addEventListener("click",(e)=>{
  const t = e.target;
  if (t.matches("[data-action='logout']")) { Auth.signOut(); closeDlg(adminDash); openDlg(adminLogin); }
  if (t.classList.contains("dash-tab")) {
    $$(".dash-tab", adminDash).forEach(b=>b.classList.remove("active"));
    t.classList.add("active");
    const tab = t.getAttribute("data-tab");
    $$(".panel", adminDash).forEach(p=>p.classList.remove("active"));
    $("#tab-"+tab, adminDash).classList.add("active");
  }
});
adminDash.addEventListener("click",(e)=>{
  if (e.target.matches("[data-action='saveContent']")) {
    const text = $("#homeIntro").value;
    localStorage.setItem("btlc_homeIntro", text);
    const el = $("#contentSaved");
    el.textContent = "Saved ✔️";
    setTimeout(()=>el.textContent="", 1500);
  }
});

/* Apply saved public content on load */
(function hydrate(){
  const intro = localStorage.getItem("btlc_homeIntro");
  if (intro) document.querySelector(".lead").textContent = intro;
})();

/* ===== Firebase Auth (real login) =====
 * 1) Create project at https://console.firebase.google.com
 * 2) Add Web App → copy config below.
 * 3) In Authentication → Sign-in method → enable Email/Password.
 * 4) In Users → add your admin email/password.
 */
const firebaseConfig = {
  // TODO: paste your real keys from Firebase Console:
  // apiKey: "YOUR_API_KEY",
  // authDomain: "YOUR_PROJECT.firebaseapp.com",
  // projectId: "YOUR_PROJECT_ID",
  // appId: "YOUR_APP_ID"
};

function hasFirebaseConfig(cfg){
  return !!(cfg && cfg.apiKey && cfg.authDomain && cfg.appId);
}

const Auth = (() => {
  let fb = null;      // { auth, getAuth, signInWithEmailAndPassword, signOut, onAuthStateChanged }
  let state = { user:null };

  async function loadFirebase(){
    if (!hasFirebaseConfig(firebaseConfig)) return null;
    const [{ initializeApp }, { getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut }] =
      await Promise.all([
        import("https://www.gstatic.com/firebasejs/10.13.1/firebase-app.js"),
        import("https://www.gstatic.com/firebasejs/10.13.1/firebase-auth.js"),
      ]);
    const app = initializeApp(firebaseConfig);
    const auth = getAuth(app);
    return { auth, getAuth, signInWithEmailAndPassword, onAuthStateChanged, signOut };
  }

  async function ensure(){
    if (fb === null) {
      fb = await loadFirebase();
      if (fb && fb.onAuthStateChanged) {
        fb.onAuthStateChanged(fb.auth, (user)=>{
          state.user = user || null;
        });
      }
    }
    return fb;
  }

  async function signIn(email,password){
    const f = await ensure();
    if (!f){
      throw new Error("Firebase not configured. Open app.js and paste your firebaseConfig.");
    }
    await f.signInWithEmailAndPassword(f.auth, email, password);
    state.user = f.auth.currentUser;
    return state.user;
  }

  async function signOut(){
    const f = await ensure();
    if (!f) return;
    await f.signOut(f.auth);
    state.user = null;
  }

  async function isLoggedIn(){
    const f = await ensure();
    if (!f) return false;
    return !!(f.auth.currentUser || state.user);
  }

  return { signIn, signOut, isLoggedIn };
})();

/* ===== Login Form ===== */
loginForm?.addEventListener("submit", async (e)=>{
  e.preventDefault();
  loginError.classList.add("hidden");
  loginError.textContent = "";
  try{
    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    await Auth.signIn(email,password);
    closeDlg(adminLogin);
    openDlg(adminDash);
  }catch(err){
    loginError.textContent = (err && err.message) ? err.message : "Login failed";
    loginError.classList.remove("hidden");
    if (!hasFirebaseConfig(firebaseConfig)) {
      authNotice.innerHTML = "⚠️ <b>Firebase not configured.</b> Open <code>app.js</code> and paste your config in <code>firebaseConfig</code>.";
    }
  }
});

/* ===== Trailer modal ESC close ===== */
document.addEventListener("keydown", (e)=>{
  if (e.key === "Escape" && trailerModal.open) {
    trailerFrame.src = "";
    trailerModal.close();
  }
});
