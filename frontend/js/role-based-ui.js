// ===================================
// ROLE-BASED UI CONTROLLER
// ===================================

class RoleBasedUI {
    constructor() {
        this.role = localStorage.getItem('userRole');
        this.user = JSON.parse(localStorage.getItem('user'));
        this.token = localStorage.getItem('token');
        this.init();
    }

    init() {
        console.log('Initializing Role-Based UI...');
        console.log('Current role:', this.role);
        console.log('User logged in:', !!this.token);
        
        this.setupRoleBasedUI();
        this.setupNavbar();
        this.addSecurityChecks();
    }

    setupRoleBasedUI() {
        if (!this.token) {
            // User not logged in - show default UI
            this.showGuestUI();
            return;
        }

        if (this.role === 'buyer') {
            this.showBuyerUI();
        } else if (this.role === 'seller') {
            this.showSellerUI();
        } else {
            console.error('Unknown role:', this.role);
            this.showGuestUI();
        }
    }

    showGuestUI() {
        console.log('Showing guest UI');
        // Hide role-specific elements
        this.hideElement('.buyer-only');
        this.hideElement('.seller-only');
        this.hideElement('.user-only');
        this.showElement('.guest-only');
    }

    showBuyerUI() {
        console.log('Showing buyer UI');
        // Show buyer elements
        this.showElement('.buyer-only');
        this.showElement('.user-only');
        // Hide seller elements
        this.hideElement('.seller-only');
        this.hideElement('.guest-only');
        
        // Update page content for buyers
        this.updateBuyerContent();
    }

    showSellerUI() {
        console.log('Showing seller UI');
        // Show seller elements
        this.showElement('.seller-only');
        this.showElement('.user-only');
        // Hide buyer elements
        this.hideElement('.buyer-only');
        this.hideElement('.guest-only');
        
        // Update page content for sellers
        this.updateSellerContent();
    }

    setupNavbar() {
        const navLinks = document.querySelector('.nav-links');
        const mobileNavLinks = document.querySelector('.mobile-nav-links');
        const navActions = document.querySelector('.nav-actions');

        if (!this.token) {
            // Guest navbar
            this.setupGuestNavbar(navLinks, mobileNavLinks, navActions);
        } else if (this.role === 'buyer') {
            // Buyer navbar
            this.setupBuyerNavbar(navLinks, mobileNavLinks, navActions);
        } else if (this.role === 'seller') {
            // Seller navbar
            this.setupSellerNavbar(navLinks, mobileNavLinks, navActions);
        }
    }

    setupGuestNavbar(navLinks, mobileNavLinks, navActions) {
        if (navLinks) {
            navLinks.innerHTML = `
                <a href="#marketplace" class="nav-link">Marketplace</a>
                <a href="#how-it-works" class="nav-link">How it Works</a>
                <a href="#features" class="nav-link">AI Features</a>
                <a href="#pricing" class="nav-link">Pricing</a>
            `;
        }

        if (mobileNavLinks) {
            mobileNavLinks.innerHTML = `
                <a href="#marketplace" class="mobile-nav-link">Marketplace</a>
                <a href="#how-it-works" class="mobile-nav-link">How it Works</a>
                <a href="#features" class="mobile-nav-link">AI Features</a>
                <a href="#pricing" class="mobile-nav-link">Pricing</a>
            `;
        }

        if (navActions) {
            navActions.innerHTML = `
                <button class="btn btn-ghost" onclick="window.location.href='login.html'">
                    <i class="fa-regular fa-user"></i> Login
                </button>
                <button class="btn btn-glow" onclick="window.location.href='register.html'">
                    <i class="fa-solid fa-user-plus"></i> Register
                </button>
            `;
        }
    }

    setupBuyerNavbar(navLinks, mobileNavLinks, navActions) {
        if (navLinks) {
            navLinks.innerHTML = `
                <a href="#marketplace" class="nav-link">Marketplace</a>
                <a href="post-demand.html" class="nav-link buyer-only">Post Demand</a>
                <a href="profile.html" class="nav-link">Profile</a>
            `;
        }

        if (mobileNavLinks) {
            mobileNavLinks.innerHTML = `
                <a href="#marketplace" class="mobile-nav-link">Marketplace</a>
                <a href="post-demand.html" class="mobile-nav-link buyer-only">Post Demand</a>
                <a href="profile.html" class="mobile-nav-link">Profile</a>
            `;
        }

        if (navActions) {
            navActions.innerHTML = `
                <button class="btn btn-glow" onclick="window.location.href='post-demand.html'">
                    <i class="fa-solid fa-plus"></i> Post Demand
                </button>
                <button class="btn btn-ghost" onclick="logout()">
                    <i class="fa-solid fa-sign-out-alt"></i> Logout
                </button>
            `;
        }
    }

    setupSellerNavbar(navLinks, mobileNavLinks, navActions) {
        if (navLinks) {
            navLinks.innerHTML = `
                <a href="seller-dashboard.html" class="nav-link seller-only">Seller Dashboard</a>
                <a href="#marketplace" class="nav-link">Browse Demands</a>
                <a href="profile.html" class="nav-link">Profile</a>
            `;
        }

        if (mobileNavLinks) {
            mobileNavLinks.innerHTML = `
                <a href="seller-dashboard.html" class="mobile-nav-link seller-only">Seller Dashboard</a>
                <a href="#marketplace" class="mobile-nav-link">Browse Demands</a>
                <a href="profile.html" class="mobile-nav-link">Profile</a>
            `;
        }

        if (navActions) {
            navActions.innerHTML = `
                <button class="btn btn-glow" onclick="window.location.href='seller-dashboard.html'">
                    <i class="fa-solid fa-dashboard"></i> Dashboard
                </button>
                <button class="btn btn-ghost" onclick="logout()">
                    <i class="fa-solid fa-sign-out-alt"></i> Logout
                </button>
            `;
        }
    }

    updateBuyerContent() {
        // Update page title and content for buyers
        const heroTitle = document.querySelector('.hero-title');
        if (heroTitle) {
            heroTitle.innerHTML = `
                <span class="title-line slide-up">Find What You Need.</span>
                <span class="title-line gradient-text slide-up">Let Sellers Compete.</span>
            `;
        }

        // Show buyer-specific sections
        this.showElement('.buyer-section');
        this.hideElement('.seller-section');
    }

    updateSellerContent() {
        // Update page title and content for sellers
        const heroTitle = document.querySelector('.hero-title');
        if (heroTitle) {
            heroTitle.innerHTML = `
                <span class="title-line slide-up">Find Buyer Demands.</span>
                <span class="title-line gradient-text slide-up">Compete & Win Deals.</span>
            `;
        }

        // Show seller-specific sections
        this.showElement('.seller-section');
        this.hideElement('.buyer-section');
    }

    addSecurityChecks() {
        // Prevent wrong page access
        const currentPage = window.location.pathname.split('/').pop();
        
        if (this.role === 'buyer' && currentPage === 'seller-dashboard.html') {
            console.log('Buyer trying to access seller dashboard - redirecting...');
            window.location.href = 'index.html';
            return;
        }

        if (this.role === 'seller' && currentPage === 'post-demand.html') {
            console.log('Seller trying to access post demand - redirecting...');
            window.location.href = 'index.html';
            return;
        }

        // Add role checks to specific pages
        this.addPageSpecificChecks();
    }

    addPageSpecificChecks() {
        const currentPage = window.location.pathname.split('/').pop();

        // Seller Dashboard - only sellers allowed
        if (currentPage === 'seller-dashboard.html' && this.role !== 'seller') {
            this.redirectToHome('Access denied: Seller dashboard is for sellers only');
            return;
        }

        // Post Demand - only buyers allowed
        if (currentPage === 'post-demand.html' && this.role !== 'buyer') {
            this.redirectToHome('Access denied: Only buyers can post demands');
            return;
        }

        // Profile page - update content based on role
        if (currentPage === 'profile.html') {
            this.updateProfilePage();
        }
    }

    updateProfilePage() {
        const profileTitle = document.querySelector('h1');
        if (profileTitle) {
            if (this.role === 'buyer') {
                profileTitle.textContent = 'Buyer Profile';
            } else if (this.role === 'seller') {
                profileTitle.textContent = 'Seller Profile';
            }
        }
    }

    redirectToHome(message) {
        console.error(message);
        alert(message);
        window.location.href = 'index.html';
    }

    // Utility functions
    showElement(selector) {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => el.style.display = 'block');
    }

    hideElement(selector) {
        const elements = document.querySelectorAll(selector);
        elements.forEach(el => el.style.display = 'none');
    }
}

// Logout function
function logout() {
    console.log('Logging out...');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    localStorage.removeItem('userRole');
    window.location.href = 'index.html';
}

// Initialize role-based UI when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new RoleBasedUI();
});

// Export for use in other scripts
if (typeof module !== 'undefined' && module.exports) {
    module.exports = RoleBasedUI;
}
