
const calendarDays = document.getElementById("calendarDays");
const monthYear = document.getElementById("monthYear");
const dailyBookings = document.getElementById("dailyBookings");
const selectedDate = document.getElementById("selectedDate");

const today = new Date();

let currentMonth = today.getMonth();
let currentYear = today.getFullYear();
let activeDate = formatDate(today);
let bookings = [];

// จัดรูปแบบวันที่
function formatDate(date) {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

// ตรวจสอบสิทธิ์แอดมิน
async function initializeCalendar() {
    const { data: { user }, error } =
        await supabaseClient.auth.getUser();

    if (error || !user) {
        window.location.replace("login.html");
        return;
    }

    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_admin");

    if (adminError || isAdmin !== true) {
        document.getElementById("loadingMessage").textContent =
            "คุณไม่มีสิทธิ์เข้าถึงหน้านี้";
        return;
    }

    document.getElementById("loadingMessage").hidden = true;
    document.getElementById("calendarContent").hidden = false;

    await loadBookings();

    // อัปเดตข้อมูลทุก 10 วินาที
    setInterval(loadBookings, 10000);
}

// โหลดข้อมูลจาก Supabase
async function loadBookings() {
    const { data, error } = await supabaseClient
        .from("bookings")
        .select("id, name, phone, type, date, time, details, status")
        .in("status", ["รอยืนยัน", "ยืนยันแล้ว"])
        .order("date", { ascending: true })
        .order("time", { ascending: true });

    const message = document.getElementById("calendarMessage");

    if (error) {
        bookings = [];
        renderCalendar();
        showDailyBookings(activeDate);
        message.textContent = "ไม่สามารถโหลดข้อมูลการจองได้";
        console.error(error);
        return;
    }

    message.textContent = "";
    bookings = data || [];

    renderCalendar();
    showDailyBookings(activeDate);
}

// อัปเดตจำนวนคิวของเดือนที่เลือก
function updateSummary() {
    const monthPrefix =
        `${currentYear}-${String(currentMonth + 1).padStart(2, "0")}`;

    const monthlyBookings = bookings.filter(
        booking => booking.date.startsWith(monthPrefix)
    );

    document.getElementById("totalBookings").textContent =
        monthlyBookings.length;

    document.getElementById("pendingBookings").textContent =
        monthlyBookings.filter(
            booking => booking.status === "รอยืนยัน"
        ).length;

    document.getElementById("confirmedBookings").textContent =
        monthlyBookings.filter(
            booking => booking.status === "ยืนยันแล้ว"
        ).length;
}

// สร้างปฏิทิน
function renderCalendar() {
    calendarDays.innerHTML = "";

    monthYear.textContent = new Date(
        currentYear,
        currentMonth,
        1
    ).toLocaleDateString("th-TH", {
        month: "long",
        year: "numeric"
    });

    const firstDay = new Date(
        currentYear,
        currentMonth,
        1
    ).getDay();

    const daysInMonth = new Date(
        currentYear,
        currentMonth + 1,
        0
    ).getDate();

    // ช่องว่างก่อนวันที่ 1
    for (let i = 0; i < firstDay; i++) {
        const empty = document.createElement("div");
        empty.className = "calendar-day empty";
        calendarDays.appendChild(empty);
    }

    // สร้างวันที่
    for (let day = 1; day <= daysInMonth; day++) {
        const date = formatDate(
            new Date(currentYear, currentMonth, day)
        );

        const dayBox = document.createElement("button");
        dayBox.type = "button";
        dayBox.className = "calendar-day";

        if (date === formatDate(new Date())) {
            dayBox.classList.add("today");
        }

        if (date === activeDate) {
            dayBox.classList.add("selected");
        }

        const number = document.createElement("div");
        number.className = "day-number";
        number.textContent = day;

        dayBox.appendChild(number);

        const indicators = document.createElement("div");
        indicators.className = "day-indicators";

        const dayBookings = bookings.filter(
            booking => booking.date === date
        );

        dayBookings.forEach(booking => {
            const dot = document.createElement("span");

            dot.className = booking.status === "ยืนยันแล้ว"
                ? "dot confirmed"
                : "dot pending";

            indicators.appendChild(dot);
        });

        dayBox.appendChild(indicators);

        dayBox.addEventListener("click", () => {
            activeDate = date;
            renderCalendar();
            showDailyBookings(date);
        });

        calendarDays.appendChild(dayBox);
    }

    updateSummary();
}

// แสดงรายละเอียดคิวของวันที่เลือก
function showDailyBookings(date) {
    dailyBookings.innerHTML = "";

    selectedDate.textContent =
        "คิวงานวันที่ " +
        new Date(date + "T00:00:00").toLocaleDateString("th-TH", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });

    const filtered = bookings.filter(
        booking => booking.date === date
    );

    if (filtered.length === 0) {
        const empty = document.createElement("p");
        empty.className = "empty-message";
        empty.textContent = "ไม่พบรายการจองในวันนี้";
        dailyBookings.appendChild(empty);
        return;
    }

    filtered.forEach(booking => {
        const card = document.createElement("div");

        card.className = booking.status === "ยืนยันแล้ว"
            ? "booking-card confirmed"
            : "booking-card pending";

        const fields = [
            ["เวลา", String(booking.time || "").slice(0, 5) + " น."],
            ["ชื่อลูกค้า", booking.name],
            ["เบอร์โทร", booking.phone],
            ["ประเภทงาน", booking.type],
            ["ช่องทางติดต่อ", booking.details],
            ["สถานะ", booking.status]
        ];

        fields.forEach(([label, value]) => {
            const p = document.createElement("p");
            const strong = document.createElement("strong");

            strong.textContent = label + ": ";
            p.appendChild(strong);

            p.appendChild(
                document.createTextNode(value || "-")
            );

            if (label === "สถานะ") {
                p.className = booking.status === "ยืนยันแล้ว"
                    ? "status-confirmed"
                    : "status-pending";
            }

            card.appendChild(p);
        });

        dailyBookings.appendChild(card);
    });
}

// เปลี่ยนเดือน
function changeMonth(amount) {
    const next = new Date(
        currentYear,
        currentMonth + amount,
        1
    );

    currentYear = next.getFullYear();
    currentMonth = next.getMonth();
    activeDate = formatDate(next);

    renderCalendar();
    showDailyBookings(activeDate);
}

document.getElementById("prevMonth")
    .addEventListener("click", () => changeMonth(-1));

document.getElementById("nextMonth")
    .addEventListener("click", () => changeMonth(1));

// กลับมาวันปัจจุบัน
document.getElementById("todayButton")
    .addEventListener("click", () => {
        const now = new Date();

        currentMonth = now.getMonth();
        currentYear = now.getFullYear();
        activeDate = formatDate(now);

        renderCalendar();
        showDailyBookings(activeDate);
    });

// เริ่มทำงาน
initializeCalendar();
