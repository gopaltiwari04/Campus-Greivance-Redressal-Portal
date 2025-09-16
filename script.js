/* script.js — student dashboard with seeded example grievances when none exist */

/* small DOM helpers */
const $ = sel => document.querySelector(sel);
const $$ = sel => Array.from(document.querySelectorAll(sel));

/* Login screen elements */
const loginScreen = $('#login-screen');
const loginBtn = $('#login-btn');
const loginEmail = $('#login-email');
const loginPass = $('#login-pass');

/* Dashboard elements */
const dashboard = $('#dashboard');
const dashUser = $('#dash-user');
const logoutBtn = $('#logout-btn');
const newBtn = $('#new-grievance-btn');
const newPanel = $('#new-panel');
const cancelGrievance = $('#cancel-grievance');
const submitGrievance = $('#submit-grievance');
const listEl = $('#grievance-list');
const listEmpty = $('#list-empty');
const detailPanel = $('#detail-panel');
const detailEmpty = $('#detail-empty');
const detailContent = $('#detail-content');

/* new form fields */
const gCategory = $('#g-category');
const gSubject = $('#g-subject');
const gIssue = $('#g-issue');
const submitMsg = $('#submit-msg');

/* detail fields */
const dId = $('#d-id');
const dCategory = $('#d-category');
const dStatus = $('#d-status');
const dIssue = $('#d-issue');
const dAdmin = $('#d-admin');
const dDate = $('#d-date');

/* toast */
const toastContainer = $('#toast-container');
function toast(msg, t = 2500){
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(()=> el.remove(), t);
}

/* localStorage helpers */
const STORAGE_KEY = 'grievances_v1';
function loadGrievances(){
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
  catch(e){ return []; }
}
function saveGrievances(arr){
  localStorage.setItem(STORAGE_KEY, JSON.stringify(arr));
}

/* id generator */
function genId(){
  const n = new Date();
  const p = x => String(x).padStart(2,'0');
  return `G-${n.getFullYear()}${p(n.getMonth()+1)}${p(n.getDate())}-${p(n.getHours())}${p(n.getMinutes())}${p(n.getSeconds())}-${Math.floor(1000+Math.random()*9000)}`;
}

/* current user in session (simple) */
function signIn(id, role){
  const user = { id, role };
  sessionStorage.setItem('gp_user', JSON.stringify(user));
  return user;
}
function currentUser(){
  try { return JSON.parse(sessionStorage.getItem('gp_user')); } catch(e){ return null; }
}
function signOut(){
  sessionStorage.removeItem('gp_user');
}

/* show dashboard for student */
function showDashboardFor(user){
  loginScreen.style.display = 'none';
  dashboard.classList.remove('hidden');
  dashboard.removeAttribute('aria-hidden');
  dashUser.textContent = user.id;
  ensureSeedForUser(user.id); // ensure sample grievances if needed
  renderList();
  detailEmpty.style.display = 'block';
  detailContent.style.display = 'none';
  newPanel.classList.add('hidden');
  submitMsg.textContent = '';
}

/* If a student has no grievances, seed two demo entries for that student */
function ensureSeedForUser(ownerId){
  const all = loadGrievances();
  const mine = all.filter(g => g.owner === ownerId);
  if (mine.length > 0) return; // already has some — don't seed

  // create timestamps: wifi was 2 days ago, cafeteria 5 days ago
  const now = new Date();
  const wifiDate = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);
  const cafeDate = new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000);

  const wifi = {
    id: genId(),
    owner: ownerId,
    category: 'Infrastructure',
    subject: 'WiFi connectivity intermittent in library',
    issue: 'Library WiFi disconnects every 10-15 minutes; many devices unable to stay connected during lectures and study sessions.',
    status: 'reviewing', // shown as "In Progress"
    adminComment: 'We are investigating with IT. Restart scheduled for router on 2025-09-18.',
    createdAt: wifiDate.toISOString()
  };

  const cafe = {
    id: genId(),
    owner: ownerId,
    category: 'Cafeteria',
    subject: 'Cafeteria service — long queues and missing items',
    issue: 'Long queues at lunch; several menu items frequently unavailable. Food quality improved but service needs better staffing.',
    status: 'resolved',
    adminComment: 'Cafeteria manager assigned additional staff and updated menu supply; issue resolved as of 2025-09-10.',
    createdAt: cafeDate.toISOString()
  };

  all.push(wifi, cafe);
  saveGrievances(all);
}

/* render student's grievances */
function renderList(){
  const user = currentUser();
  if (!user) return;
  const all = loadGrievances();
  const mine = all.filter(g => g.owner === user.id).sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
  listEl.innerHTML = '';
  if (mine.length === 0){
    listEmpty.style.display = 'block';
    return;
  }
  listEmpty.style.display = 'none';
  mine.forEach(g => {
    const li = document.createElement('li');
    li.className = 'item';
    const left = document.createElement('div'); left.className = 'left';
    left.innerHTML = `<div class="title">${escapeHtml(g.subject || '(no subject)')}</div><div class="meta">${escapeHtml(g.category)} · ${new Date(g.createdAt).toLocaleString()}</div>`;
    const right = document.createElement('div');
    const statusSpan = document.createElement('span');
    statusSpan.className = 'status-pill ' + (g.status === 'received' ? 's-received' : g.status === 'reviewing' ? 's-reviewing' : 's-resolved');
    // friendly label: if status is 'reviewing' show 'In Progress'
    statusSpan.textContent = (g.status === 'reviewing' ? 'IN PROGRESS' : g.status === 'resolved' ? 'RESOLVED' : g.status.toUpperCase());
    right.appendChild(statusSpan);
    li.appendChild(left);
    li.appendChild(right);
    li.addEventListener('click', ()=> showDetails(g.id));
    listEl.appendChild(li);
  });
}

/* show details for a grievance id */
function showDetails(id){
  const all = loadGrievances();
  const g = all.find(x => x.id === id);
  if (!g) return;
  detailEmpty.style.display = 'none';
  detailContent.style.display = 'block';
  dId.textContent = g.id;
  dCategory.textContent = g.category || '(none)';
  // map internal status to user-facing
  const statusLabel = (g.status === 'reviewing' ? 'In Progress' : g.status === 'resolved' ? 'Resolved' : g.status);
  dStatus.innerHTML = `<span class="status-pill ${g.status === 'received' ? 's-received' : g.status === 'reviewing' ? 's-reviewing' : 's-resolved'}">${escapeHtml(statusLabel.toUpperCase())}</span>`;
  dIssue.textContent = g.issue;
  dAdmin.textContent = g.adminComment || '(none)';
  dDate.textContent = new Date(g.createdAt).toLocaleString();
}

/* escape html */
function escapeHtml(s=''){ return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* Event bindings */
/* Login: only student flow implemented to show dashboard */
loginBtn.addEventListener('click', ()=>{
  const role = (Array.from(document.getElementsByName('role')).find(r=>r.checked)||{}).value || 'student';
  const id = loginEmail.value.trim();
  const pass = loginPass.value;
  if (!id){ alert('Enter your ID'); loginEmail.focus(); return; }
  if (!pass){ alert('Enter your password'); loginPass.focus(); return; }

  const user = signIn(id, role);
  if (role === 'student'){
    showDashboardFor(user);
    toast('Logged in as student (demo)');
  } else {
    alert('Admin login selected. Redirecting to admin interface.');
  }
});

/* Logout */
logoutBtn.addEventListener('click', ()=>{
  signOut();
  dashboard.classList.add('hidden');
  loginScreen.style.display = 'flex';
  location.reload();
});

/* New grievance button shows inline panel */
newBtn.addEventListener('click', ()=>{
  newPanel.classList.remove('hidden');
  newPanel.removeAttribute('aria-hidden');
  submitMsg.textContent = '';
  gCategory.focus();
});

/* cancel */
cancelGrievance.addEventListener('click', ()=>{
  newPanel.classList.add('hidden');
  newPanel.setAttribute('aria-hidden','true');
});

/* submit grievance */
submitGrievance.addEventListener('click', ()=>{
  const category = gCategory.value;
  const subject = gSubject.value.trim();
  const issue = gIssue.value.trim();
  if (!category){ submitMsg.textContent = 'Please choose a category.'; return; }
  if (!subject){ submitMsg.textContent = 'Please enter a short subject.'; return; }
  if (!issue){ submitMsg.textContent = 'Please describe the issue.'; return; }

  const user = currentUser();
  if (!user){ alert('Session lost. Please login again.'); return; }

  const id = genId();
  const grievance = {
    id,
    owner: user.id,
    category,
    subject,
    issue,
    status: 'received',
    adminComment: '',
    createdAt: new Date().toISOString()
  };

  const arr = loadGrievances();
  arr.push(grievance);
  saveGrievances(arr);

  // update UI
  renderList();
  newPanel.classList.add('hidden');
  submitMsg.textContent = '';
  gCategory.value = '';
  gSubject.value = '';
  gIssue.value = '';
  toast('Grievance submitted — ID: ' + id, 3000);
  showDetails(id);
});

/* init: if user already in session and is student, show dashboard */
(function init(){
  const user = currentUser();
  if (user && user.role === 'student'){
    ensureSeedForUser(user.id);
    showDashboardFor(user);
  } else {
    // show login
    loginScreen.style.display = 'flex';
  }
})();
/* handle file input on new grievance */
const gFile = $('#g-file');
const fileInfo = $('#file-info');

gFile.addEventListener('change', ()=>{
  if (gFile.files.length > 0){
    fileInfo.textContent = "Selected: " + gFile.files[0].name;
  } else {
    fileInfo.textContent = "";
  }
});

/* when submitting grievance, include attachment name */
submitGrievance.addEventListener('click', ()=>{
  const category = gCategory.value;
  const subject = gSubject.value.trim();
  const issue = gIssue.value.trim();
  const attachment = gFile.files.length > 0 ? gFile.files[0].name : "";

  if (!category){ submitMsg.textContent = 'Please choose a category.'; return; }
  if (!subject){ submitMsg.textContent = 'Please enter a short subject.'; return; }
  if (!issue){ submitMsg.textContent = 'Please describe the issue.'; return; }

  const user = currentUser();
  const id = genId();
  const grievance = {
    id,
    owner: user.id,
    category,
    subject,
    issue,
    attachment,
    status: 'received',
    adminComment: '',
    createdAt: new Date().toISOString()
  };

  const arr = loadGrievances();
  arr.push(grievance);
  saveGrievances(arr);

  renderList();
  newPanel.classList.add('hidden');
  gCategory.value = '';
  gSubject.value = '';
  gIssue.value = '';
  gFile.value = '';
  fileInfo.textContent = '';
  toast('Grievance submitted — ID: ' + id, 3000);
  showDetails(id);
});

/* ================== ADMIN ================== */
const adminDashboard = $('#admin-dashboard');
const adminList = $('#admin-grievance-list');
const adminDetailEmpty = $('#admin-detail-empty');
const adminDetailContent = $('#admin-detail-content');
const adId = $('#ad-id');
const adOwner = $('#ad-owner');
const adCategory = $('#ad-category');
const adIssue = $('#ad-issue');
const adAttach = $('#ad-attach');
const adStatus = $('#ad-status');
const adComment = $('#ad-comment');
let selectedAdminId = null;

function showAdminDashboard(user){
  loginScreen.style.display = 'none';
  dashboard.classList.add('hidden');
  adminDashboard.classList.remove('hidden');
  renderAdminList();
}

function renderAdminList(){
  const all = loadGrievances().sort((a,b)=> new Date(b.createdAt)-new Date(a.createdAt));
  adminList.innerHTML = '';
  all.forEach(g=>{
    const li = document.createElement('li');
    li.className = 'item';
    li.innerHTML = `<div class="left"><div class="title">${escapeHtml(g.subject)}</div>
                    <div class="meta">${g.owner} · ${new Date(g.createdAt).toLocaleString()}</div></div>
                    <div><span class="status-pill ${g.status==='reviewing'?'s-reviewing':g.status==='resolved'?'s-resolved':'s-received'}">${g.status==='reviewing'?'IN PROGRESS':g.status.toUpperCase()}</span></div>`;
    li.addEventListener('click', ()=>showAdminDetails(g.id));
    adminList.appendChild(li);
  });
}

function showAdminDetails(id){
  const g = loadGrievances().find(x=>x.id===id);
  if (!g) return;
  selectedAdminId = g.id;
  adminDetailEmpty.style.display = 'none';
  adminDetailContent.style.display = 'block';
  adId.textContent = g.id;
  adOwner.textContent = g.owner;
  adCategory.textContent = g.category;
  adIssue.textContent = g.issue;
  adAttach.textContent = g.attachment ? g.attachment : '(none)';
  adStatus.value = g.status;
  adComment.value = g.adminComment || '';
}

$('#save-admin').addEventListener('click', ()=>{
  if (!selectedAdminId) return;
  const all = loadGrievances();
  const idx = all.findIndex(x=>x.id===selectedAdminId);
  if (idx >= 0){
    all[idx].status = adStatus.value;
    all[idx].adminComment = adComment.value.trim();
    saveGrievances(all);
    toast('Grievance updated');
    renderAdminList();
  }
});

/* Admin login */
loginBtn.addEventListener('click', ()=>{
  const role = (Array.from(document.getElementsByName('role')).find(r=>r.checked)||{}).value;
  const id = loginEmail.value.trim();
  const pass = loginPass.value;
  if (!id || !pass){ alert('Enter ID & password'); return; }
  const user = signIn(id, role);
  if (role === 'student'){
    showDashboardFor(user);
  } else {
    showAdminDashboard(user);
  }
});

/* Admin logout */
$('#admin-logout-btn').addEventListener('click', ()=>{
  signOut();
  adminDashboard.classList.add('hidden');
  loginScreen.style.display = 'flex';
});
