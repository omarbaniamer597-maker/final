let users = [];
let userIdCounter = 1;

// قائمة الوثائق باللغة الإنجليزية (11 وثيقة فقط)
const documentNames = [
    "Recent Deed / Title Deed",
    "Site Plan / Land Plan",
    "Recent Land Registration Deed",
    "Regulatory Site Plan / Zoning Plan",
    "Neighbors' Approval",
    "Notarized Commitment / Undertaking",
    "Owner's ID",
    "Bank-Authorized Power of Attorney",
    "Electricity Bill or Subscription Number",
    "Copy of the ID",
    "Fees: 30 Jordanian Dinars for the electricity company"
];

// Initialize with sample data
function initializeSampleData() {
    addUserData('john_doe', 'pass123', 'John', 'Doe', '123 Main St, City', '5.5', '15000', '+1-555-0123');
    addUserData('jane_smith', 'secure456', 'Jane', 'Smith', '456 Oak Ave, Town', '8.0', '22000', '+1-555-0456');
    addUserData('ahmed_ali', 'mypass789', 'Ahmed', 'Ali', '789 Palm St, Downtown', '6.2', '18500', '+1-555-0789');
    addUserData('sara_williams', 'sara1234', 'Sara', 'Williams', '101 Pine Rd, Village', '7.5', '21000', '+1-555-0912');
    
    // Set some documents as completed for demonstration
    users[0].documents[0] = true;
    users[0].documents[1] = true;
    users[0].documents[2] = true;
    users[0].documents[3] = true;
    users[0].documents[4] = true;
    users[0].documents[5] = true;
    users[0].documents[6] = true;
    
    users[1].documents[0] = true;
    users[1].documents[1] = true;
    users[1].documents[2] = true;
    users[1].documents[3] = true;
    users[1].documents[4] = true;
    users[1].documents[5] = true;
    users[1].documents[6] = true;
    users[1].documents[7] = true;
    users[1].documents[8] = true;
    users[1].documents[9] = true;
    users[1].documents[10] = true;

    users[2].documents[0] = true;
    users[2].documents[1] = true;
    users[2].documents[2] = true;
    users[2].documents[3] = true;
    users[2].documents[4] = true;
    users[2].documents[5] = true;
    users[2].documents[6] = true;
    users[2].documents[7] = true;
    users[2].documents[8] = true;
    users[2].documents[9] = true;
    
    renderUsers();
}

function showToast(message) {
    const toast = document.getElementById('toast');
    toast.textContent = message;
    toast.classList.add('show');
    
    setTimeout(() => {
        toast.classList.remove('show');
    }, 3000);
}

function addUser() {
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value.trim();
    const firstName = document.getElementById('firstName').value.trim();
    const lastName = document.getElementById('lastName').value.trim();
    const address = document.getElementById('address').value.trim();
    const systemSize = document.getElementById('systemSize').value.trim();
    const systemPrice = document.getElementById('systemPrice').value.trim();
    const phoneNumber = document.getElementById('phoneNumber').value.trim();

    if (username === '' || password === '' || firstName === '' || lastName === '' || 
        address === '' || systemSize === '' || systemPrice === '' || phoneNumber === '') {
        showToast('Please fill in all fields');
        return;
    }

    if (users.some(user => user.username === username)) {
        showToast('Username already exists');
        return;
    }

    addUserData(username, password, firstName, lastName, address, systemSize, systemPrice, phoneNumber);
    
    // Clear all inputs
    document.getElementById('username').value = '';
    document.getElementById('password').value = '';
    document.getElementById('firstName').value = '';
    document.getElementById('lastName').value = '';
    document.getElementById('address').value = '';
    document.getElementById('systemSize').value = '';
    document.getElementById('systemPrice').value = '';
    document.getElementById('phoneNumber').value = '';
    
    showToast('User added successfully!');
    renderUsers();
}

function addUserData(username, password, firstName, lastName, address, systemSize, systemPrice, phoneNumber) {
    const newUser = {
        id: userIdCounter++,
        username: username,
        password: password,
        firstName: firstName,
        lastName: lastName,
        address: address,
        systemSize: systemSize,
        systemPrice: systemPrice,
        phoneNumber: phoneNumber,
        documents: new Array(documentNames.length).fill(false)
    };
    
    users.push(newUser);
}

function deleteUser(userId) {
    if (confirm('Are you sure you want to delete this user?')) {
        const userIndex = users.findIndex(u => u.id === userId);
        if (userIndex !== -1) {
            const userName = users[userIndex].firstName + ' ' + users[userIndex].lastName;
            users = users.filter(user => user.id !== userId);
            showToast(`User ${userName} deleted`);
            renderUsers();
        }
    }
}

function toggleDocument(userId, documentIndex) {
    const user = users.find(u => u.id === userId);
    if (user) {
        user.documents[documentIndex] = !user.documents[documentIndex];
        renderUsers();
    }
}

function getUserCompletionStatus(user) {
    const completedCount = user.documents.filter(doc => doc === true).length;
    return completedCount === documentNames.length ? 'complete' : 'incomplete';
}

function getCompletionStats(user) {
    const completedCount = user.documents.filter(doc => doc === true).length;
    return { 
        completed: completedCount, 
        total: documentNames.length, 
        percentage: (completedCount / documentNames.length) * 100 
    };
}

function filterUsers() {
    const searchTerm = document.getElementById('searchInput').value.toLowerCase();
    const statusFilter = document.getElementById('statusFilter').value;
    
    let filteredUsers = users;
    
    // Apply search filter
    if (searchTerm) {
        filteredUsers = filteredUsers.filter(user => 
            user.username.toLowerCase().includes(searchTerm) ||
            user.firstName.toLowerCase().includes(searchTerm) ||
            user.lastName.toLowerCase().includes(searchTerm) ||
            user.address.toLowerCase().includes(searchTerm) ||
            user.phoneNumber.toLowerCase().includes(searchTerm)
        );
    }
    
    // Apply status filter
    if (statusFilter !== 'all') {
        filteredUsers = filteredUsers.filter(user => 
            getUserCompletionStatus(user) === statusFilter
        );
    }
    
    renderUsers(filteredUsers);
}

function renderUsers(usersToRender = users) {
    const container = document.getElementById('usersContainer');
    container.innerHTML = '';

    if (usersToRender.length === 0) {
        container.innerHTML = `
            <div class="no-users-message fade-in">
                No users found matching your criteria.
            </div>
        `;
        return;
    }

    usersToRender.forEach((user, index) => {
        const userStatus = getUserCompletionStatus(user);
        const stats = getCompletionStats(user);
        
        const userCard = document.createElement('div');
        userCard.className = 'user-card fade-in';
        userCard.style.animationDelay = `${index * 0.1}s`;
        
        userCard.innerHTML = `
            <div class="user-header">
                <div class="user-info">
                    <h3>${user.firstName} ${user.lastName}</h3>
                    <p data-icon="👤">Username: ${user.username}</p>
                    <p data-icon="🔐">Password: ${user.password}</p>
                    <p data-icon="📍">Address: ${user.address}</p>
                    <p data-icon="⚡">System Size: ${user.systemSize} kW</p>
                    <p data-icon="💰">Price: $${parseFloat(user.systemPrice).toLocaleString()}</p>
                    <p data-icon="📞">Phone: ${user.phoneNumber}</p>
                </div>
                <div>
                    <div class="user-status status-${userStatus}">
                        ${userStatus === 'complete' ? '✅ Complete' : '⏳ In Progress'}
                    </div>
                    <button class="delete-btn" onclick="deleteUser(${user.id})">
                        🗑️ Delete
                    </button>
                </div>
            </div>
            
            <div class="documents-grid">
                ${user.documents.map((isCompleted, index) => `
                    <div class="document-item ${isCompleted ? 'completed' : 'incomplete'}" 
                         onclick="toggleDocument(${user.id}, ${index})">
                        <div class="document-number">${index + 1}</div>
                        <div class="document-name">${documentNames[index]}</div>
                        <div class="document-status">
                            ${isCompleted ? '✅' : '⏸️'}
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div class="stats">
                📊 Progress: <strong>${stats.completed}/${stats.total}</strong> documents completed
                <div class="progress-bar">
                    <div class="progress-fill" style="width: ${stats.percentage}%"></div>
                </div>
            </div>
        `;
        
        container.appendChild(userCard);
    });
}

// Handle Enter key press in form inputs
document.getElementById('username').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        document.getElementById('password').focus();
    }
});

document.getElementById('password').addEventListener('keypress', function(e) {
    if (e.key === 'Enter') {
        addUser();
    }
});

// Initialize the application
initializeSampleData();