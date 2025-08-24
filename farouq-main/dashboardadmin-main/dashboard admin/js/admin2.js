let admins = [];
let adminIdCounter = 1;

// Show alert message
function showAlert(message, type = 'success') {
    const alertContainer = document.getElementById('alertContainer');
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type}`;
    alertDiv.textContent = message;
    
    alertContainer.innerHTML = '';
    alertContainer.appendChild(alertDiv);
    
    setTimeout(() => {
        alertDiv.remove();
    }, 3000);
}

// Show add form
function showAddForm() {
    const form = document.getElementById('addAdminForm');
    form.classList.add('active');
    form.scrollIntoView({ behavior: 'smooth' });
}

// Hide add form
function hideAddForm() {
    const form = document.getElementById('addAdminForm');
    form.classList.remove('active');
    document.getElementById('adminForm').reset();
    document.getElementById('imagePreview').innerHTML = '';
}

// Show delete all confirmation
async function showDeleteAllConfirm() {
    if (admins.length === 0) {
        showAlert('No admins to delete!', 'error');
        return;
    }
    
    if (confirm('Are you sure you want to delete ALL admins? This action cannot be undone!')) {
        try {
            const response = await fetch('admin_api.php?action=deleteAll', {
                method: 'DELETE'
            });
            const result = await response.json();
            
            if (result.success) {
                admins = [];
                renderAdmins();
                showAlert('All admins have been deleted successfully!', 'success');
            } else {
                showAlert('Failed to delete admins: ' + result.message, 'error');
            }
        } catch (error) {
            showAlert('Error: ' + error.message, 'error');
        }
    }
}

// Image preview handler
document.getElementById('adminImage').addEventListener('change', function(e) {
    const file = e.target.files[0];
    const preview = document.getElementById('imagePreview');
    
    if (file) {
        const reader = new FileReader();
        reader.onload = function(e) {
            preview.innerHTML = `<img src="${e.target.result}" alt="Image Preview">`;
        };
        reader.readAsDataURL(file);
    } else {
        preview.innerHTML = '';
    }
});

// Form submit handler
document.getElementById('adminForm').addEventListener('submit', async function(e) {
    e.preventDefault();
    
    const formData = new FormData(this);
    const imageFile = formData.get('adminImage');
    
    // Validate inputs
    const name = formData.get('adminName').trim();
    const email = formData.get('adminEmail').trim();
    const phone = formData.get('adminPhone').trim();
    const password = formData.get('adminPassword').trim();

    if (!name || !email || !phone || !password) {
        showAlert('Please fill in all required fields!', 'error');
        return;
    }

    // Check if email already exists
    try {
        const response = await fetch(`admin_api.php?action=checkEmail&email=${encodeURIComponent(email)}`);
        const result = await response.json();
        
        if (result.exists) {
            showAlert('An admin with this email already exists!', 'error');
            return;
        }
    } catch (error) {
        showAlert('Error checking email: ' + error.message, 'error');
        return;
    }

    // Prepare data for submission
    const submitData = new FormData();
    submitData.append('name', name);
    submitData.append('email', email);
    submitData.append('phone', phone);
    submitData.append('password', password);
    if (imageFile) {
        submitData.append('image', imageFile);
    }

    // Submit to server
    try {
        const response = await fetch('admin_api.php?action=add', {
            method: 'POST',
            body: submitData
        });
        const result = await response.json();
        
        if (result.success) {
            // Add to local array for immediate display
            const newAdmin = {
                id: result.id,
                name: name,
                email: email,
                phone: phone,
                password: '••••••••',
                image: result.image || null
            };
            admins.push(newAdmin);
            renderAdmins();
            hideAddForm();
            showAlert('Admin added successfully!', 'success');
        } else {
            showAlert('Failed to add admin: ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('Error: ' + error.message, 'error');
    }
});

// Delete admin
async function deleteAdmin(adminId) {
    const admin = admins.find(a => a.id === adminId);
    if (confirm(`Are you sure you want to delete admin "${admin.name}"?`)) {
        try {
            const response = await fetch(`admin_api.php?action=delete&id=${adminId}`, {
                method: 'DELETE'
            });
            const result = await response.json();
            
            if (result.success) {
                admins = admins.filter(admin => admin.id !== adminId);
                renderAdmins();
                showAlert('Admin deleted successfully!', 'success');
            } else {
                showAlert('Failed to delete admin: ' + result.message, 'error');
            }
        } catch (error) {
            showAlert('Error: ' + error.message, 'error');
        }
    }
}

// Render admins list
function renderAdmins() {
    const adminsList = document.getElementById('adminsList');   
    if (admins.length === 0) {
        adminsList.innerHTML = '<div class="no-admins">No admins added yet</div>';
        return;
    }

    adminsList.innerHTML = admins.map(admin => `
        <div class="admin-card">
            ${admin.image ? 
                `<img src="${admin.image}" alt="${admin.name}" class="admin-avatar">` :
                `<div class="admin-avatar default">${admin.name.charAt(0).toUpperCase()}</div>`
            }
            <div class="admin-info">
                <div class="admin-name">${admin.name}</div>
                <div class="admin-details">
                    <div>📧 ${admin.email}</div>
                    <div>📱 ${admin.phone}</div>
                    <div>🔐 ${admin.password}</div>
                </div>
            </div>
            <div class="admin-actions">
                <button class="btn btn-danger" onclick="deleteAdmin(${admin.id})">Delete</button>
            </div>
        </div>
    `).join('');
}

// Load admins on page load
document.addEventListener('DOMContentLoaded', async function() {
    try {
        const response = await fetch('admin_api.php?action=getAll');
        const result = await response.json();
        
        if (result.success) {
            admins = result.admins;
            renderAdmins();
        } else {
            showAlert('Failed to load admins: ' + result.message, 'error');
        }
    } catch (error) {
        showAlert('Error loading admins: ' + error.message, 'error');
    }
});