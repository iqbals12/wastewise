// ================================
// BANK SAMPAH PARTNER DATABASE (JEPARA KOTA)
// ================================
const bankSampahList = {
    jepara_pusat: {
        id: 'jepara_pusat',
        name: '🍀 Bank Sampah Jepara Bersih (Pusat Kota)',
        lat: -6.5897,
        lng: 110.6681,
        address: 'Jl. Pemuda No. 5, Panggang, Jepara',
        hours: 'Senin & Rabu (07:30 - 12:00 WIB)',
        days: [1, 3], // Senin, Rabu
        daysText: 'Senin & Rabu',
        phone: '0812-2900-1234'
    },
    jepara_bangsri: {
        id: 'jepara_bangsri',
        name: '🌿 Bank Sampah Maju Lestari (Bangsri)',
        lat: -6.5270,
        lng: 110.7020,
        address: 'Jl. Raya Bangsri No. 12, Bangsri, Jepara',
        hours: 'Selasa & Sabtu (08:00 - 13:00 WIB)',
        days: [2, 6], // Selasa, Sabtu
        daysText: 'Selasa & Sabtu',
        phone: '0821-3344-5566'
    },
    jepara_tahunan: {
        id: 'jepara_tahunan',
        name: '♻️ Bank Sampah Peduli Lingkungan (Tahunan)',
        lat: -6.6090,
        lng: 110.6500,
        address: 'Jl. Kartini No. 22, Tahunan, Jepara',
        hours: 'Setiap Hari (08:00 - 15:00 WIB)',
        days: [0, 1, 2, 3, 4, 5, 6], // Setiap hari
        daysText: 'Setiap Hari',
        phone: '0857-7788-9900'
    }
};


// ================================
// STATE MANAGEMENT
// ================================
const appState = {
    currentUser: null, // User object: { name, email, username }
    users: [], // Array of user objects: { name, email, username, password }
    currentPage: 'beranda',
    points: 0,
    schedules: [],
    notifications: [],
    vouchers: [],
    totalWasteCollected: 0,
    lastLoginDate: null
};

// ================================
// INITIALIZATION
// ================================
document.addEventListener('DOMContentLoaded', () => {
    console.log('WasteWise: Initializing...');
    try {
        loadData();

        // Failsafe: Hide splash after 5 seconds even if something hangs
        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            if (splash && splash.style.display !== 'none') {
                console.warn('WasteWise: Splash screen failsafe triggered.');
                splash.style.display = 'none';
                if (!appState.currentUser) {
                    document.getElementById('auth-screen').style.display = 'flex';
                } else {
                    document.getElementById('app').style.display = 'block';
                }
            }
        }, 5000);

        setTimeout(() => {
            const splash = document.getElementById('splash-screen');
            if (splash) splash.style.display = 'none';

            if (!appState.currentUser) {
                document.getElementById('auth-screen').style.display = 'flex';
            } else {
                document.getElementById('app').style.display = 'block';
                updateUI();

                // Welcome notification for new users
                if (appState.notifications.length === 0) {
                    addNotification(
                        'Selamat Datang kembali! 👋',
                        `Halo ${appState.currentUser.name}, mari lanjutkan memilah sampah hari ini!`,
                        'success'
                    );
                }
            }

            // Initial Waste Bank setup
            updateSelectedBankSampah();
            setupScheduleConstraints();
        }, 2500);

        setupEventListeners();
        console.log('WasteWise: Initialization Complete.');
    } catch (e) {
        console.error('WasteWise: Fatal error during initialization:', e);
        // Emergency show auth screen so app isn't stuck on splash
        const splash = document.getElementById('splash-screen');
        if (splash) splash.style.display = 'none';
        document.getElementById('auth-screen').style.display = 'flex';
    }
});

// ================================
// DATA PERSISTENCE
// ================================
function loadData() {
    try {
        // 1. Load global users list
        const savedUsers = localStorage.getItem('wastewise_users');
        if (savedUsers) appState.users = JSON.parse(savedUsers);

        // 2. Load current session if not already in memory
        if (!appState.currentUser) {
            const savedSession = localStorage.getItem('wastewise_session');
            if (savedSession) {
                appState.currentUser = JSON.parse(savedSession);
            }
        }

        // 3. Load user-specific data if we have a user
        if (appState.currentUser) {
            loadUserData(appState.currentUser.username);
        }
    } catch (e) {
        console.error('Error loading data:', e);
    }
}

function loadUserData(username) {
    try {
        const userData = localStorage.getItem(`wastewise_data_${username}`);
        if (userData) {
            const parsed = JSON.parse(userData);
            appState.points = parsed.points || 0;
            appState.schedules = parsed.schedules || [];
            appState.notifications = parsed.notifications || [];
            appState.vouchers = parsed.vouchers || [];
            appState.totalWasteCollected = parsed.totalWasteCollected || 0;
            appState.lastLoginDate = parsed.lastLoginDate || null;
        } else {
            // Reset to defaults for new login if no data exists
            appState.points = 0;
            appState.schedules = [];
            appState.notifications = [];
            appState.vouchers = [];
            appState.totalWasteCollected = 0;
        }
    } catch (e) {
        console.error('Error loading user data:', e);
    }
}

function saveData() {
    try {
        console.log('WasteWise: Saving data...', { user: appState.currentUser?.username });
        // 1. Save global users list
        localStorage.setItem('wastewise_users', JSON.stringify(appState.users));

        // 2. Save current session
        if (appState.currentUser) {
            localStorage.setItem('wastewise_session', JSON.stringify(appState.currentUser));

            // 3. Save user-specific data
            const userData = {
                points: appState.points,
                schedules: appState.schedules,
                notifications: appState.notifications,
                vouchers: appState.vouchers,
                totalWasteCollected: appState.totalWasteCollected,
                lastLoginDate: appState.lastLoginDate
            };
            localStorage.setItem(`wastewise_data_${appState.currentUser.username}`, JSON.stringify(userData));
        } else {
            localStorage.removeItem('wastewise_session');
        }

        updateUI();
    } catch (e) {
        console.error('Error saving data:', e);
    }
}

// ================================
// EVENT LISTENERS
// ================================
function setupEventListeners() {
    // Auth Forms Toggles
    const showRegister = document.getElementById('show-register');
    const showLogin = document.getElementById('show-login');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authSubtitle = document.getElementById('auth-subtitle');

    if (showRegister) {
        showRegister.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('WasteWise: Switching to Register form');
            switchToRegister();
        });
    }

    if (showLogin) {
        showLogin.addEventListener('click', (e) => {
            e.preventDefault();
            console.log('WasteWise: Switching to Login form');
            switchToLogin();
        });
    }

    // Auth Form Submits
    if (loginForm) loginForm.addEventListener('submit', (e) => {
        console.log('WasteWise: Login form submitted');
        handleLogin(e);
    });
    if (registerForm) registerForm.addEventListener('submit', (e) => {
        console.log('WasteWise: Register form submitted');
        handleRegister(e);
    });

    // Hamburger Menu
    const hamburgerBtn = document.querySelector('.mobile-only-btn');
    if (hamburgerBtn) hamburgerBtn.addEventListener('click', openSidebar);

    const closeSidebarBtn = document.getElementById('close-sidebar');
    if (closeSidebarBtn) closeSidebarBtn.addEventListener('click', closeSidebar);

    const sidebarOverlay = document.getElementById('sidebar-overlay');
    if (sidebarOverlay) sidebarOverlay.addEventListener('click', closeSidebar);

    // Schedule form
    const scheduleForm = document.getElementById('schedule-form');
    if (scheduleForm) {
        scheduleForm.addEventListener('submit', handleScheduleSubmit);
    }

    // Bank Sampah Selection Change
    const bankSelect = document.getElementById('bank-sampah-select');
    if (bankSelect) {
        bankSelect.addEventListener('change', () => {
            updateSelectedBankSampah();
            setupScheduleConstraints();
            // Move map marker to selected Bank Sampah
            updateMapBankSampahMarker();
        });
    }

    // Delivery Method Card Selection
    const methodCards = document.querySelectorAll('.method-option-card');
    methodCards.forEach(card => {
        card.addEventListener('click', () => {
            methodCards.forEach(c => c.classList.remove('active'));
            card.classList.add('active');
            const radioInput = card.querySelector('input[type="radio"]');
            if (radioInput) {
                radioInput.checked = true;
                // Dispatch change event to update form texts
                const event = new Event('change');
                radioInput.dispatchEvent(event);
            }
        });
    });

    // Delivery Method Radio Input Change
    const deliveryRadios = document.querySelectorAll('input[name="delivery-method"]');
    deliveryRadios.forEach(radio => {
        radio.addEventListener('change', (e) => {
            updateDeliveryMethodLabels(e.target.value);
            setupScheduleConstraints();
        });
    });

    // Guide tabs
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            switchTab(tab);
        });
    });
}

function openSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) {
        sidebar.style.right = '0';
        overlay.style.display = 'block';
        setTimeout(() => overlay.style.opacity = '1', 10);
    }
}

function closeSidebar() {
    const sidebar = document.getElementById('sidebar');
    const overlay = document.getElementById('sidebar-overlay');
    if (sidebar && overlay) {
        sidebar.style.right = '-280px';
        overlay.style.opacity = '0';
        setTimeout(() => overlay.style.display = 'none', 300);
    }
}

function updateSelectedBankSampah() {
    const bankSelect = document.getElementById('bank-sampah-select');
    const infoCard = document.getElementById('bank-sampah-info-card');
    if (!bankSelect || !infoCard) return;

    const selectedKey = bankSelect.value;
    const bank = bankSampahList[selectedKey];
    if (!bank) return;

    infoCard.innerHTML = `
        <div class="bs-info-wrapper">
            <div class="bs-info-address">📍 <strong>Alamat:</strong> ${bank.address}</div>
            <div class="bs-info-hours">⏰ <strong>Operasional:</strong> ${bank.hours}</div>
            <div class="bs-info-phone">📞 <strong>Kontak WA:</strong> <a href="https://wa.me/${bank.phone.replace(/[^0-9]/g, '')}" target="_blank" style="color: var(--primary); font-weight: 600; text-decoration: underline;">${bank.phone}</a></div>
        </div>
    `;
}

function updateDeliveryMethodLabels(method) {
    const dateInputLabel = document.getElementById('date-input-label');
    const mapLabel = document.getElementById('map-label');
    const mapHint = document.getElementById('map-hint');
    const addressLabel = document.getElementById('address-label');
    const addressInput = document.getElementById('address');
    const btnSubmit = document.getElementById('btn-submit-schedule');

    if (method === 'dropoff') {
        if (dateInputLabel) dateInputLabel.textContent = "Tanggal Penyetoran (Sesuai Operasional)";
        if (mapLabel) mapLabel.textContent = "Lokasi Keberangkatan Anda (Peta)";
        if (mapHint) mapHint.innerHTML = "👇 Geser pin merah ke lokasi Anda agar Bank Sampah bisa mendata area asal penyetor";
        if (addressLabel) addressLabel.textContent = "Detail Alamat Anda";
        if (addressInput) addressInput.placeholder = "Contoh: Jln. Mawar No. 4, RT 02/05...";
        if (btnSubmit) btnSubmit.innerHTML = "<span>📅</span> Buat Jadwal Penyetoran Mandiri";
    } else {
        if (dateInputLabel) dateInputLabel.textContent = "Tanggal Penjemputan";
        if (mapLabel) mapLabel.textContent = "Titik Penjemputan (Peta)";
        if (mapHint) mapHint.innerHTML = "👇 Geser pin merah ke lokasi penjemputan";
        if (addressLabel) addressLabel.textContent = "Detail Alamat & Patokan";
        if (addressInput) addressInput.placeholder = "Contoh: Rumah Pagar Hitam, Samping Warung...";
        if (btnSubmit) btnSubmit.innerHTML = "<span>📅</span> Buat Jadwal Penjemputan";
    }
}

function setupScheduleConstraints() {
    const dateInput = document.getElementById('pickup-date');
    const bankSelect = document.getElementById('bank-sampah-select');
    const dateHint = document.getElementById('date-hint');

    if (!dateInput || !bankSelect) return;

    // Set minimal date hari ini
    const today = new Date().toISOString().split('T')[0];
    dateInput.setAttribute('min', today);

    const selectedKey = bankSelect.value;
    const bank = bankSampahList[selectedKey];
    if (!bank) return;

    const deliveryMethod = document.querySelector('input[name="delivery-method"]:checked')?.value || 'pickup';

    // Update Text Hint
    if (dateHint) {
        if (deliveryMethod === 'pickup') {
            dateHint.textContent = `*Penjemputan hanya hari ${bank.daysText}`;
        } else {
            dateHint.textContent = `*Penyetoran sesuai jam operasional: ${bank.daysText}`;
        }
    }

    // Reset input date if it doesn't match the new constraint
    if (dateInput.value) {
        const date = new Date(dateInput.value);
        const day = date.getDay();
        if (!bank.days.includes(day)) {
            dateInput.value = ''; // Reset
        }
    }

    // Remove old listeners to avoid multiple alerts
    const newDateInput = dateInput.cloneNode(true);
    dateInput.parentNode.replaceChild(newDateInput, dateInput);

    newDateInput.addEventListener('change', function () {
        if (!this.value) return;
        const date = new Date(this.value);
        const day = date.getDay();

        if (!bank.days.includes(day)) {
            const methodText = deliveryMethod === 'pickup' ? 'Penjemputan' : 'Penyetoran';
            alert(`⚠️ Jadwal ${methodText} untuk ${bank.name} hanya tersedia hari ${bank.daysText}!`);
            this.value = ''; // Reset input
        }
    });
}

// ================================
// AUTHENTICATION LOGIC
// ================================
function handleRegister(e) {
    e.preventDefault();
    const name = document.getElementById('reg-name').value;
    const email = document.getElementById('reg-email').value;
    const username = document.getElementById('reg-username').value;
    const password = document.getElementById('reg-password').value;

    // Check if user already exists
    if (appState.users.find(u => u.username === username || u.email === email)) {
        showToast('❌ Username atau Email sudah terdaftar!', 'error');
        return;
    }

    const newUser = { name, email, username, password };
    appState.users.push(newUser);

    // Save data (currentUser remains null)
    saveData();
    showToast('✨ Akun berhasil dibuat! Silakan masuk.', 'success');

    // Switch UI back to login
    console.log('WasteWise: Registration success, switching to login');
    switchToLogin();

    // Clear form
    e.target.reset();
}

function switchToLogin() {
    console.log('WasteWise: Executing switchToLogin');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authSubtitle = document.getElementById('auth-subtitle');

    if (registerForm) registerForm.style.display = 'none';
    if (loginForm) loginForm.style.display = 'block';
    if (authSubtitle) authSubtitle.textContent = 'Masuk untuk mengelola sampah Anda';
}

function switchToRegister() {
    console.log('WasteWise: Executing switchToRegister');
    const loginForm = document.getElementById('login-form');
    const registerForm = document.getElementById('register-form');
    const authSubtitle = document.getElementById('auth-subtitle');

    if (loginForm) loginForm.style.display = 'none';
    if (registerForm) registerForm.style.display = 'block';
    if (authSubtitle) authSubtitle.textContent = 'Buat akun baru WasteWise';
}

function handleLogin(e) {
    e.preventDefault();
    const identifier = document.getElementById('login-identifier').value;
    const password = document.getElementById('login-password').value;

    const user = appState.users.find(u =>
        (u.username === identifier || u.email === identifier) && u.password === password
    );

    if (user) {
        // Set the current user first
        appState.currentUser = {
            name: user.name,
            email: user.email,
            username: user.username
        };

        // Explicitly load their specific data
        loadUserData(user.username);

        // Save session and data
        saveData();

        showToast(`🚀 Selamat datang kembali, ${user.name}!`, 'success');

        // Update UI before switching screens
        updateUI();

        document.getElementById('auth-screen').style.display = 'none';
        document.getElementById('app').style.display = 'block';

        e.target.reset();
    } else {
        showToast('❌ Email/Username atau password salah!', 'error');
    }
}

function handleLogout() {
    // Show custom modal instead of native confirm
    const modal = document.getElementById('logout-modal');
    if (modal) {
        modal.style.display = 'flex';
        setTimeout(() => modal.classList.add('show'), 10);
    } else {
        // Fallback if modal not found
        if (confirm('Apakah Anda yakin ingin keluar?')) {
            performLogout();
        }
    }
}

function performLogout() {
    appState.currentUser = null;
    localStorage.removeItem('wastewise_session');

    // Reset app state
    appState.points = 0;
    appState.schedules = [];
    appState.notifications = [];
    appState.vouchers = [];
    appState.totalWasteCollected = 0;

    // Show splash then reload
    const splash = document.getElementById('splash-screen');
    if (splash) {
        splash.style.display = 'flex';
        splash.style.opacity = '1';
        splash.style.visibility = 'visible';
    }

    setTimeout(() => {
        location.reload();
    }, 1000);
}

function closeLogoutModal() {
    const modal = document.getElementById('logout-modal');
    if (modal) {
        modal.classList.remove('show');
        setTimeout(() => modal.style.display = 'none', 300);
    }
}

function toggleProfileDropdown() {
    const dropdown = document.getElementById('profile-dropdown');
    if (dropdown) {
        dropdown.classList.toggle('show');
    }
}

// Global click listener for dropdowns
window.addEventListener('click', (e) => {
    // Profile Dropdown click outside
    if (!e.target.closest('.user-profile-header')) {
        const dropdown = document.getElementById('profile-dropdown');
        if (dropdown && dropdown.classList.contains('show')) {
            dropdown.classList.remove('show');
        }
    }
});

// ================================
// NAVIGATION
// ================================
function navigateTo(page) {
    appState.currentPage = page;

    const pages = document.querySelectorAll('.page');
    pages.forEach(p => p.classList.remove('active'));

    const targetPage = document.getElementById(`page-${page}`);
    if (targetPage) {
        targetPage.classList.add('active');
        window.scrollTo(0, 0); // Scroll to top
    }

    // Sidebar Highlighting
    const sideItems = document.querySelectorAll('.nav-item-side');
    sideItems.forEach(item => {
        item.style.fontWeight = '500';
        item.style.color = 'var(--text-primary)';
        item.style.background = 'transparent';

        if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(`'${page}'`)) {
            item.style.fontWeight = '700';
            item.style.color = 'var(--primary)';
            item.style.background = 'var(--bg-tertiary)';
        }
    });

    // Desktop Highlighting
    const deskItems = document.querySelectorAll('.nav-link');
    deskItems.forEach(item => {
        item.classList.remove('active');
        if (item.getAttribute('onclick') && item.getAttribute('onclick').includes(`'${page}'`)) {
            item.classList.add('active');
        }
    });

    const headerTexts = {
        'beranda': 'WasteWise',
        'jadwal': 'Jadwal Penjemputan',
        'panduan': 'Panduan Pemilahan',
        'reward': 'Reward System',
        'notifikasi': 'Notifikasi'
    };
    const headerEl = document.getElementById('header-text');
    if (headerEl) headerEl.textContent = headerTexts[page] || 'WasteWise';

    if (page === 'notifikasi') {
        markNotificationsAsRead();
    }

    if (page === 'jadwal') {
        setTimeout(initMap, 100); // Delay slightly to ensure visibility
    }
}

// ================================
// SCHEDULE MANAGEMENT
// ================================
// ================================
function handleScheduleSubmit(e) {
    e.preventDefault();

    const bankSelect = document.getElementById('bank-sampah-select');
    const selectedBankKey = bankSelect ? bankSelect.value : 'jepara_pusat';
    const bank = bankSampahList[selectedBankKey] || bankSampahList.jepara_pusat;

    const deliveryMethod = document.querySelector('input[name="delivery-method"]:checked')?.value || 'pickup';
    const methodText = deliveryMethod === 'pickup' ? 'Jemput Petugas' : 'Setor Mandiri';

    const wasteType = document.getElementById('waste-type').value;
    const pickupDate = document.getElementById('pickup-date').value;
    const pickupTime = "08:00 - 12:00 WIB"; 
    const wasteWeight = parseFloat(document.getElementById('waste-weight').value);
    const address = document.getElementById('address').value;
    const lat = document.getElementById('pickup-lat').value;
    const lng = document.getElementById('pickup-lng').value;

    const schedule = {
        id: Date.now(),
        type: wasteType,
        date: pickupDate,
        time: pickupTime,
        weight: wasteWeight,
        address: address,
        coordinates: { lat, lng },
        status: 'pending', // Status awal
        createdAt: new Date().toISOString(),
        bankId: selectedBankKey,
        bankName: bank.name,
        deliveryMethod: deliveryMethod
    };

    appState.schedules.push(schedule);

    const notifTitle = deliveryMethod === 'pickup' ? 'Jadwal Penjemputan Dibuat! 📅' : 'Rencana Penyetoran Dibuat! 🚶';
    const notifMsg = deliveryMethod === 'pickup'
        ? `Penjemputan ${wasteType} oleh ${bank.name} dijadwalkan pada ${formatDate(pickupDate)}. Menunggu petugas.`
        : `Rencana penyetoran mandiri ${wasteType} ke ${bank.name} pada ${formatDate(pickupDate)} telah disimpan.`;

    addNotification(notifTitle, notifMsg, 'info');

    saveData();

    // Reset form but re-trigger selected bank and active delivery method classes
    e.target.reset();
    
    // Reset delivery method layout to default 'pickup'
    const methodCards = document.querySelectorAll('.method-option-card');
    methodCards.forEach(c => c.classList.remove('active'));
    const firstCard = document.querySelector('.method-option-card input[value="pickup"]')?.parentElement;
    if (firstCard) firstCard.classList.add('active');
    updateDeliveryMethodLabels('pickup');
    updateSelectedBankSampah();
    setupScheduleConstraints();
    updateMapBankSampahMarker();

    const toastText = deliveryMethod === 'pickup'
        ? `Jadwal berhasil dibuat! Menunggu penjemputan 🚚`
        : `Jadwal penyetoran berhasil dibuat! Silakan setor mandiri ke outlet 🚶`;
    showToast(toastText, 'success');
}

function deleteSchedule(id) {
    const index = appState.schedules.findIndex(s => s.id === id);
    if (index !== -1) {
        appState.schedules.splice(index, 1);
        saveData();
        showToast('Jadwal berhasil dibatalkan', 'info');
    }
}

function renderSchedules() {
    const scheduleList = document.getElementById('schedule-list');
    if (!scheduleList) return;

    if (appState.schedules.length === 0) {
        scheduleList.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">📭</div>
                <p>Belum ada jadwal penjemputan/penyetoran</p>
            </div>
        `;
        return;
    }

    const typeEmoji = {
        'organik': '🌿',
        'anorganik': '♻️',
        'campuran': '🗑️'
    };

    const sortedSchedules = [...appState.schedules].sort((a, b) => new Date(b.date) - new Date(a.date));

    scheduleList.innerHTML = sortedSchedules.map(schedule => {
        const isCompleted = schedule.status === 'completed';
        const isPickup = schedule.deliveryMethod !== 'dropoff';
        
        const statusBadge = isCompleted
            ? '<span class="status-badge completed" style="background: #d1fae5; color: #065f46; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600;">✅ Selesai</span>'
            : '<span class="status-badge pending" style="background: #fef3c7; color: #92400e; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600;">⏳ Menunggu</span>';

        const methodBadge = isPickup
            ? '<span class="method-badge" style="background: #eff6ff; color: #1e40af; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600; margin-left: 0.5rem;">🚚 Jemput</span>'
            : '<span class="method-badge" style="background: #ecfdf5; color: #065f46; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: 600; margin-left: 0.5rem;">🚶 Setor Mandiri</span>';

        const actionText = isPickup ? 'Selesaikan Penjemputan' : 'Selesaikan Penyetoran (Verifikasi Petugas)';
        
        const actionButton = !isCompleted
            ? `<button onclick="completeSchedule(${schedule.id})" class="btn-primary" style="margin-top: 0.8rem; width: 100%; padding: 0.6rem; font-size: 0.9rem;">✅ ${actionText}</button>`
            : '';

        const addressLabelText = isPickup ? 'Alamat Jemput' : 'Alamat Pengirim';

        return `
        <div class="schedule-item" style="border-left-color: ${isPickup ? 'var(--primary)' : 'var(--secondary)'};">
            <div class="schedule-header">
                <span class="schedule-type">
                    ${typeEmoji[schedule.type] || '🗑️'} ${capitalize(schedule.type)}
                </span>
                <div style="display: flex; align-items: center;">
                    ${statusBadge}
                    ${methodBadge}
                </div>
                <button class="schedule-delete" onclick="deleteSchedule(${schedule.id})" title="Batalkan Jadwal">❌</button>
            </div>
            <div class="schedule-info">
                <div class="schedule-row">🏢 <strong>Mitra:</strong> ${schedule.bankName || 'Bank Sampah'}</div>
                <div class="schedule-row">📅 <strong>Tanggal:</strong> ${formatDate(schedule.date)}</div>
                <div class="schedule-row">🕐 <strong>Waktu:</strong> ${schedule.time}</div>
                <div class="schedule-row">⚖️ <strong>Berat:</strong> ${schedule.weight} kg</div>
                <div class="schedule-row">📍 <strong>${addressLabelText}:</strong> ${schedule.address}</div>
                ${actionButton}
            </div>
        </div>
    `}).join('');
}

function completeSchedule(id) {
    const index = appState.schedules.findIndex(s => s.id === id);
    if (index !== -1) {
        const schedule = appState.schedules[index];
        if (schedule.status === 'completed') return;

        // Update Status
        schedule.status = 'completed';

        // Tambah Poin (Dinamis: 10 poin/kg untuk pickup, 15 poin/kg untuk drop-off)
        const rate = schedule.deliveryMethod === 'dropoff' ? 15 : 10;
        const pointsEarned = Math.round(schedule.weight * rate);
        addPoints(pointsEarned);

        // Update Total Sampah
        appState.totalWasteCollected += schedule.weight;

        // Notifikasi
        const notifTitle = schedule.deliveryMethod === 'dropoff' ? 'Penyetoran Selesai! 🚶' : 'Penjemputan Selesai! 🚚';
        addNotification(
            notifTitle,
            `Sampah ${schedule.type} seberat ${schedule.weight} kg telah diproses oleh ${schedule.bankName || 'Bank Sampah'}. Anda mendapatkan +${pointsEarned} poin!`,
            'success'
        );

        saveData();
        updateUI(); // Re-render untuk update UI
        showToast(`Penjemputan selesai! +${pointsEarned} poin ditambahkan.`, 'success');
    }
}

// ================================
// GUIDE & TABS
// ================================
function switchTab(tabName) {
    const tabBtns = document.querySelectorAll('.tab-btn');
    tabBtns.forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tabName) btn.classList.add('active');
    });

    const tabContents = document.querySelectorAll('.tab-content');
    tabContents.forEach(content => {
        content.classList.remove('active');
    });

    const targetTab = document.getElementById(`tab-${tabName}`);
    if (targetTab) targetTab.classList.add('active');
}

// ================================
// REWARD SYSTEM & VOUCHERS
// ================================
function redeemReward(rewardName, pointsCost) {
    if (appState.points < pointsCost) {
        showToast('Poin Anda tidak cukup! 😢', 'error');
        return;
    }

    // Deduct points
    appState.points -= pointsCost;

    // Create Voucher
    const voucherCode = generateVoucherCode();
    const newVoucher = {
        id: Date.now(),
        name: rewardName,
        code: voucherCode,
        date: new Date().toISOString(),
        cost: pointsCost
    };
    appState.vouchers.unshift(newVoucher);

    // Notification
    addNotification(
        'Reward Ditukar! 🎁',
        `Berhasil menukar ${rewardName}. Kode Voucher: ${voucherCode}`,
        'success'
    );

    saveData();
    showToast(`Berhasil! Cek Tiket Voucher Anda 🎉`, 'success');

    // Scroll to vouchers
    const vouchersEl = document.getElementById('my-vouchers');
    if (vouchersEl) vouchersEl.scrollIntoView({ behavior: 'smooth' });
}

function generateVoucherCode() {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
        result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result; // eg: A7X9B2C1
}

function renderVouchers() {
    const vouchersList = document.getElementById('my-vouchers');
    if (!vouchersList) return;

    if (appState.vouchers.length === 0) {
        vouchersList.innerHTML = `
            <div class="empty-state" style="padding: 2rem;">
                <div class="empty-icon" style="font-size: 3rem;">🎟️</div>
                <p>Belum ada voucher. Tukarkan poin Anda!</p>
            </div>
        `;
        return;
    }

    vouchersList.innerHTML = appState.vouchers.map(voucher => `
        <div class="voucher-ticket">
            <div class="voucher-header">
                <div class="voucher-title">${voucher.name}</div>
                <div class="voucher-date">${formatDate(voucher.date)}</div>
            </div>
            <div class="voucher-body">
                <div class="voucher-code-label">KODE VOUCHER</div>
                <div class="voucher-code">${voucher.code}</div>
                <div class="voucher-qr">
                    <span>🏁</span>
                </div>
            </div>
            <div class="voucher-footer">
                Tunjukkan bukti ini ke petugas
            </div>
        </div>
    `).join('');
}

function getUserLevel() {
    if (appState.points < 50) return 'Pemula';
    if (appState.points < 150) return 'Berkembang';
    if (appState.points < 300) return 'Mahir';
    if (appState.points < 500) return 'Ahli';
    return 'Master';
}

function renderRewards() {
    // Defines rewards data directly here or usage
    const rewards = [
        { name: 'Bibit Tanaman', cost: 50, icon: '🌱' },
        { name: 'Tas Belanja Eco', cost: 100, icon: '🛍️' },
        { name: 'Tumbler Eksklusif', cost: 150, icon: '🥤' },
        { name: 'Voucher Pulsa 20rb', cost: 200, icon: '📱' },
        { name: 'Backpack Daur Ulang', cost: 300, icon: '🎒' },
        { name: 'Sertifikat Hero', cost: 500, icon: '🏆' }
    ];

    const rewardsGrid = document.querySelector('.rewards-grid');
    if (rewardsGrid) {
        rewardsGrid.innerHTML = rewards.map(reward => `
            <div class="reward-item">
                <div class="reward-badge">${reward.cost} Poin</div>
                <div class="reward-icon">${reward.icon}</div>
                <h4>${reward.name}</h4>
                <p>Tukarkan ${reward.cost} poin</p>
                <button class="btn-reward" onclick="redeemReward('${reward.name}', ${reward.cost})">
                    Tukar
                </button>
            </div>
        `).join('');
    }
}

// ================================
// NOTIFICATIONS
// ================================
function addNotification(title, message, type = 'info') {
    const notification = {
        id: Date.now(),
        title: title,
        message: message,
        type: type,
        timestamp: new Date().toISOString(),
        read: false
    };
    appState.notifications.unshift(notification);
    saveData();
}

function markNotificationsAsRead() {
    appState.notifications.forEach(notif => notif.read = true);
    saveData();
}

function renderNotifications() {
    const list = document.getElementById('notification-list');
    if (!list) return;

    if (appState.notifications.length === 0) {
        list.innerHTML = `
            <div class="empty-state">
                <div class="empty-icon">🔕</div>
                <p>Belum ada notifikasi</p>
            </div>
        `;
        return;
    }

    const icons = { 'info': 'ℹ️', 'success': '✅', 'warning': '⚠️' };

    list.innerHTML = appState.notifications.map(notif => `
        <div class="notification-item ${notif.read ? '' : 'unread'}">
            <div class="notification-icon-wrapper ${notif.type}">${icons[notif.type] || 'ℹ️'}</div>
            <div class="notification-content">
                <div class="notification-title">${notif.title}</div>
                <div class="notification-message">${notif.message}</div>
                <div class="notification-time">${getRelativeTime(notif.timestamp)}</div>
            </div>
        </div>
    `).join('');

    updateNotificationBadge();
}

function updateNotificationBadge() {
    const unreadCount = appState.notifications.filter(n => !n.read).length;
    const badge = document.getElementById('header-notif-badge');
    if (badge) {
        badge.textContent = unreadCount;
        badge.style.display = unreadCount > 0 ? 'inline-block' : 'none';
    }
}

// ================================
// POINTS & BONUS
// ================================
function addPoints(points) {
    appState.points += points;
    saveData();
}



// ================================
// UI UPDATE CENTRAL
// ================================
function updateUI() {
    try {
        if (appState.currentUser) {
            const sideName = document.getElementById('side-user-name');
            const sideEmail = document.getElementById('side-user-email');
            if (sideName) sideName.textContent = appState.currentUser.name;
            if (sideEmail) sideEmail.textContent = appState.currentUser.email;

            // Header Profile Updates
            const headerName = document.getElementById('header-user-name');
            const dropName = document.getElementById('dropdown-user-name');
            const dropEmail = document.getElementById('dropdown-user-email');

            if (headerName) headerName.textContent = appState.currentUser.name.split(' ')[0];
            if (dropName) dropName.textContent = appState.currentUser.name;
            if (dropEmail) dropEmail.textContent = appState.currentUser.email;
        }

        const pointsEl = document.getElementById('total-points');
        if (pointsEl) pointsEl.textContent = appState.points;

        const rewardPointsEl = document.getElementById('reward-points');
        if (rewardPointsEl) rewardPointsEl.textContent = appState.points;

        const levelEl = document.getElementById('user-level');
        if (levelEl) levelEl.textContent = getUserLevel();

        const schedCountEl = document.getElementById('schedule-count');
        if (schedCountEl) schedCountEl.textContent = appState.schedules.length;

        const wasteEl = document.getElementById('waste-collected');
        if (wasteEl) wasteEl.textContent = Number(appState.totalWasteCollected || 0).toFixed(1);

        renderSchedules();
        renderNotifications();
        renderVouchers();
        renderRewards();
        updateNotificationBadge();
    } catch (e) {
        console.error('Error updating UI:', e);
    }
}

// ================================
// UTILS
// ================================
function formatDate(dateString) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('id-ID', options);
}

function capitalize(str) {
    return str.charAt(0).toUpperCase() + str.slice(1);
}

function getRelativeTime(timestamp) {
    const now = new Date();
    const past = new Date(timestamp);
    const diffMs = now - past;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Baru saja';
    if (diffMins < 60) return `${diffMins} menit lalu`;
    if (diffHours < 24) return `${diffHours} jam lalu`;
    if (diffDays === 1) return 'Kemarin';
    if (diffDays < 7) return `${diffDays} hari lalu`;
    return formatDate(timestamp.split('T')[0]);
}

function showToast(message, type = 'info') {
    const toast = document.getElementById('toast');
    if (toast) {
        toast.textContent = message;
        // Remove old types
        toast.classList.remove('success', 'error', 'info');
        // Add new classes
        toast.classList.add('show', type);

        setTimeout(() => {
            toast.classList.remove('show');
        }, 3000);
    }
}

// Demo Data Loader (for testing)
window.loadDemoData = function () {
    appState.points = 150;
    appState.schedules = [{
        id: Date.now(),
        type: 'organik',
        date: new Date().toISOString().split('T')[0],
        time: '08:00',
        weight: 2.5,
        address: 'Jl. Demo',
        createdAt: new Date().toISOString()
    }];
    appState.totalWasteCollected = 2.5;
    saveData();
    showToast('Demo Data Loaded', 'info');
};

// ================================
// MAP INTEGRATION (Leaflet)
// ================================
let mapSource = null;
let markerSource = null;
let bankMarker = null;

function initMap() {
    const mapContainer = document.getElementById('map-container');
    if (!mapContainer) return;

    if (mapSource) {
        setTimeout(() => {
            mapSource.invalidateSize();
            updateMapBankSampahMarker();
        }, 100);
        return;
    }

    // Default: Desa Panggang, Jepara
    const defaultLat = -6.59333;
    const defaultLng = 110.67000;

    // Check if Leaflet is loaded
    if (typeof L === 'undefined') {
        console.error('Leaflet is not loaded!');
        mapContainer.innerHTML = '<div style="padding: 2rem; text-align: center; color: var(--error);">Gagal memuat peta (Offline atau Script terblokir)</div>';
        return;
    }

    // Init Map
    try {
        mapSource = L.map('map-container').setView([defaultLat, defaultLng], 13);
    } catch (e) {
        console.error('Error initializing L.map:', e);
        return;
    }

    // Tile Layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '© OpenStreetMap contributors'
    }).addTo(mapSource);

    // Search Control (Geocoder)
    if (L.Control.Geocoder) {
        L.Control.geocoder({
            defaultMarkGeocode: false
        })
            .on('markgeocode', function (e) {
                const bbox = e.geocode.bbox;
                const poly = L.polygon([
                    bbox.getSouthEast(),
                    bbox.getNorthEast(),
                    bbox.getNorthWest(),
                    bbox.getSouthWest()
                ]);
                mapSource.fitBounds(poly.getBounds());

                const center = e.geocode.center;
                markerSource.setLatLng(center);
                updateLocationInfo(center.lat, center.lng);
                fitMapBounds();
            })
            .addTo(mapSource);
    }

    // Draggable Marker
    markerSource = L.marker([defaultLat, defaultLng], { draggable: true }).addTo(mapSource);
    markerSource.bindPopup("📍 Lokasi Penjemputan / Anda").openPopup();

    // Initial value
    updateLocationInfo(defaultLat, defaultLng, false); // False = jangan fetch alamat default (hemat API)

    // Events
    markerSource.on('dragend', (e) => {
        updateLocationInfo(e.target.getLatLng().lat, e.target.getLatLng().lng);
        fitMapBounds();
    });
    mapSource.on('click', (e) => {
        markerSource.setLatLng(e.latlng);
        updateLocationInfo(e.latlng.lat, e.latlng.lng);
        fitMapBounds();
    });

    // Button Current Location
    const btnLoc = document.getElementById('btn-current-location');
    if (btnLoc) {
        btnLoc.addEventListener('click', () => {
            if (navigator.geolocation) {
                btnLoc.innerHTML = '<span>⏳</span> Mencari lokasi...';
                navigator.geolocation.getCurrentPosition(
                    (position) => {
                        const { latitude, longitude } = position.coords;
                        mapSource.setView([latitude, longitude], 16);
                        markerSource.setLatLng([latitude, longitude]);
                        updateLocationInfo(latitude, longitude);
                        btnLoc.innerHTML = '<span>📍</span> Lokasi Ditemukan';
                        updateMapBankSampahMarker();
                        setTimeout(() => btnLoc.innerHTML = '<span>📍</span> Gunakan Lokasi Saat Ini', 2000);
                    },
                    () => {
                        alert('Gagal mendapatkan lokasi. Pastikan GPS aktif.');
                        btnLoc.innerHTML = '<span>📍</span> Gunakan Lokasi Saat Ini';
                    }
                );
            } else {
                alert('Browser tidak support geolocation');
            }
        });
    }

    // Load Bank Sampah marker
    setTimeout(updateMapBankSampahMarker, 200);
}

function updateMapBankSampahMarker() {
    if (!mapSource || !markerSource) return;

    const bankSelect = document.getElementById('bank-sampah-select');
    if (!bankSelect) return;

    const selectedKey = bankSelect.value;
    const bank = bankSampahList[selectedKey];
    if (!bank) return;

    // Custom Green Icon for Bank Sampah
    const greenIcon = L.icon({
        iconUrl: 'https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-green.png',
        shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/0.7.7/images/marker-shadow.png',
        iconSize: [25, 41],
        iconAnchor: [12, 41],
        popupAnchor: [1, -34],
        shadowSize: [41, 41]
    });

    if (bankMarker) {
        bankMarker.setLatLng([bank.lat, bank.lng]);
        bankMarker.bindPopup(`🏢 <b>${bank.name}</b><br>${bank.address}`);
    } else {
        bankMarker = L.marker([bank.lat, bank.lng], { icon: greenIcon }).addTo(mapSource);
        bankMarker.bindPopup(`🏢 <b>${bank.name}</b><br>${bank.address}`);
    }

    fitMapBounds();
}

function fitMapBounds() {
    if (!mapSource || !markerSource || !bankMarker) return;
    
    // Fit map to show both markers nicely
    const group = new L.featureGroup([markerSource, bankMarker]);
    mapSource.fitBounds(group.getBounds().pad(0.25));
}

async function updateLocationInfo(lat, lng, fetchAddress = true) {
    // Update Hidden Input
    const latInput = document.getElementById('pickup-lat');
    const lngInput = document.getElementById('pickup-lng');
    if (latInput) latInput.value = lat;
    if (lngInput) lngInput.value = lng;

    if (!fetchAddress) return;

    // Update Alamat UI (Reverse Geocoding)
    const addressInput = document.getElementById('address');
    if (addressInput) {
        addressInput.placeholder = "Mengambil alamat...";
        try {
            const response = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
            const data = await response.json();
            if (data && data.display_name) {
                addressInput.value = data.display_name;
            }
        } catch (error) {
            console.error('Gagal reverse geocode:', error);
            addressInput.placeholder = "Gagal mengambil alamat otomatis, silakan ketik manual.";
        }
    }
}
