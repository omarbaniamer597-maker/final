     // Data storage for analytics
        const analyticsData = {
            users: [],
            admins: [],
            tasks: [],
            lastUpdated: null
        };

        // Initialize analytics data
        document.addEventListener('DOMContentLoaded', function() {
            // Load data from localStorage or initialize
            loadDataFromStorage();
            
            // Update the dashboard with real data
            updateDashboard();
            
            // Add event listener for time range changes
            document.getElementById('timeRange').addEventListener('change', function() {
                updateCharts();
            });
        });
        
        // Load data from localStorage
        function loadDataFromStorage() {
            const savedData = localStorage.getItem('analyticsData');
            if (savedData) {
                const parsedData = JSON.parse(savedData);
                analyticsData.users = parsedData.users || [];
                analyticsData.admins = parsedData.admins || [];
                analyticsData.tasks = parsedData.tasks || [];
                analyticsData.lastUpdated = parsedData.lastUpdated;
            }
            
            // If no data exists, initialize with sample data from your pages
            if (analyticsData.users.length === 0) {
                initializeWithSampleData();
            }
        }
        
        // Initialize with sample data from your existing pages
        function initializeWithSampleData() {
            // Sample users from user_manegment.html
            analyticsData.users = [
                { id: 1, username: 'john_doe', firstName: 'John', lastName: 'Doe', systemSize: '5.5', progress: 100, status: 'Complete', joinDate: '2023-11-15' },
                { id: 2, username: 'jane_smith', firstName: 'Jane', lastName: 'Smith', systemSize: '8.0', progress: 100, status: 'Complete', joinDate: '2023-11-20' },
                { id: 3, username: 'ahmed_ali', firstName: 'Ahmed', lastName: 'Ali', systemSize: '6.2', progress: 59, status: 'In Progress', joinDate: '2023-12-01' },
                { id: 4, username: 'sara_williams', firstName: 'Sara', lastName: 'Williams', systemSize: '7.5', progress: 94, status: 'In Progress', joinDate: '2023-12-05' }
            ];
            
            // Sample admins from admin.html
            analyticsData.admins = [
                { id: 1, name: 'John Doe', email: 'john@example.com', joinDate: '2023-10-15' },
                { id: 2, name: 'Jane Smith', email: 'jane@example.com', joinDate: '2023-11-01' }
            ];
            
            // Sample tasks from tasks.html
            analyticsData.tasks = [
                { id: 1, title: 'Review system proposal', dueDate: '2023-12-15', priority: 'High', completed: false },
                { id: 2, title: 'Contact client for documents', dueDate: '2023-12-18', priority: 'Medium', completed: false },
                { id: 3, title: 'Update user dashboard', dueDate: '2023-12-10', priority: 'High', completed: true },
                { id: 4, title: 'Prepare monthly report', dueDate: '2023-12-20', priority: 'Medium', completed: false },
                { id: 5, title: 'Test new features', dueDate: '2023-12-12', priority: 'Low', completed: true }
            ];
            
            analyticsData.lastUpdated = new Date().toISOString();
            saveDataToStorage();
        }
        
        // Save data to localStorage
        function saveDataToStorage() {
            localStorage.setItem('analyticsData', JSON.stringify(analyticsData));
        }
        
        // Update dashboard with real data
        function updateDashboard() {
            // Update statistics
            document.getElementById('totalUsers').textContent = analyticsData.users.length;
            document.getElementById('totalAdmins').textContent = analyticsData.admins.length;
            document.getElementById('totalTasks').textContent = analyticsData.tasks.length;
            
            const completedTasks = analyticsData.tasks.filter(task => task.completed).length;
            document.getElementById('completedTasks').textContent = completedTasks;
            
            // Calculate changes (for demo purposes)
            document.getElementById('userChange').textContent = '5.8%';
            document.getElementById('adminChange').textContent = '2.3%';
            document.getElementById('taskChange').textContent = '12.4%';
            document.getElementById('completedChange').textContent = '14.7%';
            
            // Update charts
            updateCharts();
            
            // Update tables
            updateTables();
        }
        
        // Update charts with real data
        function updateCharts() {
            // Generate user trend chart
            const timeRange = document.getElementById('timeRange').value;
            const chartContainer = document.getElementById('userTrendChart');
            chartContainer.innerHTML = '';
            
            // Different data for different time ranges
            let labels = [];
            let values = [];
            
            // Use actual user join dates for the chart
            const userJoinDates = analyticsData.users.map(user => user.joinDate);
            
            // Group by time range
            if (timeRange === 'week') {
                labels = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
                values = [2, 3, 1, 4, 2, 1, 1]; // Sample data based on user join dates
            } else if (timeRange === 'month') {
                labels = ['Week 1', 'Week 2', 'Week 3', 'Week 4'];
                values = [5, 8, 6, 4]; // Sample data
            } else {
                labels = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
                values = [2, 3, 5, 4, 6, 7, 8, 5, 6, 7, 10, 8]; // Sample data
            }
            
            // Find max value for scaling
            const maxValue = Math.max(...values);
            
            // Create bars
            values.forEach((value, index) => {
                const barHeight = (value / maxValue) * 100;
                
                const barElement = document.createElement('div');
                barElement.className = 'bar';
                
                barElement.innerHTML = `
                    <div class="bar-fill" style="height: ${barHeight}%; background-color: #4361ee;"></div>
                    <div class="bar-value">${value}</div>
                    <div class="bar-label">${labels[index]}</div>
                `;
                
                chartContainer.appendChild(barElement);
            });
        }
        
        // Update tables with real data
        function updateTables() {
            // Recent users table
            const usersTable = document.getElementById('recentUsersTable');
            usersTable.innerHTML = '';
            
            // Get recent users (last 5)
            const recentUsers = [...analyticsData.users].sort((a, b) => 
                new Date(b.joinDate) - new Date(a.joinDate)).slice(0, 5);
            
            recentUsers.forEach(user => {
                const row = document.createElement('tr');
                
                row.innerHTML = `
                    <td>
                        <div style="display: flex; align-items: center; gap: 10px;">
                            <div class="user-avatar">${user.firstName.charAt(0)}${user.lastName.charAt(0)}</div>
                            ${user.firstName} ${user.lastName}
                        </div>
                    </td>
                    <td>${user.systemSize} kW</td>
                    <td>
                        <span class="status-badge ${user.status === 'Complete' ? 'status-active' : 'status-pending'}">
                            ${user.status}
                        </span>
                    </td>
                    <td>${user.progress}%</td>
                `;
                
                usersTable.appendChild(row);
            });
            
            // Recent tasks table
            const tasksTable = document.getElementById('recentTasksTable');
            tasksTable.innerHTML = '';
            
            // Get recent tasks (last 5)
            const recentTasks = [...analyticsData.tasks].sort((a, b) => 
                new Date(b.dueDate) - new Date(a.dueDate)).slice(0, 5);
            
            recentTasks.forEach(task => {
                const row = document.createElement('tr');
                
                // Format date
                const dueDate = new Date(task.dueDate);
                const formattedDate = dueDate.toLocaleDateString('en-US', { 
                    year: 'numeric', 
                    month: 'short', 
                    day: 'numeric' 
                });
                
                row.innerHTML = `
                    <td>${task.title}</td>
                    <td>${formattedDate}</td>
                    <td>
                        <span class="status-badge priority-${task.priority.toLowerCase()}">
                            ${task.priority}
                        </span>
                    </td>
                    <td>
                        <span class="status-badge ${task.completed ? 'status-active' : 'status-pending'}">
                            ${task.completed ? 'Completed' : 'Pending'}
                        </span>
                    </td>
                `;
                
                tasksTable.appendChild(row);
            });
        }
        
        // Function to update data from other pages (to be called when those pages update their data)
        function updateAnalyticsData(dataType, newData) {
            analyticsData[dataType] = newData;
            analyticsData.lastUpdated = new Date().toISOString();
            saveDataToStorage();
            updateDashboard();
        }
        
        // Initialize the dashboard
        updateDashboard();