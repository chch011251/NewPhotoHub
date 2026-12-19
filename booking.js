
document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("bookingForm");
    const message = document.getElementById("message");
    const dateInput = document.getElementById("date");
    const button = form.querySelector('button[type="submit"]');

    const now = new Date();

    const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
    ].join("-");

    dateInput.min = today;

    function showMessage(text, type) {
        message.textContent = text;
        message.className = type;
    }

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const name = document.getElementById("name").value.trim();
        const phone = document.getElementById("phone").value.trim();
        const type = document.getElementById("type").value;
        const date = dateInput.value;
        const time = document.getElementById("time").value;
        const details = document.getElementById("details").value.trim();

        if (!name || !phone || !type || !date || !time) {
            showMessage("กรุณากรอกข้อมูลให้ครบถ้วน", "error");
            return;
        }

        if (!/^[0-9]{9,10}$/.test(phone)) {
            showMessage("กรุณากรอกเบอร์โทรศัพท์ให้ถูกต้อง", "error");
            return;
        }

        if (date < today) {
            showMessage("ไม่สามารถจองย้อนหลังได้", "error");
            return;
        }

        button.disabled = true;
        button.textContent = "กำลังส่งคำขอจอง...";

        try {

            const { error } = await supabaseClient
                .from("bookings")
                .insert({
                    name: name,
                    phone: phone,
                    type: type,
                    date: date,
                    time: time,
                    details: details,
                    status: "รอยืนยัน"
                });

            if (error) {

                if (error.code === "23505") {
                    showMessage(
                        "เวลานี้มีผู้จองแล้ว กรุณาเลือกเวลาใหม่",
                        "error"
                    );
                } else {
                    console.error(error);
                    showMessage(
                        "จองคิวไม่สำเร็จ กรุณาลองใหม่",
                        "error"
                    );
                }

                return;
            }

            showMessage(
                "จองคิวสำเร็จ! กรุณารอแอดมินยืนยัน",
                "success"
            );

            form.reset();
            dateInput.min = today;

        } catch (error) {

            console.error(error);

            showMessage(
                "เกิดข้อผิดพลาดในการเชื่อมต่อ",
                "error"
            );

        } finally {

            button.disabled = false;
            button.textContent = "ยืนยันการจองคิว";

        }

    });

    console.log("ระบบจองคิวออนไลน์พร้อมใช้งาน");

});
