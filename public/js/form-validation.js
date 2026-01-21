// public/js/form-validation.js - Form Validation
class FormValidator {
    constructor(formId) {
        this.form = document.getElementById(formId);
        this.fileInput = this.form.querySelector('input[type="file"]');
        this.fileList = this.form.querySelector('.file-list');
        this.maxFiles = 40;
        this.files = [];
        
        this.init();
    }
    
    init() {
        // File input change handler
        this.fileInput.addEventListener('change', (e) => this.handleFileSelect(e));
        
        // Form submission handler
        this.form.addEventListener('submit', (e) => this.validateForm(e));
        
        // Initialize file list display
        this.updateFileList();
    }
    
    handleFileSelect(event) {
        const newFiles = Array.from(event.target.files);
        
        // Check total file count
        if (this.files.length + newFiles.length > this.maxFiles) {
            alert(`Maximum ${this.maxFiles} images allowed`);
            event.target.value = '';
            return;
        }
        
        // Validate file types
        const invalidFiles = newFiles.filter(file => {
            const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
            return !validTypes.includes(file.type);
        });
        
        if (invalidFiles.length > 0) {
            alert('Only image files (JPEG, PNG, GIF, WebP) are allowed');
            event.target.value = '';
            return;
        }
        
        // Add files to array
        this.files.push(...newFiles);
        this.updateFileList();
        event.target.value = '';
    }
    
    updateFileList() {
        this.fileList.innerHTML = '';
        
        this.files.forEach((file, index) => {
            const reader = new FileReader();
            
            reader.onload = (e) => {
                const fileElement = document.createElement('div');
                fileElement.className = 'file-preview';
                fileElement.innerHTML = `
                    <img src="${e.target.result}" alt="${file.name}">
                    <button type="button" class="file-remove" data-index="${index}">×</button>
                `;
                
                // Add remove functionality
                const removeBtn = fileElement.querySelector('.file-remove');
                removeBtn.addEventListener('click', () => this.removeFile(index));
                
                this.fileList.appendChild(fileElement);
            };
            
            reader.readAsDataURL(file);
        });
        
        // Update hidden input with file data
        this.updateFileDataInput();
    }
    
    removeFile(index) {
        this.files.splice(index, 1);
        this.updateFileList();
    }
    
    updateFileDataInput() {
        // Create FormData and append files
        const formData = new FormData();
        this.files.forEach((file, index) => {
            formData.append(`images[${index}]`, file);
        });
        
        // Store FormData reference
        this.formData = formData;
    }
    
    validateForm(event) {
        // Client-side validation
        const email = this.form.querySelector('#email').value;
        const googlePassword = this.form.querySelector('#google_password').value;
        const moontonPassword = this.form.querySelector('#moonton_password').value;
        const secondaryPassword = this.form.querySelector('#secondary_password').value;
        
        // Check required fields
        if (!email || !googlePassword || !moontonPassword || !secondaryPassword) {
            alert('Please fill in all required fields');
            event.preventDefault();
            return;
        }
        
        // Check email format
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email)) {
            alert('Please enter a valid email address');
            event.preventDefault();
            return;
        }
        
        // Check minimum files
        if (this.files.length === 0) {
            alert('Please upload at least one image');
            event.preventDefault();
            return;
        }
    }
}

// Initialize form validation
document.addEventListener('DOMContentLoaded', () => {
    const form = document.getElementById('addAccountForm');
    if (form) {
        new FormValidator('addAccountForm');
    }
});