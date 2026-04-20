// ============================================================
//  ElderlyConnect — Local Storage Database (No Backend Needed)
//  All data is stored in localStorage. Works 100% offline.
// ============================================================

const DB = {
  // ── Keys ──────────────────────────────────────────────────
  USERS_KEY:   'ec_users',
  TASKS_KEY:   'ec_tasks',
  APPS_KEY:    'ec_applications',
  SESSION_KEY: 'ec_session',

  // ── Helpers ───────────────────────────────────────────────
  _get(key) { try { return JSON.parse(localStorage.getItem(key)) || []; } catch { return []; } },
  _set(key, val) { localStorage.setItem(key, JSON.stringify(val)); },
  _obj(key) { try { return JSON.parse(localStorage.getItem(key)) || null; } catch { return null; } },

  // ── Seed demo data on first run ───────────────────────────
  seed() {
    if (localStorage.getItem('ec_seeded')) return;
    const users = [
      { id: 'admin-1', full_name: 'Admin User', email: 'admin@ec.com', password: 'admin123', phone: '9999999999', city: 'Mumbai', role: 'admin', is_verified: true, rating: 0, tasks_completed: 0, created_at: new Date().toISOString() },
      { id: 'elder-1', full_name: 'Ramesh Kumar', email: 'elder@ec.com', password: 'elder123', phone: '9876543210', city: 'Pune', role: 'elder', is_verified: true, rating: 4.8, tasks_completed: 0, created_at: new Date().toISOString() },
      { id: 'helper-1', full_name: 'Priya Sharma', email: 'helper@ec.com', password: 'helper123', phone: '9123456789', city: 'Mumbai', college: 'Mumbai University', role: 'helper', is_verified: true, rating: 4.9, tasks_completed: 12, bio: 'Enthusiastic student, happy to help!', created_at: new Date().toISOString() },
    ];
    const tasks = [
      { id: 'task-1', elder_id: 'elder-1', elder_name: 'Ramesh Kumar', category: 'Medicine', title: 'Pick up medicines from Apollo Pharmacy', description: 'Need someone to collect 3 prescription medicines. Pharmacy is 2km away.', budget: 150, urgency: 'today', location: 'Koregaon Park, Pune', status: 'open', created_at: new Date(Date.now()-86400000).toISOString() },
      { id: 'task-2', elder_id: 'elder-1', elder_name: 'Ramesh Kumar', category: 'Grocery', title: 'Weekly grocery shopping', description: 'Need groceries from D-Mart. List will be provided. About 15-20 items.', budget: 200, urgency: 'flexible', location: 'Baner, Pune', status: 'open', created_at: new Date(Date.now()-3600000).toISOString() },
    ];
    this._set(this.USERS_KEY, users);
    this._set(this.TASKS_KEY, tasks);
    this._set(this.APPS_KEY, []);
    localStorage.setItem('ec_seeded', '1');
  },

  // ── Auth ──────────────────────────────────────────────────
  signIn(email, password) {
    // Hardcoded personal admin — works regardless of localStorage state
    if (email.toLowerCase() === 'sahilambre191@gmail.com' && password === 'Sahil@191') {
      const adminUser = { id: 'admin-owner', full_name: 'Sahil Ambre', email: 'sahilambre191@gmail.com', phone: '9999999998', city: 'Mumbai', role: 'admin', is_verified: true, rating: 0, tasks_completed: 0 };
      const session = { userId: 'admin-owner', role: 'admin', expires: Date.now() + 86400000 * 7 };
      this._set(this.SESSION_KEY, session);
      // Make sure this user exists in local users list for admin panel lookups
      const users = this._get(this.USERS_KEY);
      if (!users.find(u => u.id === 'admin-owner')) {
        users.push({ ...adminUser, password: 'Sahil@191' });
        this._set(this.USERS_KEY, users);
      }
      return { user: adminUser };
    }

    const users = this._get(this.USERS_KEY);
    const user  = users.find(u => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
    if (!user) return { error: 'Invalid email or password' };
    const session = { userId: user.id, role: user.role, expires: Date.now() + 86400000 * 7 };
    this._set(this.SESSION_KEY, session);
    return { user: { ...user, password: undefined } };
  },

  signUp(data) {
    const users = this._get(this.USERS_KEY);
    if (users.find(u => u.email.toLowerCase() === data.email.toLowerCase()))
      return { error: 'Email already registered' };
    const user = {
      id: 'user-' + Date.now(),
      full_name: data.full_name,
      email: data.email,
      password: data.password,
      phone: data.phone,
      city: data.city,
      college: data.college || null,
      bio: '',
      role: data.role,
      is_verified: false,
      rating: 0,
      tasks_completed: 0,
      created_at: new Date().toISOString()
    };
    users.push(user);
    this._set(this.USERS_KEY, users);
    const session = { userId: user.id, role: user.role, expires: Date.now() + 86400000 * 7 };
    this._set(this.SESSION_KEY, session);
    return { user: { ...user, password: undefined } };
  },

  signOut() { localStorage.removeItem(this.SESSION_KEY); window.location.href = 'index.html'; },

  getSession() {
    const s = this._obj(this.SESSION_KEY);
    if (!s || s.expires < Date.now()) { localStorage.removeItem(this.SESSION_KEY); return null; }
    return s;
  },

  getCurrentUser() {
    const s = this.getSession();
    if (!s) return null;
    // Hardcoded personal admin
    if (s.userId === 'admin-owner') {
      return { id: 'admin-owner', full_name: 'Sahil Ambre', email: 'sahilambre191@gmail.com', role: 'admin', is_verified: true, rating: 0, tasks_completed: 0 };
    }
    const users = this._get(this.USERS_KEY);
    const u = users.find(u => u.id === s.userId);
    return u ? { ...u, password: undefined } : null;
  },

  requireAuth(allowedRole) {
    const user = this.getCurrentUser();
    if (!user) { window.location.href = 'auth.html'; return null; }
    if (allowedRole && user.role !== allowedRole && user.role !== 'admin') {
      if (user.role === 'helper') window.location.href = 'helper.html';
      else if (user.role === 'elder') window.location.href = 'elder.html';
      else if (user.role === 'admin') window.location.href = 'admin.html';
      return null;
    }
    return user;
  },

  // ── Users ─────────────────────────────────────────────────
  getUser(id) {
    const u = this._get(this.USERS_KEY).find(u => u.id === id);
    return u ? { ...u, password: undefined } : null;
  },
  getAllUsers() { return this._get(this.USERS_KEY).map(u => ({ ...u, password: undefined })); },
  updateUser(id, data) {
    const users = this._get(this.USERS_KEY);
    const idx   = users.findIndex(u => u.id === id);
    if (idx === -1) return false;
    users[idx] = { ...users[idx], ...data };
    this._set(this.USERS_KEY, users);
    return true;
  },
  deleteUser(id) {
    this._set(this.USERS_KEY, this._get(this.USERS_KEY).filter(u => u.id !== id));
  },

  // ── Tasks ─────────────────────────────────────────────────
  getAllTasks()       { return this._get(this.TASKS_KEY).sort((a,b) => new Date(b.created_at) - new Date(a.created_at)); },
  getTasksByElder(id){ return this.getAllTasks().filter(t => t.elder_id === id); },
  getOpenTasks()     { return this.getAllTasks().filter(t => t.status === 'open'); },
  getTask(id)        { return this._get(this.TASKS_KEY).find(t => t.id === id) || null; },

  createTask(data) {
    const tasks = this._get(this.TASKS_KEY);
    const task  = { id: 'task-' + Date.now(), ...data, created_at: new Date().toISOString() };
    tasks.push(task);
    this._set(this.TASKS_KEY, tasks);
    return task;
  },
  updateTask(id, data) {
    const tasks = this._get(this.TASKS_KEY);
    const idx   = tasks.findIndex(t => t.id === id);
    if (idx === -1) return false;
    tasks[idx] = { ...tasks[idx], ...data };
    this._set(this.TASKS_KEY, tasks);
    return true;
  },
  deleteTask(id) {
    this._set(this.TASKS_KEY, this._get(this.TASKS_KEY).filter(t => t.id !== id));
    this._set(this.APPS_KEY,  this._get(this.APPS_KEY).filter(a => a.task_id !== id));
  },

  // ── Applications ──────────────────────────────────────────
  getAllApplications() { return this._get(this.APPS_KEY).sort((a,b) => new Date(b.applied_at) - new Date(a.applied_at)); },

  getApplicationsByHelper(helperId) {
    const apps  = this.getAllApplications().filter(a => a.helper_id === helperId);
    const tasks = this._get(this.TASKS_KEY);
    return apps.map(a => ({ ...a, task: tasks.find(t => t.id === a.task_id) || null }));
  },

  getApplicationsForElderTasks(elderId) {
    const myTaskIds = this.getTasksByElder(elderId).map(t => t.id);
    const apps  = this.getAllApplications().filter(a => myTaskIds.includes(a.task_id));
    const tasks = this._get(this.TASKS_KEY);
    const users = this._get(this.USERS_KEY);
    return apps.map(a => ({
      ...a,
      task:   tasks.find(t => t.id === a.task_id) || null,
      helper: users.find(u => u.id === a.helper_id) || null
    }));
  },

  getCompletedApplications() {
    const apps  = this.getAllApplications().filter(a => a.status === 'completed');
    const tasks = this._get(this.TASKS_KEY);
    const users = this._get(this.USERS_KEY);
    return apps.map(a => ({
      ...a,
      task:   tasks.find(t => t.id === a.task_id) || null,
      helper: users.find(u => u.id === a.helper_id) || null
    }));
  },

  applyForTask(taskId, helperId, helperName) {
    const apps = this._get(this.APPS_KEY);
    if (apps.find(a => a.task_id === taskId && a.helper_id === helperId))
      return { error: 'Already applied' };
    const app = { id: 'app-' + Date.now(), task_id: taskId, helper_id: helperId, helper_name: helperName, status: 'pending', applied_at: new Date().toISOString() };
    apps.push(app);
    this._set(this.APPS_KEY, apps);
    return { app };
  },

  acceptApplication(appId, taskId, helperId) {
    const apps = this._get(this.APPS_KEY);
    // accept this one
    const idx = apps.findIndex(a => a.id === appId);
    if (idx !== -1) apps[idx].status = 'accepted';
    // reject all others for this task
    apps.forEach((a, i) => { if (a.task_id === taskId && a.id !== appId && a.status === 'pending') apps[i].status = 'rejected'; });
    this._set(this.APPS_KEY, apps);
    this.updateTask(taskId, { status: 'in_progress', assigned_helper: helperId });
  },

  rejectApplication(appId) {
    const apps = this._get(this.APPS_KEY);
    const idx  = apps.findIndex(a => a.id === appId);
    if (idx !== -1) { apps[idx].status = 'rejected'; this._set(this.APPS_KEY, apps); }
  },

  markTaskDone(appId, taskId, helperId) {
    const now = new Date().toISOString();
    const apps = this._get(this.APPS_KEY);
    const idx  = apps.findIndex(a => a.id === appId);
    if (idx !== -1) { apps[idx].status = 'completed'; apps[idx].completed_at = now; this._set(this.APPS_KEY, apps); }
    this.updateTask(taskId, { status: 'completed', completed_at: now, completed_by: helperId });
    const user = this._get(this.USERS_KEY).find(u => u.id === helperId);
    if (user) this.updateUser(helperId, { tasks_completed: (user.tasks_completed || 0) + 1 });
  }
};

// ── Toast helper ─────────────────────────────────────────────
function showToast(msg, type = 'info') {
  const container = document.getElementById('toast-container');
  if (!container) return;
  const icon = type === 'success' ? '✅' : type === 'error' ? '❌' : 'ℹ️';
  const t = document.createElement('div');
  t.className = `toast ${type}`;
  t.innerHTML = `<span>${icon}</span> ${msg}`;
  container.appendChild(t);
  setTimeout(() => { t.style.opacity = '0'; t.style.transform = 'translateX(40px)'; setTimeout(() => t.remove(), 400); }, 3600);
}

function showLoader(v) {
  const el = document.getElementById('loader');
  if (el) el.style.display = v ? 'flex' : 'none';
}

// Seed on load
DB.seed();
