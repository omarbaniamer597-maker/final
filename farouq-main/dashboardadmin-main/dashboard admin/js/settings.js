        // Global variables
        let currentTheme = 'light';
        let currentLanguage = 'en';

        // Language translations
        const translations = {
            en: {
                title: "Admin Settings Panel",
                darkMode: "Dark Mode",
                lightMode: "Light Mode",
                multiLanguage: "Multi-language Support",
                userManagement: "User Management",
                notifications: "Notifications Settings",
                uiCustomization: "UI Customization",
                dataStorage: "Data & Storage",
                security: "Security Settings",
                performance: "Performance Settings"
            },
            ar: {
                title: "لوحة إعدادات المشرف",
                darkMode: "الوضع الليلي",
                lightMode: "الوضع النهاري",
                multiLanguage: "دعم تعدد اللغات",
                userManagement: "إدارة المستخدمين",
                notifications: "إعدادات التنبيهات",
                uiCustomization: "تخصيص الواجهة",
                dataStorage: "البيانات والتخزين",
                security: "إعدادات الأمان",
                performance: "إعدادات الأداء"
            },
            fr: {
                title: "Panneau de Configuration Admin",
                darkMode: "Mode Sombre",
                lightMode: "Mode Clair",
                multiLanguage: "Support Multi-langue",
                userManagement: "Gestion des Utilisateurs",
                notifications: "Paramètres de Notifications",
                uiCustomization: "Personnalisation UI",
                dataStorage: "Données et Stockage",
                security: "Paramètres de Sécurité",
                performance: "Paramètres de Performance"
            }
        };

        // Initialize the application
        document.addEventListener('DOMContentLoaded', function() {
            initializeTheme();
            initializeNavigation();
            initializeModals();
            initializeFormHandlers();
            initializePerformanceMetrics();
            loadUserPreferences();
        });

        // Theme management
        function initializeTheme() {
            const themeToggle = document.getElementById('themeToggle');
            const themeText = document.getElementById('themeText');
            const sunIcon = document.querySelector('.sun-icon');
            const moonIcon = document.querySelector('.moon-icon');

            themeToggle.addEventListener('click', function() {
                currentTheme = currentTheme === 'light' ? 'dark' : 'light';
                document.documentElement.setAttribute('data-theme', currentTheme);
                
                if (currentTheme === 'dark') {
                    sunIcon.style.display = 'none';
                    moonIcon.style.display = 'block';
                    themeText.textContent = 'Light Mode';
                } else {
                    sunIcon.style.display = 'block';
                    moonIcon.style.display = 'none';
                    themeText.textContent = 'Dark Mode';
                }
                
                // Save theme preference (in a real app, this would be saved to localStorage or database)
                console.log(`Theme changed to: ${currentTheme}`);
                showNotification('Theme updated successfully!', 'success');
            });
        }

        // Navigation management
        function initializeNavigation() {
            const sidebarItems = document.querySelectorAll('.sidebar-item');
            const contentSections = document.querySelectorAll('.content-section');

            sidebarItems.forEach(item => {
                item.addEventListener('click', function() {
                    // Remove active class from all items
                    sidebarItems.forEach(si => si.classList.remove('active'));
                    contentSections.forEach(cs => cs.classList.remove('active'));

                    // Add active class to clicked item and corresponding section
                    this.classList.add('active');
                    const sectionId = this.getAttribute('data-section');
                    document.getElementById(sectionId).classList.add('active');
                });
            });
        }

        // Modal management
        function initializeModals() {
            const addUserBtn = document.getElementById('addUserBtn');
            const userModal = document.getElementById('userModal');
            const closeModal = document.getElementById('closeModal');
            const cancelBtn = document.getElementById('cancelBtn');

            if (addUserBtn) {
                addUserBtn.addEventListener('click', function() {
                    userModal.style.display = 'block';
                });
            }

            if (closeModal) {
                closeModal.addEventListener('click', function() {
                    userModal.style.display = 'none';
                });
            }

            if (cancelBtn) {
                cancelBtn.addEventListener('click', function() {
                    userModal.style.display = 'none';
                });
            }

            // Close modal when clicking outside
            window.addEventListener('click', function(event) {
                if (event.target === userModal) {
                    userModal.style.display = 'none';
                }
            });
        }

        // Form handlers
        function initializeFormHandlers() {
            const userForm = document.getElementById('userForm');
            const languageSelector = document.getElementById('languageSelector');
            const imageQuality = document.getElementById('imageQuality');
            const qualityValue = document.getElementById('qualityValue');
            const primaryColor = document.getElementById('primaryColor');
            const userSearch = document.getElementById('userSearch');

            // User form submission
            if (userForm) {
                userForm.addEventListener('submit', function(e) {
                    e.preventDefault();
                    const formData = new FormData(userForm);
                    console.log('Creating user:', Object.fromEntries(formData));
                    showNotification('User created successfully!', 'success');
                    document.getElementById('userModal').style.display = 'none';
                    userForm.reset();
                    // In a real app, you would add the user to the table
                });
            }

            // Language selector
            if (languageSelector) {
                languageSelector.addEventListener('change', function() {
                    currentLanguage = this.value;
                    console.log(`Language changed to: ${currentLanguage}`);
                    showNotification('Language updated successfully!', 'success');
                    // In a real app, this would update the entire UI language
                });
            }

            // Image quality slider
            if (imageQuality && qualityValue) {
                imageQuality.addEventListener('input', function() {
                    qualityValue.textContent = this.value + '%';
                    document.querySelector('.progress-fill').style.width = this.value + '%';
                });
            }

            // Color picker
            if (primaryColor) {
                primaryColor.addEventListener('change', function() {
                    document.documentElement.style.setProperty('--primary-color', this.value);
                    showNotification('Primary color updated!', 'success');
                });
            }

            // User search
            if (userSearch) {
                userSearch.addEventListener('input', function() {
                    const searchTerm = this.value.toLowerCase();
                    const tableRows = document.querySelectorAll('#usersTableBody tr');
                    
                    tableRows.forEach(row => {
                        const text = row.textContent.toLowerCase();
                        if (text.includes(searchTerm)) {
                            row.style.display = '';
                        } else {
                            row.style.display = 'none';
                        }
                    });
                });
            }
        }

        // Performance metrics simulation
        function initializePerformanceMetrics() {
            const cpuUsage = document.getElementById('cpuUsage');
            const ramUsage = document.getElementById('ramUsage');
            const diskUsage = document.getElementById('diskUsage');
            const dbQueries = document.getElementById('dbQueries');

            // Simulate real-time updates
            setInterval(function() {
                if (cpuUsage) cpuUsage.textContent = Math.floor(Math.random() * 40 + 20) + '%';
                if (ramUsage) ramUsage.textContent = Math.floor(Math.random() * 30 + 50) + '%';
                if (diskUsage) diskUsage.textContent = Math.floor(Math.random() * 20 + 40) + '%';
                if (dbQueries) dbQueries.textContent = (Math.random() * 2 + 0.8).toFixed(1) + 'k';
            }, 5000);
        }

        // Load user preferences
        function loadUserPreferences() {
            // In a real application, this would load from a database
            console.log('Loading user preferences...');
            
            // Simulate loading preferences
            setTimeout(() => {
                console.log('User preferences loaded');
            }, 1000);
        }

        // Utility function to show notifications
        function showNotification(message, type = 'success') {
            const notification = document.createElement('div');
            notification.className = `notification ${type}`;
            notification.textContent = message;
            
            document.body.appendChild(notification);
            
            setTimeout(() => {
                notification.remove();
            }, 3000);
        }

        // Save all settings
        function saveAllSettings() {
            showNotification('All settings saved successfully!', 'success');
        }

        // Export settings
        function exportSettings() {
            const settings = {
                theme: currentTheme,
                language: currentLanguage,
                timestamp: new Date().toISOString()
            };
            
            const dataStr = JSON.stringify(settings, null, 2);
            const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
            
            const exportFileDefaultName = 'settings-export.json';
            const linkElement = document.createElement('a');
            linkElement.setAttribute('href', dataUri);
            linkElement.setAttribute('download', exportFileDefaultName);
            linkElement.click();
            
            showNotification('Settings exported successfully!', 'success');
        }

        // Import settings
        function importSettings() {
            const input = document.createElement('input');
            input.type = 'file';
            input.accept = '.json';
            
            input.onchange = function(event) {
                const file = event.target.files[0];
                if (file) {
                    const reader = new FileReader();
                    reader.onload = function(e) {
                        try {
                            const settings = JSON.parse(e.target.result);
                            console.log('Importing settings:', settings);
                            showNotification('Settings imported successfully!', 'success');
                        } catch (error) {
                            showNotification('Error importing settings!', 'error');
                        }
                    };
                    reader.readAsText(file);
                }
            };
            
            input.click();
        }

        // Add event listeners for buttons
        document.addEventListener('click', function(e) {
            if (e.target.textContent?.includes('Save') || e.target.textContent?.includes('Apply')) {
                showNotification('Settings saved successfully!', 'success');
            }
            
            if (e.target.textContent?.includes('Create Backup')) {
                showNotification('Backup created successfully!', 'success');
            }
            
            if (e.target.textContent?.includes('Clear All Cache')) {
                showNotification('Cache cleared successfully!', 'success');
            }
        });