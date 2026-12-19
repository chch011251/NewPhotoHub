document.addEventListener("DOMContentLoaded", async function () {

    // โหลดข้อมูลช่างภาพ
    async function loadPhotographer() {

        const { data, error } = await supabaseClient
            .from("photographer")
            .select("*")
            .eq("id", 1)
            .single();

        if (error) {
            console.error("โหลดข้อมูลช่างภาพไม่สำเร็จ", error);
            return;
        }

        const image = document.getElementById("photographerImage");
        const name = document.getElementById("photographerName");
        const bio = document.getElementById("photographerBio");
        const specialties = document.getElementById("photographerSpecialties");
        const contact = document.getElementById("photographerContact");

        // รูปโปรไฟล์
        if (image && data.profile_image) {
            image.src = data.profile_image;
        }

        // ชื่อช่างภาพ
        if (name) {
            name.textContent = data.name;
        }

        // ประวัติช่างภาพ
        if (bio) {
            bio.textContent = data.bio || "";
        }

        // ช่องทางติดต่อ
        if (contact) {
            contact.textContent = data.contact || "";
        }

        // ความถนัดในการถ่ายภาพ
        if (specialties) {

            specialties.innerHTML = "";

            const items = (data.specialties || "").split(",");

            items.forEach(item => {

                if (!item.trim()) return;

                const span = document.createElement("span");

                span.textContent = item.trim();

                specialties.appendChild(span);

            });

        }

        console.log("โหลดข้อมูลช่างภาพสำเร็จ");

    }

    // โหลดภาพผลงาน
    async function loadPortfolio() {

        const gallery = document.getElementById("gallery");

        if (!gallery) {
            console.error("ไม่พบ gallery");
            return;
        }

        const { data, error } = await supabaseClient
            .from("portfolio")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            console.error("โหลดภาพไม่สำเร็จ", error);
            return;
        }

        data.forEach(photo => {

            const img = document.createElement("img");

            img.src = photo.image_url;
            img.alt = photo.title;
            img.title = photo.title;
            img.loading = "lazy";

            gallery.appendChild(img);

        });

        console.log("โหลดภาพผลงานสำเร็จ");

    }

    // เรียกใช้งานทั้งสองระบบ
    await Promise.all([
        loadPhotographer(),
        loadPortfolio()
    ]);

    console.log("PhotoHub พร้อมใช้งาน");

});