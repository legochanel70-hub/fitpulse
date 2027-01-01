const toast = document.getElementById("toast");
const dialog = document.getElementById("appDialog");
const dialogContent = document.getElementById("dialogContent");
const pageTitle = document.getElementById("pageTitle");
const pages = document.querySelectorAll(".page-view");
const navItems = document.querySelectorAll("[data-view]");
const demoAccountsKey = "fitpulse-demo-accounts";
const demoSessionKey = "fitpulse-demo-session";
let activeUser = JSON.parse(localStorage.getItem(demoSessionKey) || "null");

function appStorageKey(key) {
  const email = activeUser && activeUser.email ? activeUser.email.toLowerCase() : "guest";
  return `fitpulse:${encodeURIComponent(email)}:${key}`;
}

const workouts = [
  { name: "Full Body Strength", category: "Strength", duration: 45, level: "Intermediate", detail: "Build strength from head to toe", color: "sage", met: 5, videoId: "VPC6U9CjKMU", videoTitle: "20 Min Full Body Dumbbell Workout for Beginners", videoSource: "HASfit", moves: ["Goblet squats", "Dumbbell rows", "Reverse lunges", "Floor press", "Dead bugs"] },
  { name: "Easy Morning Run", category: "Cardio", duration: 30, level: "All levels", detail: "An easy pace to get your heart moving", color: "peach", met: 7, videoId: "YQY863IxBac", videoTitle: "Running Form Tutorial and Tips", videoSource: "Runna", moves: ["Warm-up walk", "Easy jog", "Steady run", "Cool-down walk"] },
  { name: "Mobility Reset", category: "Recovery", duration: 20, level: "All levels", detail: "Loosen up and make room to recover", color: "lavender", met: 2.5, videoId: "pBrXu-emexI", videoTitle: "Daily Mobility Training Workout", videoSource: "ACEfitness", moves: ["Cat-cow", "World's greatest stretch", "Hip openers", "Child's pose"] },
  { name: "Upper Body Builder", category: "Strength", duration: 35, level: "Intermediate", detail: "A focused push and pull session", color: "sage", met: 5, videoId: "VPC6U9CjKMU", videoTitle: "20 Min Full Body Dumbbell Workout for Beginners", videoSource: "HASfit", moves: ["Incline push-ups", "Shoulder press", "Bent-over rows", "Tricep extensions"] },
  { name: "Low-impact Intervals", category: "Cardio", duration: 25, level: "Beginner", detail: "Get moving with joint-friendly intervals", color: "peach", met: 4.5, videoId: "7jvI-j86KD0", videoTitle: "20-Minute Cardio Follow-Along Workout", videoSource: "SilverSneakers", moves: ["March in place", "Side steps", "Step-back taps", "Easy recovery"] },
  { name: "Evening Stretch", category: "Recovery", duration: 15, level: "All levels", detail: "A calming stretch to wind down", color: "lavender", met: 2, videoId: "pBrXu-emexI", videoTitle: "Daily Mobility Training Workout", videoSource: "ACEfitness", moves: ["Neck release", "Hamstring stretch", "Figure-four stretch", "Breathing"] }
];

const titles = {
  dashboard: "Good morning, Jordan",
  workouts: "Workout library",
  progress: "Your progress",
  medals: "Your medals",
  profile: "Your profile",
  settings: "Settings"
};
let currentView = "dashboard";
let workoutTimer = null;
let workoutSeconds = 0;
let workoutPaused = false;
let currentWorkout = workouts[0];
let waterGlasses = Number(localStorage.getItem(appStorageKey("water")) || 6);
const calorieDate = new Date();
const calorieDateKey = `${calorieDate.getFullYear()}-${String(calorieDate.getMonth() + 1).padStart(2, "0")}-${String(calorieDate.getDate()).padStart(2, "0")}`;
const calorieStorageKey = appStorageKey(`calories-${calorieDateKey}`);
let dailyCalories = Number(localStorage.getItem(calorieStorageKey) || 0);
const medals = [
  { id: "first-session", name: "First Steps", description: "Complete your first FitPulse workout.", icon: "🌱", target: 1, progress: (history) => history.length },
  { id: "five-sessions", name: "Finding a Rhythm", description: "Complete 5 workouts and build a routine.", icon: "🔥", target: 5, progress: (history) => history.length },
  { id: "ten-sessions", name: "Tenacious", description: "Complete 10 workouts. That is real consistency.", icon: "🏅", target: 10, progress: (history) => history.length },
  { id: "one-hour", name: "Hour of Power", description: "Log 60 active workout minutes.", icon: "⏱️", target: 60, progress: (history) => Math.floor(history.reduce((sum, workout) => sum + workout.seconds, 0) / 60) },
  { id: "all-rounder", name: "Well Rounded", description: "Complete a workout in all 3 training categories.", icon: "🌈", target: 3, progress: (history) => new Set(history.map((workout) => workout.category)).size }
];

function readWorkoutHistory() {
  return JSON.parse(localStorage.getItem(appStorageKey("workout-history")) || "[]");
}

function getEarnedMedals(history) {
  return medals.filter((medal) => medal.progress(history) >= medal.target);
}

function renderMedals() {
  const history = readWorkoutHistory();
  const earned = getEarnedMedals(history);
  document.getElementById("medalCount").textContent = String(earned.length);
  document.getElementById("medalGrid").innerHTML = medals.map((medal) => {
    const progress = Math.min(medal.target, medal.progress(history));
    const unlocked = progress >= medal.target;
    return `<article class="medal-card${unlocked ? " earned" : ""}"><div class="medal-icon" aria-hidden="true">${medal.icon}</div><div class="medal-copy"><h3>${medal.name}</h3><p>${medal.description}</p><div class="medal-progress"><span style="width:${Math.round(progress / medal.target * 100)}%"></span></div><div class="medal-foot"><span>${unlocked ? "Unlocked" : `${progress} / ${medal.target}`}</span><span class="medal-status">${unlocked ? "Earned" : "In progress"}</span></div></div></article>`;
  }).join("");
}

function refreshCalorieSummary() {
  const goals = JSON.parse(localStorage.getItem(appStorageKey("goals")) || '{"calories":900,"steps":10000,"sets":25}');
  const percentage = Math.min(100, (dailyCalories / goals.calories) * 100);
  const percentLabel = percentage === 0 ? "0" : percentage >= 10 ? String(Math.round(percentage)) : percentage.toFixed(1);
  document.getElementById("dailyCalories").textContent = String(dailyCalories);
  document.getElementById("goalCaloriesDone").textContent = String(dailyCalories);
  document.getElementById("goalPercent").textContent = `${percentLabel}%`;
  document.querySelector(".goal-ring svg").setAttribute("aria-label", `${percentLabel} percent complete`);
  document.getElementById("goalRingProgress").style.strokeDashoffset = String(452.4 * (1 - percentage / 100));
}

function estimateWorkoutCalories(workout, seconds) {
  const weightKg = Number(localStorage.getItem(appStorageKey("weight-kg")) || document.querySelector('#profileForm [name="weightKg"]').value || 70);
  const activeMinutes = seconds / 60;
  return Math.round(workout.met * 3.5 * weightKg / 200 * activeMinutes);
}

function videoFrame(workout) {
  return `<div class="video-frame"><iframe src="https://www.youtube-nocookie.com/embed/${workout.videoId}?rel=0" title="${workout.videoTitle} by ${workout.videoSource}" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" referrerpolicy="strict-origin-when-cross-origin" allowfullscreen></iframe></div><p class="video-credit">Video: <a href="https://www.youtube.com/watch?v=${workout.videoId}" target="_blank" rel="noopener noreferrer">${workout.videoTitle}</a> · ${workout.videoSource}</p>`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  window.clearTimeout(showToast.timeout);
  showToast.timeout = window.setTimeout(() => toast.classList.remove("show"), 2500);
}

function navigate(view) {
  if (!titles[view]) return;
  currentView = view;
  pages.forEach((page) => { page.hidden = page.id !== `page-${view}`; });
  navItems.forEach((item) => item.classList.toggle("active", item.dataset.view === view));
  pageTitle.textContent = titles[view];
  if (view === "medals") renderMedals();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function showDialog(content) {
  dialogContent.innerHTML = content;
  if (!dialog.open) dialog.showModal();
}

function closeDialog() {
  if (dialog.open) dialog.close();
}
document.getElementById("closeDialog").addEventListener("click", closeDialog);

function formatTime(seconds) {
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = (seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function openWorkout(workout) {
  currentWorkout = workout;
  workoutSeconds = 0;
  workoutPaused = false;
  window.clearInterval(workoutTimer);
  showDialog(`
    <p class="panel-label">LET'S GET MOVING</p>
    <h2>${workout.name}</h2>
    <p class="dialog-description">${workout.duration} minutes · ${workout.category} · ${workout.level}</p>
    ${videoFrame(workout)}
    <div class="session-timer" id="sessionTimer">00:00</div>
    <p class="session-state" id="sessionState">Session in progress</p>
    <div class="session-exercises">${workout.moves.map((move, index) => `<div><span>${index + 1}</span>${move}<i></i></div>`).join("")}</div>
    <div class="dialog-actions"><button class="secondary-button" type="button" id="pauseWorkout">Pause</button><button class="start-button" type="button" id="finishWorkout">Finish workout</button></div>
  `);
  const timer = document.getElementById("sessionTimer");
  const state = document.getElementById("sessionState");
  workoutTimer = window.setInterval(() => {
    if (workoutPaused) return;
    workoutSeconds += 1;
    timer.textContent = formatTime(workoutSeconds);
  }, 1000);
  document.getElementById("pauseWorkout").addEventListener("click", (event) => {
    workoutPaused = !workoutPaused;
    event.currentTarget.textContent = workoutPaused ? "Resume" : "Pause";
    state.textContent = workoutPaused ? "Paused — take your time" : "Session in progress";
  });
  document.getElementById("finishWorkout").addEventListener("click", () => {
    window.clearInterval(workoutTimer);
    workoutTimer = null;
    const calories = estimateWorkoutCalories(workout, workoutSeconds);
    dailyCalories += calories;
    localStorage.setItem(calorieStorageKey, String(dailyCalories));
    refreshCalorieSummary();
    const history = readWorkoutHistory();
    const previouslyEarned = new Set(getEarnedMedals(history).map((medal) => medal.id));
    const updatedHistory = [...history, {
      name: workout.name,
      category: workout.category,
      seconds: workoutSeconds,
      calories,
      completedAt: new Date().toISOString()
    }];
    localStorage.setItem(appStorageKey("workout-history"), JSON.stringify(updatedHistory));
    const newlyEarned = getEarnedMedals(updatedHistory).filter((medal) => !previouslyEarned.has(medal.id));
    renderMedals();
    closeDialog();
    addCompletedWorkout(workout, calories);
    if (newlyEarned.length) {
      showDialog(`<p class="panel-label">MILESTONE UNLOCKED</p><h2>Nice work!</h2><p class="dialog-description">You earned ${newlyEarned.length === 1 ? "a new medal" : "new medals"} for showing up.</p><div class="unlocked-medals">${newlyEarned.map((medal) => `<div><span>${medal.icon}</span><strong>${medal.name}</strong></div>`).join("")}</div><div class="dialog-actions"><button class="secondary-button" type="button" id="dismissMedal">Keep going</button><button class="start-button" type="button" id="viewMedals">View medals</button></div>`);
      document.getElementById("dismissMedal").addEventListener("click", closeDialog);
      document.getElementById("viewMedals").addEventListener("click", () => {
        closeDialog();
        navigate("medals");
      });
    } else {
      showToast(`${workout.name} done — about ${calories} kcal estimated`);
    }
  });
}

function addCompletedWorkout(workout, calories) {
  const list = document.querySelector("#page-dashboard .recent-list");
  const row = document.createElement("div");
  row.className = "recent-row";
  row.innerHTML = `<span class="recent-icon strength">✓</span><div><strong></strong><small>Just now · ${Math.max(1, Math.round(workoutSeconds / 60))} min · ~${calories} kcal</small></div><span class="done-badge">Completed</span>`;
  row.querySelector("strong").textContent = workout.name;
  list.prepend(row);
}

function showPlan(workout) {
  showDialog(`
    <p class="panel-label">${workout.category.toUpperCase()} · ${workout.duration} MIN</p>
    <h2>${workout.name}</h2>
    <p class="dialog-description">${workout.detail}. ${workout.level} level.</p>
    ${videoFrame(workout)}
    <div class="plan-list"><h3>Today's plan</h3>${workout.moves.map((move, i) => `<div><span>${String(i + 1).padStart(2, "0")}</span><strong>${move}</strong><small>${i === 0 ? "3" : "3"} sets · 10 reps</small></div>`).join("")}</div>
    <div class="dialog-actions"><button class="secondary-button" type="button" id="closePlan">Maybe later</button><button class="start-button" type="button" id="startPlan">Start this workout →</button></div>
  `);
  document.getElementById("closePlan").addEventListener("click", closeDialog);
  document.getElementById("startPlan").addEventListener("click", () => openWorkout(workout));
}

function renderWorkouts(filter = "All") {
  const library = document.getElementById("workoutLibrary");
  const matching = filter === "All" ? workouts : workouts.filter((workout) => workout.category === filter);
  library.innerHTML = matching.map((workout) => `
    <article class="library-card">
      <div class="library-art ${workout.color}"><span>${workout.category === "Strength" ? "↗" : workout.category === "Cardio" ? "⌁" : "✳"}</span></div>
      <div class="library-copy"><span class="workout-tag">${workout.category.toUpperCase()}</span><h3>${workout.name}</h3><p>${workout.detail}</p><div class="library-meta"><span>${workout.duration} min</span><span>${workout.level}</span><span>${workout.moves.length} moves</span></div></div>
      <div class="library-actions"><button class="secondary-button watch-video" data-workout="${workouts.indexOf(workout)}">Watch video</button><button class="secondary-button plan-workout" data-workout="${workouts.indexOf(workout)}">Details</button><button class="begin-button start-library-workout" data-workout="${workouts.indexOf(workout)}">Start →</button></div>
    </article>
  `).join("");
  library.querySelectorAll(".watch-video").forEach((button) => button.addEventListener("click", () => showVideo(workouts[Number(button.dataset.workout)])));
  library.querySelectorAll(".plan-workout").forEach((button) => button.addEventListener("click", () => showPlan(workouts[Number(button.dataset.workout)])));
  library.querySelectorAll(".start-library-workout").forEach((button) => button.addEventListener("click", () => openWorkout(workouts[Number(button.dataset.workout)])));
}

function showVideo(workout) {
  showDialog(`<p class="panel-label">${workout.category.toUpperCase()} VIDEO</p><h2>${workout.videoTitle}</h2><p class="dialog-description">${workout.name} · Hosted by ${workout.videoSource} on YouTube.</p>${videoFrame(workout)}<div class="dialog-actions"><button class="start-button" type="button" id="startVideoWorkout">Start this workout</button></div>`);
  document.getElementById("startVideoWorkout").addEventListener("click", () => openWorkout(workout));
}

function updateWater() {
  const liters = waterGlasses * 0.25;
  document.getElementById("waterAmount").textContent = liters.toFixed(2).replace(/0$/, "");
  document.getElementById("waterGlasses").textContent = `${waterGlasses} ${waterGlasses === 1 ? "glass" : "glasses"} logged`;
  document.getElementById("waterProgress").style.width = `${Math.min(100, (liters / 2.5) * 100)}%`;
  localStorage.setItem(appStorageKey("water"), String(waterGlasses));
}

navItems.forEach((item) => item.addEventListener("click", () => navigate(item.dataset.view)));
document.querySelector(".brand").addEventListener("click", (event) => {
  event.preventDefault();
  navigate("dashboard");
});

document.getElementById("startWorkout").addEventListener("click", () => openWorkout(workouts[0]));
document.getElementById("beginWorkout").addEventListener("click", () => openWorkout(workouts[0]));
document.getElementById("viewPlan").addEventListener("click", () => showPlan(workouts[0]));

const periodButton = document.getElementById("periodButton");
const periodMenu = document.getElementById("periodMenu");
periodButton.addEventListener("click", () => {
  periodMenu.hidden = !periodMenu.hidden;
  periodButton.setAttribute("aria-expanded", String(!periodMenu.hidden));
});
periodMenu.querySelectorAll("button").forEach((button) => button.addEventListener("click", () => {
  periodButton.firstChild.textContent = `${button.dataset.period} `;
  periodMenu.hidden = true;
  periodButton.setAttribute("aria-expanded", "false");
  const series = {
    "This week": [55, 78, 68, 92, 48, 70, 38],
    "Last week": [42, 65, 54, 88, 72, 33, 61],
    "This month": [68, 74, 59, 81, 92, 48, 71]
  }[button.dataset.period];
  document.querySelectorAll("#activityChart .bar").forEach((bar, index) => {
    bar.style.setProperty("--height", `${series[index]}%`);
    const marker = bar.querySelector("b");
    if (marker) marker.textContent = `${series[index]}%`;
  });
  document.querySelector(".activity-panel h2").textContent = button.dataset.period === "This month" ? "Monthly overview" : "Weekly overview";
  showToast(`Activity chart updated: ${button.dataset.period.toLowerCase()}`);
}));

document.getElementById("goalOptions").addEventListener("click", () => {
  const goals = JSON.parse(localStorage.getItem(appStorageKey("goals")) || '{"calories":900,"steps":10000,"sets":25}');
  showDialog(`<p class="panel-label">DAILY TARGETS</p><h2>Update your goals</h2><p class="dialog-description">Choose targets that feel achievable for you.</p><form id="goalsForm" class="goals-form"><label>Daily calorie goal<input type="number" min="100" max="5000" value="${goals.calories}" name="calories"></label><label>Daily step goal<input type="number" min="1000" max="50000" step="500" value="${goals.steps}" name="steps"></label><label>Workout sets<input type="number" min="1" max="100" value="${goals.sets}" name="sets"></label><button class="start-button" type="submit">Save goals</button></form>`);
  document.getElementById("goalsForm").addEventListener("submit", (event) => {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget).entries());
    const goals = { calories: Number(values.calories), steps: Number(values.steps), sets: Number(values.sets) };
    localStorage.setItem(appStorageKey("goals"), JSON.stringify(goals));
    document.querySelector(".goal-metrics div:first-child span").textContent = `of ${goals.sets} sets`;
    document.querySelector(".goal-metrics div:last-child span").textContent = `of ${goals.calories} kcal`;
    refreshCalorieSummary();
    closeDialog();
    showToast("Daily goals saved");
  });
});

document.getElementById("addWater").addEventListener("click", () => {
  waterGlasses += 1;
  updateWater();
  showToast("A glass of water added — nice!");
});
document.getElementById("sleepDetails").addEventListener("click", () => showDialog(`<p class="panel-label">RECOVERY</p><h2>Sleep summary</h2><p class="dialog-description">You slept for 7 hours and 42 minutes last night.</p><div class="sleep-breakdown"><div><span>Time asleep</span><strong>7h 42m</strong></div><div><span>Time in bed</span><strong>8h 10m</strong></div><div><span>Sleep quality</span><strong class="green-text">Good</strong></div><div><span>Suggested bedtime</span><strong>10:30 PM</strong></div></div><p class="dialog-footnote">Rest is part of your training. Aim for 7–9 hours when you can.</p>`));
document.getElementById("streakDetails").addEventListener("click", () => showDialog(`<p class="panel-label">CONSISTENCY</p><h2>Three days in a row!</h2><p class="dialog-description">You're building a routine that lasts. Your recent movement:</p><div class="streak-detail-list"><div>✓ <span>Monday</span><small>Strength training</small></div><div>✓ <span>Tuesday</span><small>Morning run</small></div><div>✓ <span>Wednesday</span><small>Mobility & stretch</small></div><div>○ <span>Today</span><small>Today's workout is ready</small></div></div>`));
document.getElementById("editGoals").addEventListener("click", () => document.getElementById("goalOptions").click());
document.getElementById("calorieInfo").addEventListener("click", () => {
  showDialog(`<p class="panel-label">CALORIE ESTIMATE</p><h2>How we estimate calories</h2><p class="dialog-description">This app uses a standard activity estimate, not a sensor reading. When you finish a workout, it combines the workout type, your saved body weight, and the active time on the in-app timer.</p><div class="formula-card"><strong>Calories ≈ MET × 3.5 × weight (kg) ÷ 200 × active minutes</strong></div><p class="dialog-description">MET is an activity-intensity value (for example, strength about 5, running about 7, and stretching about 2). Pausing stops the timer. The estimate updates only when you finish a workout here; it does not read your heart rate, steps, or a wearable, and actual burn can vary.</p><div class="dialog-footnote">Update your body weight in Profile to personalize the estimate. Until then, the app uses the clearly editable 70 kg example value. The other health figures on this demo dashboard are sample values.</div>`);
});
document.getElementById("notificationsButton").addEventListener("click", () => {
  showDialog(`<p class="panel-label">INBOX</p><h2>You're all caught up</h2><p class="dialog-description">No new notifications. A gentle reminder: your Full Body Strength workout is waiting whenever you're ready.</p><div class="notification-card"><span class="notification-symbol">✦</span><div><strong>Your week is off to a great start</strong><small>You've moved 3 days in a row. Keep your streak going!</small></div></div><div class="dialog-actions"><button class="start-button" type="button" id="notificationWorkout">Start today's workout</button></div>`);
  const action = document.getElementById("notificationWorkout");
  if (action) action.addEventListener("click", () => openWorkout(workouts[0]));
});

document.querySelectorAll(".filter-chip").forEach((button) => button.addEventListener("click", () => {
  document.querySelectorAll(".filter-chip").forEach((chip) => chip.classList.toggle("selected", chip === button));
  renderWorkouts(button.dataset.filter);
}));

document.getElementById("profileForm").addEventListener("submit", (event) => {
  event.preventDefault();
  const profile = new FormData(event.currentTarget);
  const name = profile.get("name").trim();
  const weightKg = Number(profile.get("weightKg"));
  if (!name || !Number.isFinite(weightKg) || weightKg < 25 || weightKg > 300) return;
  localStorage.setItem(appStorageKey("name"), name);
  localStorage.setItem(appStorageKey("weight-kg"), String(weightKg));
  activeUser.name = name;
  localStorage.setItem(demoSessionKey, JSON.stringify(activeUser));
  titles.dashboard = `Good morning, ${name.split(" ")[0]}`;
  pageTitle.textContent = `Hello, ${name.split(" ")[0]}`;
  document.querySelector(".profile-chip strong").textContent = name;
  document.querySelector(".profile-heading h2").textContent = name;
  document.querySelector(".avatar").textContent = name.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  showToast("Profile saved");
});

document.getElementById("saveSettings").addEventListener("click", () => {
  document.querySelectorAll("[data-setting]").forEach((input) => localStorage.setItem(appStorageKey(input.dataset.setting), String(input.checked)));
  localStorage.setItem(appStorageKey("weekly-goal"), document.getElementById("weeklyGoal").value);
  document.getElementById("settingsSaved").textContent = "Saved";
  showToast("Preferences saved");
});
document.querySelectorAll("[data-setting]").forEach((input) => {
  const saved = localStorage.getItem(appStorageKey(input.dataset.setting));
  if (saved !== null) input.checked = saved === "true";
});
const savedWeeklyGoal = localStorage.getItem(appStorageKey("weekly-goal"));
if (savedWeeklyGoal) document.getElementById("weeklyGoal").value = savedWeeklyGoal;
const savedGoals = JSON.parse(localStorage.getItem(appStorageKey("goals")) || '{"calories":900,"steps":10000,"sets":25}');
document.querySelector(".goal-metrics div:first-child span").textContent = `of ${savedGoals.sets} sets`;
document.querySelector(".goal-metrics div:last-child span").textContent = `of ${savedGoals.calories} kcal`;

dialog.addEventListener("close", () => {
  window.clearInterval(workoutTimer);
  workoutTimer = null;
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) closeDialog();
});

const savedName = localStorage.getItem(appStorageKey("name")) || (activeUser && activeUser.name);
if (savedName) {
  titles.dashboard = `Good morning, ${savedName.split(" ")[0]}`;
  pageTitle.textContent = `Good morning, ${savedName.split(" ")[0]}`;
  document.querySelector(".profile-chip strong").textContent = savedName;
  document.querySelector(".profile-heading h2").textContent = savedName;
  document.querySelector(".profile-heading .avatar").textContent = savedName.split(/\s+/).map((part) => part[0]).join("").slice(0, 2).toUpperCase();
  document.querySelector('#profileForm [name="name"]').value = savedName;
}
const savedWeight = localStorage.getItem(appStorageKey("weight-kg"));
if (savedWeight) document.querySelector('#profileForm [name="weightKg"]').value = savedWeight;
updateWater();
refreshCalorieSummary();
renderWorkouts();
renderMedals();
document.getElementById("dateLabel").textContent = new Intl.DateTimeFormat("en", { weekday: "long", month: "short", day: "numeric" }).format(new Date()).toUpperCase();

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const authError = document.getElementById("authError");

function showAuthError(message) {
  authError.textContent = message;
  authError.hidden = !message;
}

function readDemoAccounts() {
  return JSON.parse(localStorage.getItem(demoAccountsKey) || "[]");
}

function toBase64(bytes) {
  return btoa(Array.from(bytes, (byte) => String.fromCharCode(byte)).join(""));
}

async function derivePasswordHash(password, salt) {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(password), "PBKDF2", false, ["deriveBits"]);
  const bits = await crypto.subtle.deriveBits({ name: "PBKDF2", salt, iterations: 150000, hash: "SHA-256" }, key, 256);
  return toBase64(new Uint8Array(bits));
}

function startDemoSession(user) {
  activeUser = { email: user.email, name: user.name };
  localStorage.setItem(demoSessionKey, JSON.stringify(activeUser));
  window.location.reload();
}

document.getElementById("showRegister").addEventListener("click", () => {
  loginForm.hidden = true;
  registerForm.hidden = false;
  document.getElementById("authTitle").textContent = "Create your demo account";
  document.getElementById("authEyebrow").textContent = "GET STARTED";
  showAuthError("");
});
document.getElementById("showLogin").addEventListener("click", () => {
  registerForm.hidden = true;
  loginForm.hidden = false;
  document.getElementById("authTitle").textContent = "Sign in to FitPulse";
  document.getElementById("authEyebrow").textContent = "WELCOME BACK";
  showAuthError("");
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = new FormData(registerForm);
  const name = values.get("name").trim();
  const email = values.get("email").trim().toLowerCase();
  const password = values.get("password");
  if (password !== values.get("confirmPassword")) {
    showAuthError("Those passwords don't match.");
    return;
  }
  try {
    const accounts = readDemoAccounts();
    if (accounts.some((account) => account.email === email)) {
      showAuthError("An account with that email already exists in this browser. Sign in instead.");
      return;
    }
    const salt = crypto.getRandomValues(new Uint8Array(16));
    const passwordHash = await derivePasswordHash(password, salt);
    const user = { email, name, salt: toBase64(salt), passwordHash };
    localStorage.setItem(demoAccountsKey, JSON.stringify([...accounts, user]));
    startDemoSession(user);
  } catch (error) {
    showAuthError(`Couldn't create the local demo account: ${error.message}`);
  }
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const values = new FormData(loginForm);
  const email = values.get("email").trim().toLowerCase();
  const password = values.get("password");
  try {
    const user = readDemoAccounts().find((account) => account.email === email);
    if (!user) {
      showAuthError("Email or password is incorrect, or this browser has no account yet.");
      return;
    }
    const salt = Uint8Array.from(atob(user.salt), (character) => character.charCodeAt(0));
    const passwordHash = await derivePasswordHash(password, salt);
    if (passwordHash !== user.passwordHash) {
      showAuthError("Email or password is incorrect.");
      return;
    }
    startDemoSession(user);
  } catch (error) {
    showAuthError(`Couldn't sign in locally: ${error.message}`);
  }
});

const isSignedIn = Boolean(activeUser && activeUser.email);
document.getElementById("loginGate").hidden = isSignedIn;
document.getElementById("appShell").hidden = !isSignedIn;
if (isSignedIn) {
  document.getElementById("signedInEmail").textContent = activeUser.email;
  document.querySelector('#profileForm [name="email"]').value = activeUser.email;
}
document.getElementById("logoutButton").addEventListener("click", () => {
  localStorage.removeItem(demoSessionKey);
  window.location.reload();
});
