/**
 * =============================================================
 * Free Learning Space — Server-Side (code.gs)
 * =============================================================
 * ฟังก์ชันฝั่ง Server สำหรับจัดการ routing, authentication,
 * และ Firebase configuration อย่างปลอดภัย
 * =============================================================
 */

/**
 * ฟังก์ชันหลักที่ให้บริการหน้าเว็บ
 * - URL ปกติ → แสดง index.html (หน้าสาธารณะ)
 * - URL?page=admin → แสดง admin.html (หน้า Admin ลับ)
 */
function doGet(e) {
  var page = e.parameter.page;
  
  if (page === 'admin') {
    return HtmlService.createTemplateFromFile('admin').evaluate()
        .setTitle('Admin — Free Learning Space')
        .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
        .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
  }
  
  return HtmlService.createTemplateFromFile('index').evaluate()
      .setTitle('Free Learning Space — Wattanapong T.')
      .addMetaTag('viewport', 'width=device-width, initial-scale=1.0')
      .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/**
 * รวมโค้ด HTML/CSS/JS จากไฟล์อื่น เพื่อ include ใน template
 * @param {string} filename ชื่อไฟล์ เช่น 'styles', 'scripts'
 * @returns {string} HTML content
 */
function include(filename) {
  return HtmlService.createHtmlOutputFromFile(filename).getContent();
}

// =============================================================
// Firebase Configuration (Secure — Server-side only)
// =============================================================

/**
 * ดึง Firebase config จาก Script Properties
 * ข้อมูล API Key จะไม่ถูกเปิดเผยใน source code ฝั่ง client
 * @returns {Object} Firebase configuration object
 */
function getFirebaseConfig() {
  var props = PropertiesService.getScriptProperties();
  return {
    apiKey: props.getProperty('FIREBASE_API_KEY'),
    authDomain: props.getProperty('FIREBASE_AUTH_DOMAIN'),
    databaseURL: props.getProperty('FIREBASE_DATABASE_URL'),
    projectId: props.getProperty('FIREBASE_PROJECT_ID'),
    storageBucket: props.getProperty('FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: props.getProperty('FIREBASE_MESSAGING_SENDER_ID'),
    appId: props.getProperty('FIREBASE_APP_ID'),
    measurementId: props.getProperty('FIREBASE_MEASUREMENT_ID')
  };
}

// =============================================================
// Admin Authentication (Secure — Server-side verification)
// =============================================================

/**
 * ตรวจสอบข้อมูลเข้าสู่ระบบ Admin
 * เปรียบเทียบ username/password กับค่าใน Script Properties
 * @param {string} username
 * @param {string} password
 * @returns {Object} { success: boolean, message: string, token: string }
 */
function verifyAdmin(username, password) {
  var props = PropertiesService.getScriptProperties();
  var adminUser = props.getProperty('ADMIN_USERNAME') || 'admin';
  var adminPass = props.getProperty('ADMIN_PASSWORD') || 'iydgTvot19';
  
  if (username === adminUser && password === adminPass) {
    // สร้าง session token แบบง่าย
    var token = Utilities.getUuid();
    var cache = CacheService.getScriptCache();
    cache.put('admin_session_' + token, 'active', 3600); // หมดอายุ 1 ชั่วโมง
    
    return {
      success: true,
      message: 'เข้าสู่ระบบสำเร็จ',
      token: token
    };
  }
  
  return {
    success: false,
    message: 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง',
    token: null
  };
}

/**
 * ตรวจสอบว่า session token ยังใช้งานได้อยู่
 * @param {string} token
 * @returns {boolean}
 */
function verifySession(token) {
  if (!token) return false;
  var cache = CacheService.getScriptCache();
  return cache.get('admin_session_' + token) === 'active';
}

/**
 * ออกจากระบบ — ลบ session token
 * @param {string} token
 */
function adminLogout(token) {
  if (token) {
    var cache = CacheService.getScriptCache();
    cache.remove('admin_session_' + token);
  }
  return { success: true };
}
