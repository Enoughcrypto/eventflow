// Storage key for attendees
const STORAGE_KEY = 'eventRegistrations';

// Initialize on page load
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('registrationForm')) {
        loadAttendeeCount();
        const form = document.getElementById('registrationForm');
        form.addEventListener('submit', handleRegistration);
    }
    
    if (document.getElementById('attendeeTable')) {
        loadAttendees();
    }
});

// ====== REGISTRATION FORM FUNCTIONS ======

function handleRegistration(event) {
    event.preventDefault();
    
    const name = document.getElementById('name').value.trim();
    const email = document.getElementById('email').value.trim();
    const phone = document.getElementById('phone').value.trim();
    const organization = document.getElementById('organization').value.trim();
    
    // Validate email format
    if (!isValidEmail(email)) {
        showToast('Please enter a valid email address', 'error');
        return;
    }
    
    // Get existing attendees
    const attendees = getAttendees();
    
    // Check for duplicate email
    if (attendees.some(a => a.email.toLowerCase() === email.toLowerCase())) {
        showToast('This email is already registered', 'error');
        return;
    }
    
    // Create new attendee object
    const newAttendee = {
        id: Date.now(),
        name,
        email,
        phone,
        organization: organization || 'Not provided',
        registeredAt: new Date().toLocaleString()
    };
    
    // Add to attendees list
    attendees.push(newAttendee);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(attendees));
    
    // Show confirmation
    displayConfirmation(newAttendee);
    
    // Send confirmation email (simulated)
    sendConfirmationEmail(newAttendee);
    
    // Update counter
    updateAttendeeCount(attendees.length);
}

function displayConfirmation(attendee) {
    // Hide form
    document.getElementById('registrationForm').style.display = 'none';
    
    // Fill confirmation details
    document.getElementById('confirmName').textContent = attendee.name;
    document.getElementById('confirmEmail').textContent = attendee.email;
    document.getElementById('confirmPhone').textContent = attendee.phone;
    document.getElementById('confirmOrg').textContent = attendee.organization;
    
    // Show confirmation section
    const confirmationSection = document.getElementById('confirmationSection');
    confirmationSection.classList.add('show');
}

function resetForm() {
    document.getElementById('registrationForm').reset();
    document.getElementById('registrationForm').style.display = 'block';
    document.getElementById('confirmationSection').classList.remove('show');
    loadAttendeeCount();
}

function sendConfirmationEmail(attendee) {
    // Simulated email confirmation
    console.log('Confirmation email would be sent to:', attendee.email);
    console.log('Email content:', {
        to: attendee.email,
        subject: 'Tech Summit 2026 - Registration Confirmed',
        message: `Hi ${attendee.name}, your registration for Tech Summit 2026 has been confirmed. We look forward to seeing you on May 15, 2026 in San Francisco!`
    });
    showToast(`Confirmation email sent to ${attendee.email}`, 'success');
}

function loadAttendeeCount() {
    const attendees = getAttendees();
    updateAttendeeCount(attendees.length);
}

function updateAttendeeCount(count) {
    const countElement = document.getElementById('attendeeCount');
    if (countElement) {
        countElement.textContent = count;
    }
}

// ====== ADMIN DASHBOARD FUNCTIONS ======

function loadAttendees() {
    const attendees = getAttendees();
    const tableBody = document.getElementById('tableBody');
    
    if (!tableBody) return;
    
    if (attendees.length === 0) {
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">📋</div>
                        <p>No registrations yet. Attendees will appear here when they register.</p>
                    </div>
                </td>
            </tr>
        `;
        updateStats(attendees);
        return;
    }
    
    tableBody.innerHTML = attendees.map(attendee => `
        <tr>
            <td class="name-cell">${escapeHtml(attendee.name)}</td>
            <td class="email-cell">${escapeHtml(attendee.email)}</td>
            <td>${escapeHtml(attendee.phone)}</td>
            <td class="org-cell">${escapeHtml(attendee.organization)}</td>
            <td>${attendee.registeredAt}</td>
            <td class="action-cell">
                <button class="remove-btn" onclick="openDeleteModal(${attendee.id})">Remove</button>
            </td>
        </tr>
    `).join('');
    
    updateStats(attendees);
}

function filterTable() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const rows = document.querySelectorAll('#tableBody tr');
    let visibleCount = 0;
    
    rows.forEach(row => {
        const cells = row.querySelectorAll('td');
        let match = false;
        
        cells.forEach(cell => {
            if (cell.textContent.toLowerCase().includes(searchTerm)) {
                match = true;
            }
        });
        
        row.style.display = match ? '' : 'none';
        if (match) visibleCount++;
    });
    
    if (visibleCount === 0) {
        const tableBody = document.getElementById('tableBody');
        tableBody.innerHTML = `
            <tr>
                <td colspan="6" style="text-align: center; padding: 40px;">
                    <div class="empty-state">
                        <div class="empty-state-icon">🔍</div>
                        <p>No results found. Try a different search term.</p>
                    </div>
                </td>
            </tr>
        `;
    }
}

function updateStats(attendees) {
    const totalStat = document.getElementById('totalStat');
    const confirmedStat = document.getElementById('confirmedStat');
    const orgStat = document.getElementById('orgStat');
    
    if (!totalStat) return;
    
    totalStat.textContent = attendees.length;
    confirmedStat.textContent = attendees.length;
    
    // Count unique organizations
    const uniqueOrgs = new Set(attendees.map(a => a.organization));
    orgStat.textContent = uniqueOrgs.size;
}

function exportToCSV() {
    const attendees = getAttendees();
    
    if (attendees.length === 0) {
        showToast('No data to export', 'error');
        return;
    }
    
    // Create CSV headers
    const headers = ['Name', 'Email', 'Phone', 'Organization', 'Registered At'];
    
    // Create CSV rows
    const rows = attendees.map(attendee => [
        `"${attendee.name.replace(/"/g, '""')}"`,
        `"${attendee.email}"`,
        `"${attendee.phone}"`,
        `"${attendee.organization.replace(/"/g, '""')}"`,
        `"${attendee.registeredAt}"`
    ]);
    
    // Combine headers and rows
    const csv = [headers.join(','), ...rows.map(row => row.join(','))].join('\n');
    
    // Create blob and download
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `attendees_${new Date().toISOString().split('T')[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
    
    showToast('CSV exported successfully', 'success');
}

function openDeleteModal(attendeeId) {
    window.deleteAttendeeId = attendeeId;
    document.getElementById('deleteModal').classList.add('show');
}

function closeDeleteModal() {
    document.getElementById('deleteModal').classList.remove('show');
    window.deleteAttendeeId = null;
}

function confirmDelete() {
    if (window.deleteAttendeeId) {
        const attendees = getAttendees();
        const filtered = attendees.filter(a => a.id !== window.deleteAttendeeId);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
        closeDeleteModal();
        loadAttendees();
        showToast('Attendee removed successfully', 'success');
    }
}

function openDeleteAllModal() {
    document.getElementById('deleteAllModal').classList.add('show');
}

function closeDeleteAllModal() {
    document.getElementById('deleteAllModal').classList.remove('show');
}

function confirmDeleteAll() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify([]));
    closeDeleteAllModal();
    loadAttendees();
    showToast('All registrations cleared', 'success');
}

// ====== UTILITY FUNCTIONS ======

function getAttendees() {
    const data = localStorage.getItem(STORAGE_KEY);
    return data ? JSON.parse(data) : [];
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function escapeHtml(text) {
    const map = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
    };
    return text.replace(/[&<>"']/g, m => map[m]);
}

function showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.remove();
    }, 3000);
}

function goToAdmin() {
    window.location.href = 'admin.html';
}

function goHome() {
    window.location.href = 'index.html';
}

// Prevent form submission on demo
function preventSubmit(e) {
    e.preventDefault();
    return false;
}