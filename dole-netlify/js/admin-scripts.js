/* =============================================================
   Free Learning Space — Admin Scripts (admin-scripts.js)
   Login, Project CRUD, Toast Notifications, Image Upload
   ============================================================= */

var adminToken = null;

// --- API Helpers ---
async function callGasApi(action, data) {
    if (!CONFIG.GAS_API_URL || CONFIG.GAS_API_URL === "YOUR_GAS_WEB_APP_URL_HERE") {
        throw new Error("GAS API URL is not configured. Please deploy GAS and set CONFIG.GAS_API_URL.");
    }

    var payload = Object.assign({ action: action }, data);

    var response = await fetch(CONFIG.GAS_API_URL, {
        method: "POST",
        body: JSON.stringify(payload),
        headers: { "Content-Type": "text/plain;charset=utf-8" }, // Apps script accepts plain text post better without CORS preflight
        mode: "cors"
    });

    return await response.json();
}

// --- Login ---
async function handleLogin(event) {
    event.preventDefault();

    var username = document.getElementById('login-username').value.trim();
    var password = document.getElementById('login-password').value;
    var btn = document.getElementById('login-btn');
    var errorEl = document.getElementById('login-error');

    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-spinner fa-spin" style="margin-right:6px;"></i>กำลังตรวจสอบ...';
    errorEl.classList.remove('show');

    try {
        var result = await callGasApi('verifyAdmin', { username: username, password: password });
        if (result.success) {
            adminToken = result.token;
            sessionStorage.setItem('adminToken', adminToken);
            showAdminDashboard();
        } else {
            errorEl.textContent = result.message || 'ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง';
            errorEl.classList.add('show');
            btn.disabled = false;
            btn.innerHTML = '<i class="fas fa-sign-in-alt" style="margin-right:6px;"></i>เข้าสู่ระบบ';
        }
    } catch (err) {
        console.error(err);
        errorEl.textContent = 'เกิดข้อผิดพลาดในการเชื่อมต่อเซิร์ฟเวอร์';
        errorEl.classList.add('show');
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-sign-in-alt" style="margin-right:6px;"></i>เข้าสู่ระบบ';
    }
}

// --- Logout ---
function handleLogout() {
    var token = adminToken || sessionStorage.getItem('adminToken');
    if (token) {
        callGasApi('adminLogout', { token: token }).catch(e => console.error(e));
    }
    adminToken = null;
    sessionStorage.removeItem('adminToken');
    document.getElementById('login-page').style.display = 'flex';
    document.getElementById('admin-wrapper').style.display = 'none';
    document.getElementById('login-username').value = '';
    document.getElementById('login-password').value = '';
}

// --- Show Admin Dashboard ---
function showAdminDashboard() {
    document.getElementById('login-page').style.display = 'none';
    document.getElementById('admin-wrapper').style.display = 'block';

    refreshAdminData();
}

// --- Refresh Admin Data ---
async function refreshAdminData() {
    try {
        await initFirebase();
        await Promise.all([loadProjects(), loadStats()]);
        updateAdminStats();
        renderProjectList();
    } catch (e) {
        console.error('Error refreshing admin data:', e);
    }
}

// --- Update Admin Stats ---
function updateAdminStats() {
    var totalEl = document.getElementById('admin-total');
    var viewsEl = document.getElementById('admin-views');
    var daysEl = document.getElementById('admin-days');

    if (totalEl) totalEl.textContent = projects.length;
    if (viewsEl) viewsEl.textContent = (websiteStats.totalViews || 0).toLocaleString();

    if (websiteStats.launchDate && daysEl) {
        var days = Math.ceil(Math.abs(new Date() - new Date(websiteStats.launchDate)) / (1000 * 60 * 60 * 24));
        daysEl.textContent = days;
    }
}

// --- Render Project List ---
function renderProjectList() {
    var content = document.getElementById('admin-content');
    var titleEl = document.getElementById('admin-card-title');
    var addBtn = document.getElementById('btn-add-project');

    if (titleEl) titleEl.textContent = 'จัดการผลงาน';
    if (addBtn) addBtn.style.display = '';

    if (projects.length === 0) {
        content.innerHTML = '<div class="empty-state"><i class="fas fa-folder-open"></i><p>ยังไม่มีผลงาน กดปุ่ม "เพิ่มผลงาน" เพื่อเริ่มต้น</p></div>';
        return;
    }

    var html = '';
    projects.forEach(function (p) {
        html += '<div class="project-item">' +
            '<img src="' + p.image + '" alt="' + p.title + '" class="project-item-img">' +
            '<div class="project-item-info">' +
            '<div class="project-item-title">' + p.title + '</div>' +
            '<div class="project-item-desc">' + (p.description || '') + '</div>' +
            '</div>' +
            '<div class="project-item-actions">' +
            '<button class="btn-icon btn-edit" onclick="showProjectForm(\'' + p.id + '\')" title="แก้ไข"><i class="fas fa-edit"></i></button>' +
            '<button class="btn-icon btn-delete" onclick="confirmDelete(\'' + p.id + '\')" title="ลบ"><i class="fas fa-trash"></i></button>' +
            '</div>' +
            '</div>';
    });

    content.innerHTML = html;
}

// --- Pic.in.th Image Upload ---
async function uploadImagePicInTh(inputEl) {
    if (!inputEl.files || inputEl.files.length === 0) return;

    var file = inputEl.files[0];
    var urlInput = document.getElementById('form-image');
    var statusEl = document.getElementById('upload-status');
    var API_KEY = CONFIG.PIC_IN_TH_API_KEY;

    if (!API_KEY || API_KEY === "YOUR_PIC_IN_TH_API_KEY_HERE") {
        alert("กรุณาตั้งค่า PIC_IN_TH_API_KEY ในไฟล์ config.js ก่อนทำการอัปโหลด");
        return;
    }

    statusEl.innerHTML = '<i class="fas fa-spinner fa-spin"></i> กำลังอัปโหลดรูปภาพผ่านตัวกลาง...';
    statusEl.style.color = '#d97706';

    var reader = new FileReader();
    reader.onload = async function (e) {
        var base64Data = e.target.result.split(',')[1]; // เอาแค่ข้อมูล base64 ไม่เอา header

        try {
            var data = await callGasApi('uploadImage', {
                apiKey: API_KEY,
                image: base64Data
            });

            if (data && data.success) {
                urlInput.value = data.image.url;
                statusEl.innerHTML = '<i class="fas fa-check-circle"></i> อัปโหลดสำเร็จ! URL พร้อมใช้งาน';
                statusEl.style.color = '#15803d';
                showToast("อัปโหลดรูปภาพเสร็จสิ้น", "success");
            } else {
                console.error("Upload error:", data);
                statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> เกิดข้อผิดพลาดจากเซิร์ฟเวอร์ฝากรูป';
                statusEl.style.color = '#dc2626';
                showToast("อัปโหลดรูปล้มเหลว", "error");
            }
        } catch (err) {
            console.error(err);
            statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> การเชื่อมต่อล้มเหลว';
            statusEl.style.color = '#dc2626';
            showToast("ข้อผิดพลาดเครือข่าย", "error");
        }
    };
    reader.onerror = function () {
        statusEl.innerHTML = '<i class="fas fa-exclamation-circle"></i> ไม่สามารถอ่านไฟล์ได้';
        statusEl.style.color = '#dc2626';
    };

    reader.readAsDataURL(file);
}

// --- Show Project Form ---
function showProjectForm(id) {
    var project = id ? projects.find(function (p) { return p.id === id; }) : {};
    var isEditing = !!id;

    var content = document.getElementById('admin-content');
    var titleEl = document.getElementById('admin-card-title');
    var addBtn = document.getElementById('btn-add-project');

    if (titleEl) titleEl.textContent = isEditing ? 'แก้ไขผลงาน' : 'เพิ่มผลงานใหม่';
    if (addBtn) addBtn.style.display = 'none';

    content.innerHTML = '<form class="admin-form" onsubmit="handleSaveProject(event, ' + (id ? '\'' + id + '\'' : 'null') + ')">' +
        '<div class="form-group">' +
        '<label class="form-label">ชื่อผลงาน *</label>' +
        '<input type="text" id="form-title" class="form-input" placeholder="เช่น สื่อการสอนวิทยาศาสตร์" value="' + (project.title || '') + '" required>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">คำอธิบายสั้น *</label>' +
        '<input type="text" id="form-desc" class="form-input" placeholder="คำอธิบายแบบย่อ 1-2 บรรทัด" value="' + (project.description || '') + '" required>' +
        '</div>' +
        '<div class="form-group" style="background:#f8fafc; padding:15px; border-radius:8px; border:1px dashed #cbd5e1;">' +
        '<label class="form-label"><i class="fas fa-image"></i> อัปโหลดรูปภาพผ่าน pic.in.th</label>' +
        '<input type="file" id="form-image-file" class="form-input" accept="image/*" onchange="uploadImagePicInTh(this)" style="padding: 10px; background: white; margin-bottom: 8px;">' +
        '<div id="upload-status" style="font-size:13px; font-weight:600;"></div>' +
        '<label class="form-label" style="margin-top:10px;">หรือใส่ URL รูปภาพเอง *</label>' +
        '<input type="url" id="form-image" class="form-input" placeholder="https://example.com/image.jpg" value="' + (project.image || '') + '" required>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">รายละเอียดเพิ่มเติม *</label>' +
        '<textarea id="form-details" class="form-input" rows="4" placeholder="รายละเอียดผลงาน..." required>' + (project.details || '') + '</textarea>' +
        '</div>' +
        '<div class="form-group">' +
        '<label class="form-label">ลิงก์ผลงาน *</label>' +
        '<input type="url" id="form-link" class="form-input" placeholder="https://example.com" value="' + (project.link || '') + '" required>' +
        '</div>' +
        '<div class="form-actions">' +
        '<button type="submit" class="btn-submit"><i class="fas fa-save" style="margin-right:6px;"></i>' + (isEditing ? 'บันทึกการแก้ไข' : 'เพิ่มผลงาน') + '</button>' +
        '<button type="button" class="btn-cancel" onclick="renderProjectList()">ยกเลิก</button>' +
        '</div>' +
        '</form>';
}

// --- Save Project ---
async function handleSaveProject(event, id) {
    event.preventDefault();

    var projectData = {
        title: document.getElementById('form-title').value.trim(),
        description: document.getElementById('form-desc').value.trim(),
        image: document.getElementById('form-image').value.trim(),
        details: document.getElementById('form-details').value.trim(),
        link: document.getElementById('form-link').value.trim()
    };

    var submitBtn = document.querySelector('.btn-submit');
    submitBtn.disabled = true;

    try {
        if (id) {
            await updateProject(id, projectData);
            var idx = projects.findIndex(function (p) { return p.id === id; });
            if (idx !== -1) projects[idx] = Object.assign({ id: id }, projectData);
            showToast('แก้ไขผลงานเรียบร้อยแล้ว!', 'success');
        } else {
            var newId = await saveProject(projectData);
            projects.unshift(Object.assign({ id: newId }, projectData));
            showToast('เพิ่มผลงานเรียบร้อยแล้ว!', 'success');
        }

        updateAdminStats();
        renderProjectList();
    } catch (e) {
        showToast('เกิดข้อผิดพลาด: ' + e.message, 'error');
        submitBtn.disabled = false;
    }
}

// --- Delete Project ---
function confirmDelete(id) {
    var project = projects.find(function (p) { return p.id === id; });
    if (!project) return;

    if (confirm('คุณแน่ใจหรือไม่ที่จะลบ "' + project.title + '"?')) {
        deleteProjectFromDB(id)
            .then(function () {
                projects = projects.filter(function (p) { return p.id !== id; });
                updateAdminStats();
                renderProjectList();
                showToast('ลบผลงานเรียบร้อยแล้ว!', 'success');
            })
            .catch(function (err) {
                showToast('เกิดข้อผิดพลาด: ' + err.message, 'error');
            });
    }
}

// --- Toast Notification ---
function showToast(message, type) {
    var toast = document.getElementById('toast');
    if (!toast) return;

    var icon = type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle';
    toast.className = 'toast ' + type;
    toast.innerHTML = '<i class="fas ' + icon + '"></i>' + message;

    setTimeout(function () { toast.classList.add('show'); }, 10);
    setTimeout(function () { toast.classList.remove('show'); }, 3000);
}

// --- Check existing session on page load ---
document.addEventListener('DOMContentLoaded', function () {
    var savedToken = sessionStorage.getItem('adminToken');
    if (savedToken) {
        callGasApi('verifySession', { token: savedToken })
            .then(res => {
                if (res && res.isValid) {
                    adminToken = savedToken;
                    showAdminDashboard();
                } else {
                    sessionStorage.removeItem('adminToken');
                }
            })
            .catch(() => {
                sessionStorage.removeItem('adminToken');
            });
    }
});

// Expose globally
window.handleLogin = handleLogin;
window.handleLogout = handleLogout;
window.showProjectForm = showProjectForm;
window.handleSaveProject = handleSaveProject;
window.confirmDelete = confirmDelete;
window.renderProjectList = renderProjectList;
window.uploadImagePicInTh = uploadImagePicInTh;
