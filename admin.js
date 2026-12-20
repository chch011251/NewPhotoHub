
document.addEventListener("DOMContentLoaded", async function () {

    const bookingList = document.getElementById("bookingList");
    const searchInput = document.getElementById("searchInput");
    const emptyMessage = document.getElementById("emptyMessage");

    let bookings = [];

    // ตรวจสอบการเข้าสู่ระบบ
    const { data, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError || !data.user) {
        window.location.href = "login.html";
        return;
    }

// ตรวจสอบสิทธิ์แอดมิน
const { data: isAdmin, error: adminError } =
    await supabaseClient.rpc("is_admin");

if (adminError || isAdmin !== true) {
    alert("บัญชีนี้ไม่มีสิทธิ์แอดมิน");
    window.location.replace("login.html");
    return;
}


    // อ่านข้อมูลจาก Supabase
    async function loadBookings() {

        const { data, error } = await supabaseClient
            .from("bookings")
            .select("*")
            .order("date", { ascending: true })
            .order("time", { ascending: true });

        if (error) {
            console.error(error);
            bookings = [];
            renderBookings();
            emptyMessage.textContent =
                "ไม่สามารถโหลดข้อมูลการจองได้";
            emptyMessage.style.display = "block";
            return;
        }

        bookings = data || [];
        renderBookings();
    }

    // อัปเดตจำนวนรายการ
    function updateStats() {

        const activeBookings = bookings.filter(
            booking => booking.status !== "ยกเลิก"
        );

        document.getElementById("totalBookings").textContent =
            activeBookings.length;

        document.getElementById("pendingBookings").textContent =
            activeBookings.filter(
                booking => booking.status === "รอยืนยัน"
            ).length;

        document.getElementById("confirmedBookings").textContent =
            activeBookings.filter(
                booking => booking.status === "ยืนยันแล้ว"
            ).length;
    }

    // แสดงรายการจอง
    function renderBookings() {

        const keyword = searchInput.value.trim().toLowerCase();

        const filteredBookings = bookings.filter(booking =>
            booking.status !== "ยกเลิก" &&
            booking.name.toLowerCase().includes(keyword)
        );

        bookingList.innerHTML = "";

        updateStats();

        emptyMessage.textContent = "ยังไม่มีรายการจอง";

        emptyMessage.style.display =
            filteredBookings.length === 0 ? "block" : "none";

        filteredBookings.forEach(booking => {

            const row = document.createElement("tr");

            const values = [
                booking.name,
                booking.phone,
                booking.details || "-",
                booking.type,
                booking.date,
                booking.time.slice(0, 5),
                booking.status
            ];

            values.forEach(value => {

                const cell = document.createElement("td");

                cell.textContent = value;

                row.appendChild(cell);

            });

            const actions = document.createElement("td");

            // ปุ่มยืนยัน
            const confirmButton = document.createElement("button");

            confirmButton.textContent = "ยืนยัน";
            confirmButton.className = "confirm-btn";

            confirmButton.disabled =
                booking.status === "ยืนยันแล้ว";

            confirmButton.onclick = function () {
                updateStatus(booking.id, "ยืนยันแล้ว");
            };

            // ปุ่มยกเลิก
            const cancelButton = document.createElement("button");

            cancelButton.textContent = "ยกเลิก";
            cancelButton.className = "cancel-btn";

            cancelButton.onclick = function () {

                if (confirm("ต้องการยกเลิกการจองนี้หรือไม่?")) {
                    updateStatus(booking.id, "ยกเลิก");
                }

            };

            // ปุ่มลบ
            const deleteButton = document.createElement("button");

            deleteButton.textContent = "ลบ";
            deleteButton.className = "delete-btn";

            deleteButton.onclick = function () {
                deleteBooking(booking.id);
            };

            actions.appendChild(confirmButton);
            actions.appendChild(cancelButton);
            actions.appendChild(deleteButton);

            row.appendChild(actions);
            bookingList.appendChild(row);

        });
    }

    // เปลี่ยนสถานะการจองออนไลน์
    async function updateStatus(id, status) {

        const { data, error } = await supabaseClient
            .from("bookings")
            .update({ status: status })
            .eq("id", id)
            .select("id")
            .single();

        if (error || !data) {
            console.error(error);
            alert("ไม่สามารถเปลี่ยนสถานะได้");
            return;
        }

        await loadBookings();
    }

    // ลบรายการจองออนไลน์
    async function deleteBooking(id) {

        if (!confirm("ต้องการลบรายการนี้หรือไม่?")) {
            return;
        }

        const { data, error } = await supabaseClient
            .from("bookings")
            .delete()
            .eq("id", id)
            .select("id")
            .single();

        if (error || !data) {
            console.error(error);
            alert("ไม่สามารถลบรายการได้");
            return;
        }

        await loadBookings();
    }

    // ค้นหาลูกค้า
    searchInput.addEventListener("input", renderBookings);

    // โหลดข้อมูลครั้งแรก
    await loadBookings();

    // ตรวจสอบรายการจองใหม่ทุก 10 วินาที
    setInterval(loadBookings, 10000);

    console.log("PhotoHub Admin Online พร้อมใช้งาน");

});
