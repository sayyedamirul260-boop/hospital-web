document.getElementById('year').textContent = new Date().getFullYear();

/* Sticky header shadow */
const header = document.getElementById('siteHeader');
window.addEventListener('scroll', () => {
  header.classList.toggle('scrolled', window.scrollY > 8);
});

/* Mobile menu */
const burger = document.getElementById('burgerBtn');
const mobileMenu = document.getElementById('mobileMenu');
burger.addEventListener('click', () => {
  const open = mobileMenu.style.display === 'flex';
  mobileMenu.style.display = open ? 'none' : 'flex';
  burger.setAttribute('aria-expanded', String(!open));
});
mobileMenu.querySelectorAll('a').forEach(a => a.addEventListener('click', () => {
  mobileMenu.style.display = 'none';
}));

/* Pulse line draw-in on scroll */
const pulseSvg = document.getElementById('pulseSvg');
const io = new IntersectionObserver((entries) => {
  entries.forEach(e => { if (e.isIntersecting) pulseSvg.classList.add('drawn'); });
}, { threshold: 0.4 });
io.observe(pulseSvg);

/* Live clinic clock */
function updateClock(){
  const now = new Date();
  document.getElementById('clockNow').textContent =
    now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}
updateClock();
setInterval(updateClock, 30000);

/* ---- Booking widget ---- */
const dayStrip = document.getElementById('dayStrip');
const slotList = document.getElementById('slotList');
const selectionSummary = document.getElementById('selectionSummary');
const dayNames = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const allSlots = ['9:00 AM','10:00 AM','11:00 AM','1:00 PM','2:00 PM','3:30 PM','4:30 PM'];

let selectedDayIdx = 0;
let selectedSlot = null;
const days = [];

for (let i = 0; i < 7; i++) {
  const d = new Date();
  d.setDate(d.getDate() + i);
  days.push(d);
}

function seededUnavailable(dateIndex, slotIndex){
  // deterministic pseudo-availability so it looks realistic but stays consistent per load
  return (dateIndex * 3 + slotIndex * 7) % 5 === 0;
}

function renderDays(){
  dayStrip.innerHTML = '';
  days.forEach((d, idx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'day-btn' + (idx === selectedDayIdx ? ' active' : '');
    const isSunday = d.getDay() === 0;
    btn.innerHTML = `<div class="d">${dayNames[d.getDay()]}</div><div class="n">${d.getDate()}</div>`;
    if (isSunday) { btn.disabled = true; btn.style.opacity = '0.4'; btn.style.cursor='not-allowed'; }
    btn.addEventListener('click', () => {
      selectedDayIdx = idx;
      selectedSlot = null;
      renderDays();
      renderSlots();
      updateSummary();
    });
    dayStrip.appendChild(btn);
  });
}

function renderSlots(){
  slotList.innerHTML = '';
  allSlots.forEach((s, sIdx) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'slot' + (selectedSlot === s ? ' active' : '');
    btn.textContent = s;
    if (seededUnavailable(selectedDayIdx, sIdx)) {
      btn.disabled = true;
    } else {
      btn.addEventListener('click', () => {
        selectedSlot = s;
        renderSlots();
        updateSummary();
      });
    }
    slotList.appendChild(btn);
  });
}

function updateSummary(){
  if (!selectedSlot) {
    selectionSummary.innerHTML = 'No time selected yet.';
    return;
  }
  const d = days[selectedDayIdx];
  const label = d.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  selectionSummary.innerHTML = `Selected: <b>${label} at ${selectedSlot}</b>`;
}

renderDays();
renderSlots();
updateSummary();

/* ---- Form validation + fake submit handling ---- */
function validateField(input){
  const errEl = document.querySelector(`.error-msg[data-error-for="${input.id}"]`);
  if (!errEl) return true;
  let message = '';
  if (input.hasAttribute('required') && !input.value.trim()) {
    message = 'This field is required.';
  } else if (input.type === 'email' && input.value.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim())) {
    message = 'Enter a valid email address.';
  }
  errEl.textContent = message;
  return !message;
}

function wireForm(formId, msgId, extraCheck){
  const form = document.getElementById(formId);
  const msg = document.getElementById(msgId);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const inputs = form.querySelectorAll('input[required], textarea[required]');
    let valid = true;
    inputs.forEach(input => { if (!validateField(input)) valid = false; });
    if (extraCheck && !extraCheck()) valid = false;
    if (!valid) { msg.classList.remove('show'); return; }
    msg.classList.add('show');
    if (formId === 'bookingForm') {
      const summary = selectedSlot ? selectionSummary.textContent : '';
      msg.textContent = selectedSlot
        ? `You're booked — ${summary.replace('Selected: ','')}. A confirmation will be sent to your email.`
        : 'Please choose a day and time above before confirming.';
      if (!selectedSlot) { msg.classList.add('show'); return; }
    }
    form.reset();
    if (formId === 'bookingForm') { selectedSlot = null; renderSlots(); updateSummary(); }
  });
  form.querySelectorAll('input, textarea').forEach(input => {
    input.addEventListener('blur', () => validateField(input));
  });
}

wireForm('intakeForm', 'intakeMsg');
wireForm('bookingForm', 'bookingMsg', () => !!selectedSlot);
wireForm('contactForm', 'contactMsg');