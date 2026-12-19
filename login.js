
document.addEventListener("DOMContentLoaded", function () {

    const form = document.getElementById("loginForm");
    const message = document.getElementById("message");
    const button = form.querySelector("button");

    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const email =
            document.getElementById("email").value.trim();

        const password =
            document.getElementById("password").value;

        button.disabled = true;
        button.textContent = "กำลังเข้าสู่ระบบ...";

        message.textContent = "";

        try {

            const { data, error } = await supabaseClient.auth
                .signInWithPassword({
                    email: email,
                    password: password
                });

            if (error) {

                console.error(error);

                message.textContent =
                    "เข้าสู่ระบบไม่สำเร็จ กรุณาตรวจสอบอีเมลและรหัสผ่าน";

                message.className = "error";

                return;
            }

            message.textContent = "เข้าสู่ระบบสำเร็จ";
            message.className = "success";

            window.location.href = "admin.html";

        } catch (error) {

            console.error(error);

            message.textContent = "เกิดข้อผิดพลาดในการเชื่อมต่อ";
            message.className = "error";

        } finally {

            button.disabled = false;
            button.textContent = "เข้าสู่ระบบ";

        }

    });

});
