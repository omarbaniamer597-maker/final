// Global Settings Manager
const GlobalSettings = {
    // Current settings
    currentSettings: {
        theme: 'light',
        language: 'en',
        dashboardLayout: 'grid',
        defaultPage: 'dashboard',
        analyticsWidget: true,
        quickActions: true,
        activityItems: 10,
        adminCreation: 'superadmin',
        adminPassStrength: 'medium',
        admin2FA: true,
        adminLogging: true,
        adminLoginAttempts: 5,
        userRegistration: true,
        defaultUserRole: 'user',
        requiredDocs: ['idProof', 'addressProof'],
        userDataExport: true,
        userBackupFrequency: 'daily',
        defaultTaskPriority: 'medium',
        taskCategories: true,
        taskNotifications: true,
        taskArchiveTime: '7',
        maxTasksPerUser: 50,
        primaryColor: '#3b82f6',
        secondaryColor: '#1e40af',
        fontFamily: 'Poppins',
        fontSize: 14,
        passwordPolicy: 'medium',
        sessionTimeout: '30',
        enable2FA: true,
        failedAttempts: 5,
        emailNotifications: true,
        pushNotifications: true,
        notificationSound: 'default',
        notificationFrequency: 'instant',
        criticalAlerts: true,
        loggingLevel: 'info',
        dataCaching: true,
        cacheDuration: 60,
        maintenanceMode: false
    },

    // Initialize the settings system
    init: function() {
        this.loadSettings();
        this.applySettings();
        this.setupEventListeners();
    },

    // Load settings from localStorage
    loadSettings: function() {
        const savedSettings = localStorage.getItem('globalSettings');
        if (savedSettings) {
            this.currentSettings = JSON.parse(savedSettings);
        }
    },

    // Save settings to localStorage
    saveSettings: function() {
        localStorage.setItem('globalSettings', JSON.stringify(this.currentSettings));
        this.applySettings();
        this.showNotification('Settings saved successfully!', 'success');
    },

    // Apply settings to all pages
    applySettings: function() {
        // Apply theme
        document.documentElement.setAttribute('data-theme', this.currentSettings.theme);
        
        // Apply colors
        document.documentElement.style.setProperty('--primary-color', this.currentSettings.primaryColor);
        document.documentElement.style.setProperty('--secondary-color', this.currentSettings.secondaryColor);
        
        // Apply font
        document.documentElement.style.setProperty('--font-family', this.currentSettings.fontFamily);
        document.documentElement.style.setProperty('--font-size', this.currentSettings.fontSize + 'px');
        
        // Apply to specific pages if they exist
        this.applyDashboardSettings();
        this.applyAdminSettings();
        this.applyUserSettings();
        this.applyTaskSettings();
    },

    // Apply dashboard-specific settings
    applyDashboardSettings: function() {
        if (typeof updateDashboardLayout !== 'undefined') {
            updateDashboardLayout(this.currentSettings.dashboardLayout);
        }
    },

    // Apply admin-specific settings
    applyAdminSettings: function() {
        if (typeof updateAdminSettings !== 'undefined') {
            updateAdminSettings({
                creationPermission: this.currentSettings.adminCreation,
                passStrength: this.currentSettings.adminPassStrength,
                twoFactor: this.currentSettings.admin2FA,
                logging: this.currentSettings.adminLogging,
                loginAttempts: this.currentSettings.adminLoginAttempts
            });
        }
    },

    // Apply user-specific settings
    applyUserSettings: function() {
        if (typeof updateUserSettings !== 'undefined') {
            updateUserSettings({
                registration: this.currentSettings.userRegistration,
                defaultRole: this.currentSettings.defaultUserRole,
                requiredDocs: this.currentSettings.requiredDocs,
                dataExport: this.currentSettings.userDataExport,
                backupFrequency: this.currentSettings.userBackupFrequency
            });
        }
    },

    // Apply task-specific settings
    applyTaskSettings: function() {
        if (typeof updateTaskSettings !== 'undefined') {
            updateTaskSettings({
                defaultPriority: this.currentSettings.defaultTaskPriority,
                categories: this.currentSettings.taskCategories,
                notifications: this.currentSettings.taskNotifications,
                archiveTime: this.currentSettings.taskArchiveTime,
                maxTasks: this.currentSettings.maxTasksPerUser
            });
        }
    },

    // Setup event listeners for settings changes
    setupEventListeners: function() {
        // Listen for settings changes from the settings page
        window.addEventListener('settingsChanged', (e) => {
            this.currentSettings = {...this.currentSettings, ...e.detail};
            this.saveSettings();
        });
    },

    // Show notification
    showNotification: function(message, type) {
        const notification = document.createElement('div');
        notification.className = `global-notification ${type}`;
        notification.textContent = message;
        document.body.appendChild(notification);
        
        setTimeout(() => {
            notification.remove();
        }, 3000);
    },

    // Reset to default settings
    resetToDefaults: function() {
        if (confirm('Are you sure you want to reset all settings to default?')) {
            this.currentSettings = {
                theme: 'light',
                language: 'en',
                dashboardLayout: 'grid',
                defaultPage: 'dashboard',
                analyticsWidget: true,
                quickActions: true,
                activityItems: 10,
                adminCreation: 'superadmin',
                adminPassStrength: 'medium',
                admin2FA: true,
                adminLogging: true,
                adminLoginAttempts: 5,
                userRegistration: true,
                defaultUserRole: 'user',
                requiredDocs: ['idProof', 'addressProof'],
                userDataExport: true,
                userBackupFrequency: 'daily',
                defaultTaskPriority: 'medium',
                taskCategories: true,
                taskNotifications: true,
                taskArchiveTime: '7',
                maxTasksPerUser: 50,
                primaryColor: '#3b82f6',
                secondaryColor: '#1e40af',
                fontFamily: 'Poppins',
                fontSize: 14,
                passwordPolicy: 'medium',
                sessionTimeout: '30',
                enable2FA: true,
                failedAttempts: 5,
                emailNotifications: true,
                pushNotifications: true,
                notificationSound: 'default',
                notificationFrequency: 'instant',
                criticalAlerts: true,
                loggingLevel: 'info',
                dataCaching: true,
                cacheDuration: 60,
                maintenanceMode: false
            };
            this.saveSettings();
            this.showNotification('Settings reset to defaults!', 'success');
        }
    }
};

// Initialize the global settings when DOM is loaded
document.addEventListener('DOMContentLoaded', function() {
    GlobalSettings.init();
});