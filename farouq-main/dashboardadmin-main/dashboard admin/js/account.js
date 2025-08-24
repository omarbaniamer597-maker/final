        // Enhanced form validation and submission
        document.getElementById('registrationForm').addEventListener('submit', function(e) {
            e.preventDefault();
            
            const submitBtn = document.getElementById('submitBtn');
            const loading = document.getElementById('loading');
            const successMsg = document.getElementById('successMessage');
            const errorMsg = document.getElementById('errorMessage');
            const errorText = document.getElementById('errorText');
            
            // Hide previous messages
            successMsg.style.display = 'none';
            errorMsg.style.display = 'none';
            
            // Get form data
            const formData = {
                firstName: document.getElementById('firstName').value.trim(),
                lastName: document.getElementById('lastName').value.trim(),
                email: document.getElementById('email').value.trim(),
                phone: document.getElementById('phone').value.trim(),
                password: document.getElementById('password').value
            };
            
            // Advanced validation
            const validation = validateForm(formData);
            if (!validation.isValid) {
                errorText.textContent = validation.message;
                errorMsg.style.display = 'block';
                return;
            }
            
            // Show loading state
            submitBtn.style.display = 'none';
            loading.style.display = 'flex';
            
            // Simulate API call
            setTimeout(() => {
                loading.style.display = 'none';
                submitBtn.style.display = 'block';
                successMsg.style.display = 'block';
                
                // Mark inputs as successful
                document.querySelectorAll('.form-input').forEach(input => {
                    input.classList.add('success');
                });
                
                console.log('Registration Data:', formData);
                
                // Reset form after delay
                setTimeout(() => {
                    document.getElementById('registrationForm').reset();
                    document.querySelectorAll('.form-input').forEach(input => {
                        input.classList.remove('success', 'error');
                    });
                    successMsg.style.display = 'none';
                }, 4000);
            }, 2000);
        });
        
        // Enhanced form validation
        function validateForm(data) {
            // Name validation
            if (!data.firstName || data.firstName.length < 2) {
                return { isValid: false, message: 'First name must be at least 2 characters long' };
            }
            
            if (!data.lastName || data.lastName.length < 2) {
                return { isValid: false, message: 'Last name must be at least 2 characters long' };
            }
            
            // Email validation
            const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
            if (!emailRegex.test(data.email)) {
                return { isValid: false, message: 'Please enter a valid email address' };
            }
            
            // Phone validation
            const phoneRegex = /^[\+]?[(]?[\+]?\d{3}\)?[-\s\.]?\d{3}[-\s\.]?\d{4,6}$/;
            if (!phoneRegex.test(data.phone)) {
                return { isValid: false, message: 'Please enter a valid phone number' };
            }
            
            // Password validation
            if (data.password.length < 8) {
                return { isValid: false, message: 'Password must be at least 8 characters long' };
            }
            
            if (!/(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(data.password)) {
                return { isValid: false, message: 'Password must contain uppercase, lowercase, and numbers' };
            }
            
            return { isValid: true, message: 'Valid' };
        }
        
        // Real-time input validation
        document.querySelectorAll('.form-input').forEach(input => {
            input.addEventListener('blur', function() {
                validateInput(this);
            });
            
            input.addEventListener('input', function() {
                this.classList.remove('error', 'success');
            });
        });
        
        function validateInput(input) {
            const value = input.value.trim();
            let isValid = true;
            
            switch(input.type) {
                case 'email':
                    isValid = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(value);
                    break;
                case 'tel':
                    isValid = /^[\+]?[(]?[\+]?\d{3}\)?[-\s\.]?\d{3}[-\s\.]?\d{4,6}$/.test(value);
                    break;
                case 'password':
                    isValid = value.length >= 8 && /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/.test(value);
                    break;
                default:
                    isValid = value.length >= 2;
            }
            
            input.classList.toggle('error', !isValid && value.length > 0);
            input.classList.toggle('success', isValid && value.length > 0);
        }
        
        // Enhanced Password toggle function
        function togglePassword() {
            const passwordInput = document.getElementById('password');
            const toggleBtn = document.querySelector('.password-toggle');
            const toggleIcon = document.querySelector('.password-toggle i');
            
            if (passwordInput.type === 'password') {
                passwordInput.type = 'text';
                toggleIcon.className = 'fas fa-eye-slash';
                toggleBtn.classList.add('active');
                toggleBtn.title = 'Hide password';
                
                // Add visual feedback
                passwordInput.style.letterSpacing = 'normal';
            } else {
                passwordInput.type = 'password';
                toggleIcon.className = 'fas fa-eye';
                toggleBtn.classList.remove('active');
                toggleBtn.title = 'Show password';
                
                // Reset letter spacing for hidden password
                passwordInput.style.letterSpacing = '';
            }
            
            // Add a subtle shake animation when toggled
            toggleBtn.style.animation = 'toggleShake 0.3s ease-in-out';
            setTimeout(() => {
                toggleBtn.style.animation = '';
            }, 300);
        }
        
        // Show login message
        function showLogin() {
            alert('🔐 Login functionality would be implemented here!\n\n✨ This would redirect to the login page.');
        }
        
        // Enhanced interactive effects
        document.querySelectorAll('.form-input').forEach(input => {
            input.addEventListener('focus', function() {
                this.closest('.form-group').style.transform = 'translateX(5px)';
            });
            
            input.addEventListener('blur', function() {
                this.closest('.form-group').style.transform = 'translateX(0)';
            });
        });
        
        // Welcome animation on page load
        window.addEventListener('load', function() {
            document.querySelector('.form-container').style.animation = 'slideInUp 0.8s ease-out';
        });
        
        // Add CSS for toggle animation
        const style = document.createElement('style');
        style.textContent = `
            @keyframes slideInUp {
                from {
                    transform: translateY(50px);
                    opacity: 0;
                }
                to {
                    transform: translateY(0);
                    opacity: 1;
                }
            }
            
            @keyframes toggleShake {
                0%, 100% { transform: translateX(0); }
                25% { transform: translateX(-2px); }
                75% { transform: translateX(2px); }
            }
        `;
        document.head.appendChild(style);