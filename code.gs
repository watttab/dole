/**
 * =============================================================
 * Free Learning Space — Server-Side API (code.gs)
 * =============================================================
 * ฟังก์ชันฝั่ง Server (REST API) สำหรับ Netlify Frontend
 * =============================================================
 */

function doPost(e) {
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  
  if (!e || !e.postData || !e.postData.contents) {
    return output.setContent(JSON.stringify({ success: false, message: 'No payload' }));
  }
  
  try {
    var payload = JSON.parse(e.postData.contents);
    var action = payload.action;
    
    if (action === 'verifyAdmin') {
      var res = verifyAdmin(payload.username, payload.password);
      return output.setContent(JSON.stringify(res));
    }
    
    if (action === 'verifySession') {
      var res = { isValid: verifySession(payload.token) };
      return output.setContent(JSON.stringify(res));
    }
    
    if (action === 'adminLogout') {
      var res = adminLogout(payload.token);
      return output.setContent(JSON.stringify(res));
    }
    
    if (action === 'uploadImage') {
      // Proxy request to pic.in.th to bypass browser CORS
      var formData = {
        'key': payload.apiKey,
        'source': payload.image,
        'format': 'json'
      };
      
      var options = {
        'method': 'post',
        'payload': formData,
        'muteHttpExceptions': true
      };
      
      var res = UrlFetchApp.fetch('https://pic.in.th/api/1/upload', options);
      return output.setContent(res.getContentText());
    }
    
    return output.setContent(JSON.stringify({ success: false, message: 'Unknown action' }));
  } catch (err) {
    return output.setContent(JSON.stringify({ success: false, message: err.message }));
  }
}

function doGet(e) {
  var action = e.parameter.action;
  
  var output = ContentService.createTextOutput();
  output.setMimeType(ContentService.MimeType.JSON);
  
  if (action === 'getConfig') {
    var res = getFirebaseConfig();
    return output.setContent(JSON.stringify(res));
  }
  
  // Return fallback for direct URL access
  return output.setContent(JSON.stringify({ success: false, message: "Use POST for actions or provide valid GET action." }));
}

// =============================================================
// Firebase Configuration (Secure)
// =============================================================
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
// Admin Authentication (Secure)
// =============================================================
function verifyAdmin(username, password) {
  var props = PropertiesService.getScriptProperties();
  var adminUser = props.getProperty('ADMIN_USERNAME') || 'admin';
  var adminPass = props.getProperty('ADMIN_PASSWORD') || 'iydgTvot19';
  
  if (username === adminUser && password === adminPass) {
    var token = Utilities.getUuid();
    var cache = CacheService.getScriptCache();
    cache.put('admin_session_' + token, 'active', 3600);
    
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

function verifySession(token) {
  if (!token) return false;
  var cache = CacheService.getScriptCache();
  return cache.get('admin_session_' + token) === 'active';
}

function adminLogout(token) {
  if (token) {
    var cache = CacheService.getScriptCache();
    cache.remove('admin_session_' + token);
  }
  return { success: true };
}
