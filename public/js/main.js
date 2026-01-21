// public/js/main.js - Main Application Logic
document.addEventListener('DOMContentLoaded', () => {
    // Password visibility toggle
    document.querySelectorAll('.password-toggle').forEach(button => {
        button.addEventListener('click', (e) => {
            const targetId = e.target.dataset.target;
            const passwordField = document.getElementById(targetId);
            
            if (passwordField.type === 'password') {
                passwordField.type = 'text';
                e.target.textContent = 'Hide';
            } else {
                passwordField.type = 'password';
                e.target.textContent = 'Show';
            }
        });
    });
    // Add to public/js/main.js
    const footerStats = document.querySelector('.footer-stats');
    if (footerStats) {
        loadFooterStats();
    }
    
    // Auto-hide success message
    const successMessage = document.querySelector('.success-message');
    if (successMessage) {
        setTimeout(() => {
            successMessage.style.opacity = '0';
            setTimeout(() => successMessage.remove(), 300);
        }, 5000);
    }

    // Card click handlers
    document.querySelectorAll('.account-card').forEach(card => {
        card.addEventListener('click', (e) => {
            // Don't redirect if clicking on carousel controls or buttons
            if (e.target.closest('.carousel-indicator') || 
                e.target.closest('.btn') ||
                e.target.tagName === 'BUTTON') {
                return;
            }
            
            const accountId = card.dataset.accountId;
            if (accountId) {
                window.location.href = `/account/${accountId}`;
            }
        });
    });
    
    // Delete account confirmation
    document.querySelectorAll('.delete-account').forEach(button => {
        button.addEventListener('click', async (e) => {
            e.stopPropagation();
            
            if (!confirm('Are you sure you want to delete this account? This action cannot be undone.')) {
                return;
            }
            
            const accountId = button.dataset.accountId;
            
            try {
                const response = await fetch(`/api/account/${accountId}`, {
                    method: 'DELETE',
                    headers: {
                        'Content-Type': 'application/json'
                    }
                });
                
                if (response.ok) {
                    window.location.href = '/?success=deleted';
                } else {
                    const error = await response.json();
                    alert(`Error: ${error.error}`);
                }
            } catch (error) {
                alert('Failed to delete account. Please try again.');
            }
        });
    });
    
    // Success message auto-hide
    const successMessage = document.querySelector('.success-message');
    if (successMessage) {
        setTimeout(() => {
            successMessage.style.opacity = '0';
            setTimeout(() => successMessage.remove(), 300);
        }, 5000);
    }
});

async function loadFooterStats() {
    try {
        const response = await fetch('/api/stats');
        if (response.ok) {
            const stats = await response.json();
            updateFooterStats(stats);
        }
    } catch (error) {
        console.log('Could not load statistics');
    }
}

function updateFooterStats(stats) {
    const totalAccounts = document.getElementById('total-accounts');
    const totalImages = document.getElementById('total-images');
    
    if (totalAccounts) totalAccounts.textContent = stats.totalAccounts || '0';
    if (totalImages) totalImages.textContent = stats.totalImages || '0';
}