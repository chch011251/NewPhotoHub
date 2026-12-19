document.addEventListener("DOMContentLoaded", async function () {

    const form = document.getElementById("profileForm");
    const name = document.getElementById("name");
    const bio = document.getElementById("bio");
    const specialties = document.getElementById("specialties");
    const contact = document.getElementById("contact");
    const fileInput = document.getElementById("profileFile");
    const preview = document.getElementById("preview");
    const message = document.getElementById("message");
    const button = document.getElementById("saveButton");

    let profileId = null;
    let currentImage = "";
    let previewUrl = null;

    function showMessage(text, type) {
        message.textContent = text;
        message.className = type;
    }

    // ตรวจสอบการเข้าสู่ระบบ
    const { data: authData, error: authError } =
        await supabaseClient.auth.getUser();

    if (authError || !authData.user) {
        window.location.href = "login.html";
        return;
    }

    // ตรวจสอบสิทธิ์แอดมิน
    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_admin");

    if (adminError || isAdmin !== true) {
        showMessage("คุณไม่มีสิทธิ์แก้ไขข้อมูล", "error");
        return;
    }

    // โหลดข้อมูลช่างภาพ
    async function loadProfile() {

        const { data, error } = await supabaseClient
            .from("photographer")
            .select("*")
            .limit(2);

        if (error) {
            console.error(error);
            showMessage("โหลดข้อมูลไม่สำเร็จ", "error");
            return;
        }

        if (data.length !== 1) {
            showMessage(
                "กรุณาตรวจสอบว่ามีข้อมูลช่างภาพหนึ่งรายการในฐานข้อมูล",
                "error"
            );
            return;
        }

        const profile = data[0];

        profileId = profile.id;

        name.value = profile.name || "";
        bio.value = profile.bio || "";
        specialties.value = profile.specialties || "";
        contact.value = profile.contact || "";

        currentImage = profile.profile_image || "";

        if (currentImage) {
            preview.src = currentImage;
            preview.hidden = false;
        }

        button.disabled = false;
    }

    // ตรวจสอบไฟล์
    function validFile(file) {

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {
            showMessage("รองรับเฉพาะ JPG, PNG และ WEBP", "error");
            return false;
        }

        if (file.size > 5 * 1024 * 1024) {
            showMessage("รูปภาพต้องมีขนาดไม่เกิน 5 MB", "error");
            return false;
        }

        return true;
    }

    // แสดงตัวอย่างรูป
    fileInput.addEventListener("change", function () {

        const file = fileInput.files[0];

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
            previewUrl = null;
        }

        if (!file || !validFile(file)) {
            fileInput.value = "";
            preview.src = currentImage;
            preview.hidden = !currentImage;
            return;
        }

        previewUrl = URL.createObjectURL(file);
        preview.src = previewUrl;
        preview.hidden = false;

        showMessage("", "");
    });

    // บันทึกข้อมูล
    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        if (profileId === null || !name.value.trim()) {
            showMessage("กรุณาตรวจสอบข้อมูล", "error");
            return;
        }

        const file = fileInput.files[0];

        if (file && !validFile(file)) {
            return;
        }

        button.disabled = true;
        button.textContent = "กำลังบันทึก...";

        let uploadedPath = null;
        let imageUrl = currentImage;

        try {

            // อัปโหลดรูปใหม่
            if (file) {

                const extensions = {
                    "image/jpeg": "jpg",
                    "image/png": "png",
                    "image/webp": "webp"
                };

                const fileName =
                    "profiles/" + crypto.randomUUID() +
                    "." + extensions[file.type];

                const { error: uploadError } =
                    await supabaseClient.storage
                        .from("portfolio-images")
                        .upload(fileName, file);

                if (uploadError) {
                    throw uploadError;
                }

                uploadedPath = fileName;

                const { data } = supabaseClient.storage
                    .from("portfolio-images")
                    .getPublicUrl(fileName);

                imageUrl = data.publicUrl;
            }

            // อัปเดตฐานข้อมูล
            const { data, error } = await supabaseClient
                .from("photographer")
                .update({
                    name: name.value.trim(),
                    bio: bio.value.trim(),
                    specialties: specialties.value.trim(),
                    contact: contact.value.trim(),
                    profile_image: imageUrl
                })
                .eq("id", profileId)
                .select("id")
                .single();

            if (error || !data) {
                throw error || new Error("ไม่พบโปรไฟล์");
            }

            uploadedPath = null;
            currentImage = imageUrl;

            preview.src = currentImage;
            preview.hidden = !currentImage;
            fileInput.value = "";

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }

            showMessage(
                "บันทึกข้อมูลช่างภาพสำเร็จ!",
                "success"
            );

        } catch (error) {

            console.error(error);

            if (uploadedPath) {
                await supabaseClient.storage
                    .from("portfolio-images")
                    .remove([uploadedPath]);
            }

            showMessage(
                "บันทึกไม่สำเร็จ กรุณาตรวจสอบ Console",
                "error"
            );

        } finally {

            button.disabled = false;
            button.textContent = "บันทึกการเปลี่ยนแปลง";

        }

    });

    await loadProfile();

});