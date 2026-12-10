/*
  NAILS BY JONA — FRONT-END INTERACTIONS
  IMPORTANT: calendar availability and booking storage are a local preview only.
  Connect a secure backend/database before using this for real customer bookings.
*/

const SALON_CONFIG = {
  // SAMPLE schedule for preview. Change these weekdays to the salon's real opening days.
  // JavaScript weekday values: Sunday=0, Monday=1, Tuesday=2, Wednesday=3,
  // Thursday=4, Friday=5, Saturday=6.
  openWeekdays: [2, 3, 4, 5, 6],
  // SAMPLE appointment times. Replace with Jona's actual time slots.
  timeSlots: ["10:00 AM", "1:00 PM", "3:00 PM", "5:00 PM"],
  bookingFee: 500,
  paymentMethods: ["GCash", "Maya", "Bank Transfer"]
}; 


const SOCIAL_LINKS = {
  facebook: "https://www.facebook.com/share/18Csk4PyKt/",
  instagram: "https://www.instagram.com/nailss.byjona/",
  tiktok: "https://www.tiktok.com/@nailss.byjona"
};


const BOOKING_STORAGE_KEY = "nailsByJonaPreviewReservations";
const BOOKING_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbyQ_fXt_3E1IFKMFtH4KC9DDawllKpNOlIoZrcK1Ldp2J69McZ_-HSt9X8M7keVqwHk/exec";

// Shared footer year.
const currentYear = new Date().getFullYear();
document.querySelectorAll("#year, .year").forEach(node => { node.textContent = currentYear; });

// Mobile navigation on the home page.
const menuToggle = document.getElementById("menuToggle");
const mainNav = document.getElementById("mainNav");
menuToggle?.addEventListener("click", () => {
  const isOpen = menuToggle.getAttribute("aria-expanded") === "true";
  menuToggle.setAttribute("aria-expanded", String(!isOpen));
  menuToggle.setAttribute("aria-label", isOpen ? "Open navigation" : "Close navigation");
  mainNav?.classList.toggle("open", !isOpen);
});
mainNav?.querySelectorAll("a").forEach(link => {
  link.addEventListener("click", () => {
    mainNav.classList.remove("open");
    menuToggle?.setAttribute("aria-expanded", "false");
    menuToggle?.setAttribute("aria-label", "Open navigation");
  });
});

// Official social media URLs are added by the salon owner in this object.
document.querySelectorAll("[data-social]").forEach(link => {
  const platform = link.dataset.social;
  const url = SOCIAL_LINKS[platform];
  if (url) {
    link.href = url;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  } else {
    link.href = "booking.html";
    link.addEventListener("click", event => {
      event.preventDefault();
      const note = document.getElementById("socialNote");
      if (note) note.textContent = `The official ${platform} link has not been added yet. Add it in script.js before publishing.`;
    });
  }
});

// Availability helpers shared by the calendar and booking pages.
function localDateISO(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function parseLocalDate(isoDate) {
  const [year, month, day] = String(isoDate).split("-").map(Number);
  return new Date(year, month - 1, day);
}

function startOfToday() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  return date;
}

function getReservations() {
  try {
    const data = JSON.parse(localStorage.getItem(BOOKING_STORAGE_KEY) || "[]");
    return Array.isArray(data) ? data : [];
  } catch (error) {
    return [];
  }
}

function saveReservations(reservations) {
  localStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(reservations));
}

function reservationsForDate(isoDate) {
  return getReservations().filter(item => item.date === isoDate);
}

function getDateStatus(isoDate) {
  const date = parseLocalDate(isoDate);
  if (date < startOfToday()) return "past";
  if (!SALON_CONFIG.openWeekdays.includes(date.getDay())) return "closed";
  if (reservationsForDate(isoDate).length >= SALON_CONFIG.timeSlots.length) return "full";
  return "open";
}

function availableTimes(isoDate) {
  const reserved = new Set(reservationsForDate(isoDate).map(item => item.time));
  return SALON_CONFIG.timeSlots.filter(time => !reserved.has(time));
}

function formatLongDate(isoDate) {
  return parseLocalDate(isoDate).toLocaleDateString("en-PH", { weekday: "long", year: "numeric", month: "long", day: "numeric" });
}

// Appointment calendar page.
const calendarDays = document.getElementById("calendarDays");
if (calendarDays) {
  const calendarMonth = document.getElementById("calendarMonth");
  const prevMonthButton = document.getElementById("prevMonth");
  const nextMonthButton = document.getElementById("nextMonth");
  const selectedDateText = document.getElementById("selectedDateText");
  const slotMessage = document.getElementById("slotMessage");
  const timeSlotList = document.getElementById("timeSlotList");
  const slotCount = document.getElementById("slotCount");
  const continueBooking = document.getElementById("continueBooking");
  const today = startOfToday();
  let shownMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  let selectedDate = "";
  let selectedTime = "";

  const query = new URLSearchParams(window.location.search);
  const requestedDate = query.get("date");
  if (requestedDate && /^\d{4}-\d{2}-\d{2}$/.test(requestedDate) && getDateStatus(requestedDate) === "open") {
    selectedDate = requestedDate;
    shownMonth = new Date(parseLocalDate(requestedDate).getFullYear(), parseLocalDate(requestedDate).getMonth(), 1);
  }

  function updateContinueLink() {
    if (selectedDate && selectedTime) {
      continueBooking.href = `booking.html?date=${encodeURIComponent(selectedDate)}&time=${encodeURIComponent(selectedTime)}`;
      continueBooking.setAttribute("aria-disabled", "false");
    } else {
      continueBooking.href = "booking.html";
      continueBooking.setAttribute("aria-disabled", "true");
    }
  }

  function renderTimeSlots() {
    timeSlotList.innerHTML = "";
    selectedTime = "";
    if (!selectedDate) {
      selectedDateText.textContent = "Select an open date on the calendar.";
      slotMessage.hidden = false;
      slotMessage.textContent = "Choose an available date to view its time slots.";
      slotCount.textContent = `0 of ${SALON_CONFIG.timeSlots.length} time slots available.`;
      updateContinueLink();
      return;
    }

    selectedDateText.textContent = formatLongDate(selectedDate);
    const status = getDateStatus(selectedDate);
    if (status !== "open") {
      slotMessage.hidden = false;
      slotMessage.textContent = status === "full" ? "This date is fully booked. Please choose another open date." : "This date is currently closed for booking. Please select another date marked as Open.";
      slotCount.textContent = `0 of ${SALON_CONFIG.timeSlots.length} time slots available.`;
      updateContinueLink();
      return;
    }

    slotMessage.hidden = true;
    const available = availableTimes(selectedDate);
    SALON_CONFIG.timeSlots.forEach(time => {
      const button = document.createElement("button");
      const isAvailable = available.includes(time);
      button.type = "button";
      button.className = "time-slot";
      button.textContent = isAvailable ? time : `${time} · Reserved`;
      button.disabled = !isAvailable;
      if (isAvailable) {
        button.addEventListener("click", () => {
          selectedTime = time;
          timeSlotList.querySelectorAll(".time-slot").forEach(item => item.classList.remove("is-selected"));
          button.classList.add("is-selected");
          updateContinueLink();
        });
      }
      timeSlotList.appendChild(button);
    });
    slotCount.textContent = `${available.length} of ${SALON_CONFIG.timeSlots.length} time slots available.`;
    updateContinueLink();
  }

  function renderCalendar() {
    const year = shownMonth.getFullYear();
    const month = shownMonth.getMonth();
    calendarMonth.textContent = shownMonth.toLocaleDateString("en-PH", { month: "long", year: "numeric" });
    calendarDays.innerHTML = "";
    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    for (let blank = 0; blank < firstDay; blank += 1) {
      const spacer = document.createElement("span");
      spacer.className = "calendar-empty";
      spacer.setAttribute("aria-hidden", "true");
      calendarDays.appendChild(spacer);
    }

    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(year, month, day);
      const dateValue = localDateISO(date);
      const status = getDateStatus(dateValue);
      const button = document.createElement("button");
      button.type = "button";
      button.className = `is-${status}`;
      button.innerHTML = `<span class="day-number">${day}</span><small>${status === "past" ? "Past" : status === "full" ? "Full" : status === "closed" ? "Closed" : "Open"}</small>`;
      button.setAttribute("aria-label", `${formatLongDate(dateValue)} — ${status}`);
      button.disabled = status !== "open";
      if (dateValue === selectedDate) {
        button.classList.add("is-selected");
        button.setAttribute("aria-pressed", "true");
      }
      if (status === "open") {
        button.addEventListener("click", () => {
          selectedDate = dateValue;
          renderCalendar();
          renderTimeSlots();
        });
      }
      calendarDays.appendChild(button);
    }

    const currentMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    prevMonthButton.disabled = shownMonth <= currentMonth;
    if (selectedDate && getDateStatus(selectedDate) !== "open") selectedDate = "";
  }

  prevMonthButton.addEventListener("click", () => {
    shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() - 1, 1);
    renderCalendar();
    renderTimeSlots();
  });
  nextMonthButton.addEventListener("click", () => {
    shownMonth = new Date(shownMonth.getFullYear(), shownMonth.getMonth() + 1, 1);
    renderCalendar();
    renderTimeSlots();
  });

  renderCalendar();
  renderTimeSlots();
}

// Booking request page.
const bookingForm = document.getElementById("bookingForm");
if (bookingForm) {
  const dateSelect = document.getElementById("bookingDate");
  const timeSelect = document.getElementById("bookingTime");
  const requestResult = document.getElementById("requestResult");
  const requestText = document.getElementById("requestText");
  const copyRequestButton = document.getElementById("copyRequest");
  const editRequestButton = document.getElementById("editRequest");
  let requestSlot = null;

  // Keep the visible payment methods and the editable configuration in sync.
  const paymentSelect = bookingForm.querySelector('[name="paymentMethod"]');
  if (paymentSelect) {
    paymentSelect.innerHTML = '<option value="">Select payment method</option>' + SALON_CONFIG.paymentMethods.map(method => `<option>${method}</option>`).join("");
  }

  function populateDateOptions() {
    const query = new URLSearchParams(window.location.search);
    const queryDate = query.get("date");
    const today = startOfToday();
    const end = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 90);
    dateSelect.innerHTML = '<option value="">Select an available date</option>';
    for (let cursor = new Date(today); cursor <= end; cursor.setDate(cursor.getDate() + 1)) {
      const isoDate = localDateISO(cursor);
      if (getDateStatus(isoDate) !== "open") continue;
      const option = document.createElement("option");
      option.value = isoDate;
      option.textContent = formatLongDate(isoDate);
      dateSelect.appendChild(option);
    }
    if (queryDate && [...dateSelect.options].some(option => option.value === queryDate)) dateSelect.value = queryDate;
    updateTimeOptions(query.get("time") || "");
  }

  function updateTimeOptions(preferredTime = "") {
    const isoDate = dateSelect.value;
    timeSelect.innerHTML = '<option value="">Select your preferred time slot</option>';
    timeSelect.disabled = !isoDate;
    if (!isoDate) return;
    availableTimes(isoDate).forEach(time => {
      const option = document.createElement("option");
      option.value = time;
      option.textContent = time;
      timeSelect.appendChild(option);
    });
    if (preferredTime && availableTimes(isoDate).includes(preferredTime)) timeSelect.value = preferredTime;
  }

  dateSelect.addEventListener("change", () => updateTimeOptions());
  populateDateOptions();

  
bookingForm.addEventListener("submit", async event => {
  event.preventDefault();

  const selectedServices = [
    ...bookingForm.querySelectorAll('input[name="services"]:checked')
  ].map(input => input.value);

  if (selectedServices.length === 0) {
    alert("Please select at least one service.");
    return;
  }

  const formData = new FormData(bookingForm);
  const date = String(formData.get("date") || "");
  const time = String(formData.get("time") || "");

  if (!date || getDateStatus(date) !== "open" ||
      !availableTimes(date).includes(time)) {
    alert("Please choose another available date and time.");
    updateTimeOptions();
    return;
  }

  const submitButton = bookingForm.querySelector('button[type="submit"]');
  const originalText = submitButton.innerHTML;

  submitButton.disabled = true;
  submitButton.textContent = "Sending booking request...";

  const body = new URLSearchParams({
    name: String(formData.get("name") || "").trim(),
    email: String(formData.get("email") || "").trim(),
    phone: String(formData.get("phone") || "").trim(),
    address: String(formData.get("address") || "").trim(),
    date: date,
    time: time,
    services: selectedServices.join(", "),
    bookingFee: String(SALON_CONFIG.bookingFee),
    paymentMethod: String(formData.get("paymentMethod") || ""),
    paymentReference: String(formData.get("reference") || "").trim(),
    notes: String(formData.get("notes") || "").trim()
  });

  try {
    await fetch(BOOKING_WEB_APP_URL, {
      method: "POST",
      mode: "no-cors",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8"
      },
      body: body.toString()
    });

    const reservations = getReservations();
    reservations.push({
      date: date,
      time: time,
      status: "pending"
    });
    saveReservations(reservations);

    requestSlot = { date, time };

    requestText.value = [
      "NAILS BY JONA — APPOINTMENT REQUEST",
      "",
      "Customer: " + formData.get("name"),
      "Email: " + formData.get("email"),
      "Phone: " + formData.get("phone"),
      "Address: " + formData.get("address"),
      "Date: " + date,
      "Time: " + time,
      "Services: " + selectedServices.join(", "),
      "Booking Fee: PHP 500",
      "Payment Method: " + formData.get("paymentMethod"),
      "Payment Reference: " + formData.get("reference"),
      "Status: PENDING"
    ].join("\n");

    bookingForm.hidden = true;
    requestResult.hidden = false;

    const heading = requestResult.querySelector("h2");
    if (heading) {
      heading.textContent = "Your booking request was sent.";
    }

    const description =
      requestResult.querySelector("p:not(.eyebrow)");

    if (description) {
      description.textContent =
        "Please wait for Jona to review and approve your appointment. " +
        "The salon must verify that your booking appears in its records.";
    }

    requestResult.scrollIntoView({
      behavior: "smooth",
      block: "center"
    });

  } catch (error) {
    alert("Unable to send your booking. Please try again.");
    console.error(error);
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = originalText;
  }
});

  copyRequestButton.addEventListener("click", async () => {
    const original = copyRequestButton.innerHTML;
    try {
      await navigator.clipboard.writeText(requestText.value);
      copyRequestButton.textContent = "Copied to Clipboard ✓";
    } catch (error) {
      requestText.focus();
      requestText.select();
      const copied = document.execCommand("copy");
      copyRequestButton.textContent = copied ? "Copied to Clipboard ✓" : "Select and Copy the Text";
    }
    window.setTimeout(() => { copyRequestButton.innerHTML = original; }, 2200);
  });

  editRequestButton.addEventListener("click", () => {
    if (requestSlot) {
      const remaining = getReservations().filter(item => !(item.date === requestSlot.date && item.time === requestSlot.time && item.status === "pending"));
      saveReservations(remaining);
      requestSlot = null;
    }
    requestResult.hidden = true;
    bookingForm.hidden = false;
    updateTimeOptions();
    bookingForm.scrollIntoView({ behavior: "smooth", block: "start" });
  });
}
