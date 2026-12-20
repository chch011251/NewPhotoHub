document.addEventListener("DOMContentLoaded", async function () {

    const form = document.getElementById("uploadForm");
    const photoTitle = document.getElementById("photoTitle");
    const photoDescription = document.getElementById("photoDescription");
    const photoFile = document.getElementById("photoFile");
    const preview = document.getElementById("preview");
    const message = document.getElementById("message");
    const portfolioList = document.getElementById("portfolioList");
    const emptyMessage = document.getElementById("emptyMessage");
    const uploadButton = document.getElementById("uploadButton");

    const BUCKET = "portfolio-images";
    const ADMIN_ID = "e7b84293-3652-40d0-a776-1a6b90524292";

    let previewUrl = null;

    function showMessage(text, success = true) {
        message.textContent = text;
        message.style.color = success ? "#4ade80" : "#f87171";
    }

   
// ตรวจสอบบัญชีแอดมิน
const { data: { user }, error: authError } =
    await supabaseClient.auth.getUser();

if (authError || !user) {
    window.location.replace("login.html");
    return;
}

// ตรวจสอบสิทธิ์จาก Supabase
const { data: isAdmin, error: adminError } =
    await supabaseClient.rpc("is_admin");

if (adminError || isAdmin !== true) {
    console.error("ตรวจสอบสิทธิ์ไม่สำเร็จ", adminError);
    alert("บัญชีนี้ไม่มีสิทธิ์แอดมิน");
    window.location.replace("login.html");
    return;
}


    // ตรวจสอบไฟล์ภาพ
    function validateFile(file) {

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!file || !allowedTypes.includes(file.type)) {
            showMessage("กรุณาเลือกไฟล์ JPG, PNG หรือ WEBP", false);
            return false;
        }

        if (file.size > 5 * 1024 * 1024) {
            showMessage("รูปภาพต้องมีขนาดไม่เกิน 5 MB", false);
            return false;
        }

        return true;
    }

    // แสดงตัวอย่างภาพ
    photoFile.addEventListener("change", function () {

        const file = photoFile.files[0];

        if (previewUrl) {
            URL.revokeObjectURL(previewUrl);
        }

        preview.hidden = true;

        if (!file || !validateFile(file)) {
            photoFile.value = "";
            return;
        }

        previewUrl = URL.createObjectURL(file);

        preview.src = previewUrl;
        preview.hidden = false;
        preview.style.maxWidth = "100%";
        preview.style.maxHeight = "300px";

        showMessage("");
    });

    // อัปโหลดภาพ
    form.addEventListener("submit", async function (event) {

        event.preventDefault();

        const file = photoFile.files[0];
        const title = photoTitle.value.trim();
        const description = photoDescription.value.trim();

        if (!title || !validateFile(file)) {
            return;
        }

        uploadButton.disabled = true;
        uploadButton.textContent = "กำลังอัปโหลด...";

        let uploadedPath = null;
        let saved = false;

        try {

            const extensions = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp"
            };

            const fileName =
                crypto.randomUUID() + "." + extensions[file.type];

            const { error: uploadError } =
                await supabaseClient.storage
                    .from(BUCKET)
                    .upload(fileName, file, {
                        contentType: file.type,
                        upsert: false
                    });

            if (uploadError) throw uploadError;

            uploadedPath = fileName;

            const { data } = supabaseClient.storage
                .from(BUCKET)
                .getPublicUrl(fileName);

            const { error: insertError } =
                await supabaseClient
                    .from("portfolio")
                    .insert({
                        title: title,
                        description: description,
                        image_url: data.publicUrl
                    });

            if (insertError) throw insertError;

            saved = true;

            form.reset();
            preview.hidden = true;

            if (previewUrl) {
                URL.revokeObjectURL(previewUrl);
                previewUrl = null;
            }

            showMessage("อัปโหลดภาพผลงานสำเร็จ!");

            await loadPortfolio();

        } catch (error) {

            if (uploadedPath && !saved) {
                await supabaseClient.storage
                    .from(BUCKET)
                    .remove([uploadedPath]);
            }

            console.error(error);
            showMessage("เกิดข้อผิดพลาด: " + error.message, false);

        } finally {

            uploadButton.disabled = false;
            uploadButton.textContent = "อัปโหลดภาพผลงาน";

        }
    });

    // โหลดภาพผลงานทั้งหมด
    async function loadPortfolio() {

        const { data, error } = await supabaseClient
            .from("portfolio")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            showMessage(error.message, false);
            return;
        }

        portfolioList.innerHTML = "";

        emptyMessage.style.display =
            data.length === 0 ? "block" : "none";

        data.forEach(photo => {

            const card = document.createElement("div");
            card.className = "portfolio-card";

            const img = document.createElement("img");
            img.src = photo.image_url;
            img.alt = photo.title;
            img.loading = "lazy";
            img.style.maxWidth = "100%";

            const title = document.createElement("h3");
            title.textContent = photo.title;

            const description = document.createElement("p");
            description.textContent = photo.description || "";

            const editButton = document.createElement("button");
            editButton.textContent = "แก้ไข";
            editButton.onclick = () => editPhoto(photo);

            const deleteButton = document.createElement("button");
            deleteButton.textContent = "ลบภาพ";
            deleteButton.onclick = () => deletePhoto(photo);

            card.append(
                img,
                title,
                description,
                editButton,
                deleteButton
            );

            portfolioList.appendChild(card);
        });
    }

    
// ระบบแก้ไขและเปลี่ยนรูปภาพ
const editSection = document.getElementById("editSection");
const editForm = document.getElementById("editForm");
const editTitle = document.getElementById("editTitle");
const editDescription = document.getElementById("editDescription");
const editFile = document.getElementById("editFile");
const currentPhoto = document.getElementById("currentPhoto");
const editPreview = document.getElementById("editPreview");
const saveEditButton = document.getElementById("saveEditButton");
const cancelEditButton = document.getElementById("cancelEditButton");
const editMessage = document.getElementById("editMessage");

let selectedPhoto = null;
let editPreviewUrl = null;

function showEditMessage(text, success = true) {
    editMessage.textContent = text;
    editMessage.style.color = success ? "#4ade80" : "#f87171";
}

function clearEditPreview() {
    if (editPreviewUrl) {
        URL.revokeObjectURL(editPreviewUrl);
        editPreviewUrl = null;
    }

    editPreview.hidden = true;
    editPreview.removeAttribute("src");
}

// เปิดฟอร์มแก้ไข
function editPhoto(photo) {

    selectedPhoto = photo;

    editForm.reset();
    clearEditPreview();

    document.getElementById("editPhotoId").value = photo.id;

    editTitle.value = photo.title;
    editDescription.value = photo.description || "";
    currentPhoto.src = photo.image_url;

    showEditMessage("");

    editSection.hidden = false;

    editSection.scrollIntoView({
        behavior: "smooth"
    });
}

// แสดงตัวอย่างรูปใหม่
editFile.addEventListener("change", function () {

    clearEditPreview();

    const file = editFile.files[0];

    if (!file) return;

    if (!validateFile(file)) {
        editFile.value = "";
        showEditMessage(
            "กรุณาเลือก JPG, PNG หรือ WEBP ไม่เกิน 5 MB",
            false
        );
        return;
    }

    editPreviewUrl = URL.createObjectURL(file);
    editPreview.src = editPreviewUrl;
    editPreview.hidden = false;

    showEditMessage("");
});

// ปิดฟอร์มแก้ไข
function closeEditForm() {

    editForm.reset();
    clearEditPreview();

    editSection.hidden = true;
    selectedPhoto = null;

    showEditMessage("");
}

// ยกเลิกการแก้ไข
cancelEditButton.addEventListener("click", closeEditForm);

// บันทึกการแก้ไข
editForm.addEventListener("submit", async function (event) {

    event.preventDefault();

    if (!selectedPhoto) return;

    const photo = selectedPhoto;
    const title = editTitle.value.trim();
    const description = editDescription.value.trim();
    const file = editFile.files[0];

    if (!title) {
        showEditMessage("กรุณากรอกชื่อผลงาน", false);
        return;
    }

    if (file && !validateFile(file)) {
        showEditMessage("ไฟล์ภาพไม่ถูกต้อง", false);
        return;
    }

    saveEditButton.disabled = true;
    cancelEditButton.disabled = true;
    saveEditButton.textContent = "กำลังบันทึก...";

    let newPath = null;
    let saved = false;
    let imageUrl = photo.image_url;

    try {

        // อัปโหลดรูปใหม่ถ้ามี
        if (file) {

            const extensions = {
                "image/jpeg": "jpg",
                "image/png": "png",
                "image/webp": "webp"
            };

            const fileName =
                crypto.randomUUID() + "." + extensions[file.type];

            const { error: uploadError } =
                await supabaseClient.storage
                    .from(BUCKET)
                    .upload(fileName, file, {
                        contentType: file.type,
                        upsert: false
                    });

            if (uploadError) throw uploadError;

            newPath = fileName;

            const { data } = supabaseClient.storage
                .from(BUCKET)
                .getPublicUrl(fileName);

            imageUrl = data.publicUrl;
        }

        // อัปเดตข้อมูลในฐานข้อมูล
        const { error: updateError } =
            await supabaseClient
                .from("portfolio")
                .update({
                    title: title,
                    description: description,
                    image_url: imageUrl
                })
                .eq("id", photo.id)
                .select("id")
                .single();

        if (updateError) throw updateError;

        saved = true;

        closeEditForm();

        showMessage("แก้ไขภาพผลงานสำเร็จ!");

        await loadPortfolio();

    } catch (error) {

        if (newPath && !saved) {
            await supabaseClient.storage
                .from(BUCKET)
                .remove([newPath]);
        }

        console.error(error);

        showEditMessage(
            "เกิดข้อผิดพลาด: " + error.message,
            false
        );

    } finally {

        saveEditButton.disabled = false;
        cancelEditButton.disabled = false;
        saveEditButton.textContent = "บันทึกการแก้ไข";

    }
});


    // ลบภาพผลงาน
    async function deletePhoto(photo) {

        if (!confirm("ต้องการลบภาพผลงานนี้หรือไม่?")) {
            return;
        }

        const { error } = await supabaseClient
            .from("portfolio")
            .delete()
            .eq("id", photo.id);

        if (error) {
            showMessage(error.message, false);
            return;
        }

        const prefix =
            SUPABASE_URL + "/storage/v1/object/public/" + BUCKET + "/";

        if (photo.image_url.startsWith(prefix)) {

            const path = decodeURIComponent(
                photo.image_url.slice(prefix.length)
            );

            const { error: storageError } =
                await supabaseClient.storage
                    .from(BUCKET)
                    .remove([path]);

            if (storageError) {
                showMessage(
                    "ลบรายการแล้ว แต่ลบไฟล์ใน Storage ไม่สำเร็จ",
                    false
                );

                await loadPortfolio();
                return;
            }
        }

        showMessage("ลบภาพผลงานสำเร็จ");
        await loadPortfolio();
    }

    await loadPortfolio();

    console.log("PhotoHub Portfolio Admin พร้อมใช้งาน");

});