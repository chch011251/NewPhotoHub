
const SUPABASE_URL =
    "https://fgcdradxcqdakbsceuxi.supabase.co";

const SUPABASE_KEY =
    "sb_publishable_Ikl_Sn2h-KQNLJV6uFcgwQ_KResvmrq";

const supabaseClient = window.supabase.createClient(
    SUPABASE_URL,
    SUPABASE_KEY
);

console.log("Supabase Client พร้อมใช้งาน");
supabaseClient
    .from("portfolio")
    .select("id")
    .limit(1)
    .then(result => {
        console.log("ผลทดสอบฐานข้อมูล:", result);
    });