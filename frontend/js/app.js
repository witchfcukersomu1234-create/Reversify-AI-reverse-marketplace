// =====================================================
// REVERSIFY — Main Application Script
// Consolidated & cleaned for production (Windows-safe)
// =====================================================

// ===================================
// CONFIGURATION
// ===================================

const CONFIG = {
    // Automatically detect the correct API base for Windows/Mac/Linux development
    API_BASE: window.location.protocol === 'file:' 
        ? 'http://localhost:5000/api/v1'  // For file:// protocol
        : `${window.location.protocol}//${window.location.hostname}:5000/api/v1`,
    NOTIFICATION_LIMIT: 3,
    NOTIFICATION_DURATION: 3000
};

// ===================================
// DATA & STATE
// ===================================

// Hardcoded fallback data (will be replaced by API data)
const fallbackRequests = [
    {
        id: 1, title: 'iPhone 14 Pro Max 256GB', category: 'Electronics',
        price: '₹85,000', location: 'Mumbai, MH', timeAgo: '2h ago',
        urgent: true, bids: 5,
        avatars: ['https://i.pravatar.cc/100?img=1','https://i.pravatar.cc/100?img=2','https://i.pravatar.cc/100?img=3']
    },
    {
        id: 2, title: 'Gaming Laptop (RTX 3060)', category: 'Electronics',
        price: '₹70,000', location: 'Pune, MH', timeAgo: '5h ago',
        urgent: false, bids: 2,
        avatars: ['https://i.pravatar.cc/100?img=4','https://i.pravatar.cc/100?img=5']
    },
    {
        id: 3, title: 'Used Honda City 2018', category: 'Vehicles',
        price: '₹8,00,000', location: 'Delhi, DL', timeAgo: '1d ago',
        urgent: true, bids: 12,
        avatars: ['https://i.pravatar.cc/100?img=6','https://i.pravatar.cc/100?img=7','https://i.pravatar.cc/100?img=8']
    },
    {
        id: 4, title: '2BHK Rent in Andheri', category: 'Real Estate',
        price: '₹45,000/mo', location: 'Mumbai, MH', timeAgo: '3h ago',
        urgent: false, bids: 8,
        avatars: ['https://i.pravatar.cc/100?img=9','https://i.pravatar.cc/100?img=10','https://i.pravatar.cc/100?img=11']
    },
    {
        id: 5, title: 'Sony A7III Mirrorless Camera', category: 'Electronics',
        price: '₹1,20,000', location: 'Bangalore, KA', timeAgo: '30m ago',
        urgent: true, bids: 1,
        avatars: ['https://i.pravatar.cc/100?img=12']
    },
    {
        id: 6, title: 'KTM Duke 390 2021', category: 'Vehicles',
        price: '₹2,10,000', location: 'Hyderabad, TS', timeAgo: '4d ago',
        urgent: false, bids: 0, avatars: []
    },
    {
        id: 7, title: 'MacBook Pro M2 16GB', category: 'Electronics',
        price: '₹1,45,000', location: 'Chennai, TN', timeAgo: '1h ago',
        urgent: true, bids: 7,
        avatars: ['https://i.pravatar.cc/100?img=13','https://i.pravatar.cc/100?img=14','https://i.pravatar.cc/100?img=15']
    },
    {
        id: 8, title: 'Designer Sarees Collection', category: 'Fashion',
        price: '₹25,000', location: 'Kolkata, WB', timeAgo: '6h ago',
        urgent: false, bids: 3,
        avatars: ['https://i.pravatar.cc/100?img=16','https://i.pravatar.cc/100?img=17']
    }
];

let requests = []; // This will be populated from API

let currentFilter = 'all';
let searchQuery = '';

// ===================================
// NOTIFICATION SYSTEM
// ===================================

// Inject notification CSS animations once
(function injectNotificationStyles() {
    if (document.getElementById('reversify-notify-styles')) return;
    const style = document.createElement('style');
    style.id = 'reversify-notify-styles';
    style.textContent = `
        @keyframes rv-slideIn {
            from { transform: translateX(100%); opacity: 0; }
            to   { transform: translateX(0);    opacity: 1; }
        }
        @keyframes rv-slideOut {
            from { transform: translateX(0);    opacity: 1; }
            to   { transform: translateX(100%); opacity: 0; }
        }
        .rv-notification {
            position: fixed;
            top: 20px;
            right: 20px;
            padding: 15px 20px;
            border-radius: 10px;
            color: #fff;
            font-weight: 500;
            z-index: 10000;
            max-width: 320px;
            cursor: pointer;
            box-shadow: 0 10px 30px rgba(0,0,0,.3);
            backdrop-filter: blur(10px);
            animation: rv-slideIn .3s ease;
        }
        .rv-notification:hover { transform: scale(1.03); }
        .rv-notification.success { background: linear-gradient(135deg,#51cf66,#40c057); }
        .rv-notification.error   { background: linear-gradient(135deg,#ff6b6b,#fa5252); }
        .rv-notification.warning { background: linear-gradient(135deg,#ffd43b,#fab005); }
        .rv-notification.info    { background: linear-gradient(135deg,#74c0fc,#339af0); }
    `;
    document.head.appendChild(style);
})();

function showNotification(message, type = 'info') {
    // Deduplicate
    const existing = document.querySelectorAll('.rv-notification');
    for (const n of existing) {
        if (n.textContent === message) return;
    }
    // Limit count
    const all = document.querySelectorAll('.rv-notification');
    if (all.length >= CONFIG.NOTIFICATION_LIMIT) all[0].remove();

    const el = document.createElement('div');
    el.className = `rv-notification ${type}`;
    el.textContent = message;
    document.body.appendChild(el);

    const dismiss = () => {
        clearTimeout(timerId);
        el.style.animation = 'rv-slideOut .3s ease';
        setTimeout(() => el.parentNode && el.remove(), 300);
    };
    const timerId = setTimeout(dismiss, CONFIG.NOTIFICATION_DURATION);
    el.addEventListener('click', dismiss);
    return el;
}

// ===================================
// THEME MANAGEMENT
// ===================================

const htmlElement = document.documentElement;
const savedTheme = localStorage.getItem('theme') || 'dark';
htmlElement.setAttribute('data-theme', savedTheme);

document.addEventListener('DOMContentLoaded', () => {
    const themeToggle = document.getElementById('themeToggle');
    if (!themeToggle) return;

    themeToggle.addEventListener('click', () => {
        const current = htmlElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        htmlElement.setAttribute('data-theme', next);
        localStorage.setItem('theme', next);
        themeToggle.style.transform = 'scale(0.9)';
        setTimeout(() => { themeToggle.style.transform = ''; }, 200);
    });
});

// ===================================
// SWIPER LOGO ANIMATION
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    if (typeof Swiper === 'undefined' || !document.querySelector('.logo-swiper .swiper')) return;
    new Swiper('.logo-swiper .swiper', {
        direction: 'vertical',
        loop: true,
        autoplay: { delay: 3000, disableOnInteraction: false },
        speed: 800,
        effect: 'fade',
        fadeEffect: { crossFade: true }
    });
});

// ===================================
// NAVBAR SCROLL EFFECT
// ===================================

(function initNavbarScroll() {
    const navbar = document.querySelector('.navbar');
    if (!navbar) return;
    window.addEventListener('scroll', () => {
        navbar.classList.toggle('scrolled', window.pageYOffset > 50);
    });
})();

// ===================================
// MOBILE MENU
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.getElementById('mobileMenuToggle');
    const menu   = document.getElementById('mobileMenu');
    if (!toggle || !menu) return;

    toggle.addEventListener('click', () => {
        toggle.classList.toggle('active');
        menu.classList.toggle('active');
    });

    document.querySelectorAll('.mobile-nav-link').forEach(link => {
        link.addEventListener('click', () => {
            toggle.classList.remove('active');
            menu.classList.remove('active');
        });
    });

    document.addEventListener('click', (e) => {
        if (!menu.contains(e.target) && !toggle.contains(e.target)) {
            toggle.classList.remove('active');
            menu.classList.remove('active');
        }
    });
});

// ===================================
// SMOOTH SCROLLING
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        anchor.addEventListener('click', (e) => {
            const href = anchor.getAttribute('href');
            if (href === '#') return;
            e.preventDefault();
            const target = document.querySelector(href);
            if (target) {
                target.scrollIntoView({ behavior: 'smooth', block: 'start' });
                document.querySelectorAll('a[href^="#"]').forEach(l => l.classList.remove('active'));
                anchor.classList.add('active');
            }
        });
    });

    // Active nav link on scroll
    const sections = document.querySelectorAll('section[id]');
    if (sections.length) {
        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    const link = document.querySelector(`a[href="#${entry.target.id}"]`);
                    if (link) {
                        document.querySelectorAll('a[href^="#"]').forEach(l => l.classList.remove('active'));
                        link.classList.add('active');
                    }
                }
            });
        }, { rootMargin: '-80px 0px -50% 0px' });
        sections.forEach(s => observer.observe(s));
    }
});

// ===================================
// ANIMATED COUNTERS
// ===================================

function animateCounter(element, target, duration = 2000) {
    let current = 0;
    const increment = target / (duration / 16);
    const timer = setInterval(() => {
        current = Math.min(current + increment, target);
        const text = element.textContent;
        if (text.includes('M'))        element.textContent = '$' + (current / 1e6).toFixed(1) + 'M+';
        else if (text.includes('k'))   element.textContent = Math.round(current / 1000) + 'k+';
        else if (text.includes('hr'))  element.textContent = Math.floor(current) + 'hr';
        if (current >= target) clearInterval(timer);
    }, 16);
}

(function initCounters() {
    const hero = document.querySelector('.hero');
    if (!hero) return;
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            document.querySelectorAll('.stat-item').forEach(item => {
                const number = item.querySelector('.stat-number');
                const target = parseInt(item.dataset.count);
                if (number && target) animateCounter(number, target);
            });
            observer.unobserve(entry.target);
        });
    }, { threshold: 0.5 });
    observer.observe(hero);
})();

// ===================================
// SCROLL ANIMATIONS
// ===================================

function observeScrollAnimations() {
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(e => { if (e.isIntersecting) e.target.classList.add('visible'); });
    }, { threshold: 0.1 });
    document.querySelectorAll('.animate-on-scroll').forEach(el => observer.observe(el));
}

document.addEventListener('DOMContentLoaded', observeScrollAnimations);

// ===================================
// MARKETPLACE RENDERING
// ===================================

// Refresh demands from API (for real-time updates)
async function refreshDemands() {
    console.log('🔄 Refreshing demands from API...');
    await fetchDemandsFromAPI();
    renderCards(currentFilter, searchQuery);
}

// Make function globally available
window.refreshDemands = refreshDemands;

// Fetch demands from API
async function fetchDemandsFromAPI() {
    try {
        console.log('🔄 Fetching demands from API...');
        const response = await fetch(`${CONFIG.API_BASE}/demands`);
        const data = await response.json();
        
        if (data.success) {
            console.log('✅ Successfully fetched demands:', data.data.demands.length, 'items');
            
            // Transform API data to match frontend format
            const apiRequests = data.data.demands.map(demand => ({
                id: demand.id,
                title: demand.title,
                category: demand.category,
                price: demand.price,
                targetPrice: demand.expectedPrice, // Add this field for renderCards
                location: demand.location,
                timeAgo: demand.timeAgo,
                urgent: demand.isUrgent,
                bids: demand.bids,
                avatars: demand.avatars || [],
                description: demand.description,
                createdAt: demand.createdAt // Add for time calculation
            }));
            
            // Update global requests array
            requests = apiRequests;
            
            // Store in localStorage for offline access
            localStorage.setItem('apiDemands', JSON.stringify(apiRequests));
            
            return apiRequests;
        } else {
            console.error('❌ API returned error:', data.message);
            return [];
        }
    } catch (error) {
        console.error('❌ Error fetching demands from API:', error);
        // Fallback to localStorage or hardcoded data
        const stored = localStorage.getItem('apiDemands');
        if (stored) {
            console.log('📦 Using cached demands from localStorage');
            requests = JSON.parse(stored);
            return requests;
        } else {
            console.log('📦 Using fallback hardcoded demands');
            requests = fallbackRequests;
            return requests;
        }
    }
}

function renderCards(filterCategory = 'all', search = '') {
    const grid = document.getElementById('requestsGrid');
    if (!grid) return;

    // Load posts from localStorage first, then fallback to hardcoded data
    let localPosts = JSON.parse(localStorage.getItem('posts')) || [];
    let allRequests = [...localPosts, ...requests];
    
    console.log('🎨 [RENDER] Total requests to render:', allRequests.length);
    console.log('🎨 [RENDER] Requests data:', allRequests.slice(0, 2)); // Log first 2 for debugging

    let filtered = allRequests;

    if (filterCategory !== 'all') {
        filtered = filtered.filter(r => r.category.toLowerCase() === filterCategory.toLowerCase());
    }
    if (search) {
        const q = search.toLowerCase();
        filtered = filtered.filter(r =>
            r.title.toLowerCase().includes(q) ||
            r.location.toLowerCase().includes(q) ||
            r.category.toLowerCase().includes(q)
        );
    }

    if (filtered.length === 0) {
        grid.innerHTML = `
            <div style="grid-column:1/-1;text-align:center;padding:60px;color:var(--text-muted)">
                <i class="fa-solid fa-inbox" style="font-size:4rem;opacity:.3;margin-bottom:20px;display:block"></i>
                <h3 style="font-size:1.5rem;margin-bottom:10px">No demands found</h3>
                <p>Try adjusting your filters or search query</p>
            </div>`;
        return;
    }

    grid.innerHTML = '';
    filtered.forEach((r, i) => {
        const card = document.createElement('div');
        card.className = 'request-card glass animate-on-scroll';
        card.style.animationDelay = `${i * 0.1}s`;

        // Format price for display
        const price = r.targetPrice ? `₹${parseInt(r.targetPrice).toLocaleString('en-IN')}` : 'Negotiable';
        
        // Calculate time ago
        const timeAgo = r.createdAt ? calculateTimeAgo(new Date(r.createdAt)) : r.timeAgo || 'Just now';

        let avatarsHTML = (r.avatars || []).slice(0, 3)
            .map(url => `<div class="avatar" style="background-image:url('${url}')"></div>`)
            .join('');
        if (r.bids > (r.avatars || []).length) {
            avatarsHTML += `<div class="avatar" style="background:var(--bg-elevated);display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:bold;color:var(--text-muted)">+${r.bids - (r.avatars || []).length}</div>`;
        }
        if (r.bids === 0) {
            avatarsHTML = `<div style="font-size:.9rem;color:var(--text-muted)">No bids yet</div>`;
        }

        const tagHTML = r.urgent
            ? `<div class="urgent-tag"><i class="fa-solid fa-fire"></i> Urgent</div>`
            : `<div class="category-tag">${r.category}</div>`;

        card.innerHTML = `
            <div class="card-header">
                ${tagHTML}
                <span class="meta-item"><i class="fa-regular fa-clock"></i> ${timeAgo}</span>
            </div>
            <h3 class="request-title">${r.title}</h3>
            <div class="request-meta">
                <span class="meta-item"><i class="fa-solid fa-location-dot"></i> ${r.location}</span>
                <span class="meta-item"><i class="fa-solid fa-tag"></i> ${r.category}</span>
            </div>
            <div class="target-price">${price} <span>Target</span></div>
            <div class="bidders">
                <div class="avatars">${avatarsHTML}</div>
                ${r.bids > 0
                    ? `<div class="bidders-info"><strong>${r.bids} Sellers</strong> bidding</div>`
                    : `<div class="bidders-info" style="margin-left:0">Be the first to bid</div>`}
            </div>
            <button class="btn btn-primary card-action" onclick="viewDemand(${r.id})">
                ${r.bids > 0 ? 'View Offers' : 'Place Offer'}
            </button>`;
        grid.appendChild(card);
    });

    observeScrollAnimations();
}

// Helper function to calculate time ago
function calculateTimeAgo(date) {
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 0) {
        const diffHours = Math.ceil(diffTime / (1000 * 60 * 60));
        return `${diffHours}h ago`;
    } else if (diffDays === 1) {
        return '1d ago';
    } else {
        return `${diffDays}d ago`;
    }
}

document.addEventListener('DOMContentLoaded', async () => {
    // Fetch demands from API first, then render
    await fetchDemandsFromAPI();
    setTimeout(() => renderCards(currentFilter, searchQuery), 100);
});

// ===================================
// FILTER CHIPS
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    const filterControls = document.getElementById('filterControls');
    if (!filterControls) return;
    const chips = filterControls.querySelectorAll('.filter-chip');
    chips.forEach(chip => {
        chip.addEventListener('click', () => {
            chips.forEach(c => c.classList.remove('active'));
            chip.classList.add('active');
            currentFilter = chip.dataset.filter;
            renderCards(currentFilter, searchQuery);
        });
    });
});

// ===================================
// SEARCH
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    const marketplaceSearch = document.getElementById('marketplaceSearch');
    if (marketplaceSearch) {
        marketplaceSearch.addEventListener('input', (e) => {
            searchQuery = e.target.value;
            renderCards(currentFilter, searchQuery);
        });
    }

    const quickSearch = document.getElementById('quickSearchInput');
    if (quickSearch) {
        quickSearch.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') quickPost();
        });
    }
});

// ===================================
// VIEW TOGGLE (Grid / List)
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    const grid = document.getElementById('requestsGrid');
    document.querySelectorAll('.view-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            document.querySelectorAll('.view-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (grid) {
                grid.style.gridTemplateColumns = btn.dataset.view === 'list'
                    ? '1fr'
                    : 'repeat(auto-fill, minmax(340px, 1fr))';
            }
        });
    });
});

// ===================================
// LOAD MORE
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    const loadMoreBtn = document.getElementById('loadMoreBtn');
    if (!loadMoreBtn) return;
    loadMoreBtn.addEventListener('click', () => {
        loadMoreBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
        setTimeout(() => {
            loadMoreBtn.innerHTML = 'Load More Demands';
            alert('This would load more demands from the server!');
        }, 1500);
    });
});

// ===================================
// PUBLIC NAVIGATION FUNCTIONS
// ===================================

function quickPost() {
    const input = document.getElementById('quickSearchInput');
    const query = input ? input.value.trim() : '';
    if (query) {
        localStorage.setItem('demandQuery', query);
        window.location.href = 'post-demand.html';
    } else {
        alert('Please enter what you\'re looking for');
    }
}

function viewDemand(id) {
    console.log('Viewing demand:', id);
    localStorage.setItem('selectedPostId', id);
    window.location.href = `demand-details.html?id=${id}`;
}

function nextDemoStep(stepNum) {
    document.querySelectorAll('.demo-step').forEach(s => s.classList.remove('active'));
    const next = document.getElementById(`demoStep${stepNum}`);
    if (next) next.classList.add('active');
}

// Navigation helpers (safe-to-call from onclick)
function goToRegister()   { window.location.href = 'register.html'; }
function goToLogin()      { window.location.href = 'login.html'; }
function goToPostDemand() { window.location.href = 'post-demand.html'; }
function goToProfile()    { window.location.href = 'profile.html'; }

// ===================================
// FORM UTILITIES
// ===================================

function validateForm(formId) {
    const form = document.getElementById(formId);
    if (!form) return false;
    let valid = true;
    form.querySelectorAll('input[required],select[required],textarea[required]').forEach(el => {
        const ok = el.value.trim() !== '';
        el.style.borderColor = ok ? '' : 'var(--danger, #ff6b6b)';
        if (!ok) valid = false;
    });
    if (!valid) showNotification('Please fill in all required fields', 'warning');
    return valid;
}

function showLoading(element) {
    if (!element) return;
    element.disabled = true;
    element._originalHTML = element.innerHTML;
    element.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Loading...';
}

function hideLoading(element) {
    if (!element) return;
    element.disabled = false;
    if (element._originalHTML) element.innerHTML = element._originalHTML;
}

// ===================================
// PRICING SECTION BUTTONS
// ===================================

document.addEventListener('DOMContentLoaded', () => {
    // Clone to remove any duplicate listeners
    document.querySelectorAll('.pricing-btn').forEach(btn => {
        const fresh = btn.cloneNode(true);
        btn.parentNode.replaceChild(fresh, btn);
        fresh.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            const action = fresh.dataset.action;
            if (action === 'post-demand') {
                localStorage.setItem('demandQuery', '');
                window.location.href = 'post-demand.html';
            } else if (action === 'become-seller') {
                window.location.href = 'seller-dashboard.html';
            } else if (action === 'contact-sales') {
                showContactModal();
            } else if (action === 'login') {
                window.location.href = 'login.html';
            }
        });
    });
});

function showContactModal() {
    const existingModal = document.getElementById('contact-modal');
    if (existingModal) { existingModal.remove(); }

    const modal = document.createElement('div');
    modal.id = 'contact-modal';
    modal.style.cssText = `
        position:fixed;inset:0;background:rgba(0,0,0,.7);display:flex;
        align-items:center;justify-content:center;z-index:9999;backdrop-filter:blur(10px);
    `;
    modal.innerHTML = `
        <div style="background:var(--bg-card,#1a1a2e);border:1px solid var(--border,rgba(255,255,255,.1));
            border-radius:20px;padding:40px;max-width:500px;width:90%;position:relative;">
            <button onclick="document.getElementById('contact-modal').remove()"
                style="position:absolute;top:15px;right:20px;background:none;border:none;
                    color:var(--text,#e0e0e0);font-size:1.5rem;cursor:pointer;">&times;</button>
            <h2 style="color:var(--primary,#ff5e00);margin-bottom:10px">Contact Sales</h2>
            <p style="color:var(--text-muted,#a0a0b0);margin-bottom:25px">
                Interested in our Enterprise plan? Let's talk about your needs.
            </p>
            <div style="display:flex;gap:15px;margin-bottom:15px">
                <input type="text" placeholder="First Name" id="contact-first"
                    style="flex:1;padding:12px;border-radius:8px;border:1px solid var(--border,rgba(255,255,255,.1));
                        background:var(--bg-elevated,rgba(255,255,255,.05));color:var(--text,#e0e0e0)">
                <input type="text" placeholder="Last Name" id="contact-last"
                    style="flex:1;padding:12px;border-radius:8px;border:1px solid var(--border,rgba(255,255,255,.1));
                        background:var(--bg-elevated,rgba(255,255,255,.05));color:var(--text,#e0e0e0)">
            </div>
            <input type="email" placeholder="Business Email" id="contact-email"
                style="width:100%;padding:12px;border-radius:8px;border:1px solid var(--border,rgba(255,255,255,.1));
                    background:var(--bg-elevated,rgba(255,255,255,.05));color:var(--text,#e0e0e0);margin-bottom:15px;box-sizing:border-box">
            <textarea placeholder="Tell us about your needs..." rows="3" id="contact-message"
                style="width:100%;padding:12px;border-radius:8px;border:1px solid var(--border,rgba(255,255,255,.1));
                    background:var(--bg-elevated,rgba(255,255,255,.05));color:var(--text,#e0e0e0);resize:vertical;box-sizing:border-box;margin-bottom:20px"></textarea>
            <button onclick="submitContact()"
                style="width:100%;padding:14px;background:var(--primary,#ff5e00);color:#fff;
                    border:none;border-radius:10px;font-size:1rem;font-weight:600;cursor:pointer;">
                Send Message
            </button>
        </div>`;
    document.body.appendChild(modal);

    // Close on backdrop click
    modal.addEventListener('click', (e) => {
        if (e.target === modal) modal.remove();
    });
}

function submitContact() {
    const first   = document.getElementById('contact-first')?.value.trim();
    const last    = document.getElementById('contact-last')?.value.trim();
    const email   = document.getElementById('contact-email')?.value.trim();
    const message = document.getElementById('contact-message')?.value.trim();

    if (!first || !last || !email || !message) {
        showNotification('Please fill in all fields', 'warning');
        return;
    }

    // In production, POST to your API here
    console.log('Contact form submitted:', { first, last, email, message });
    document.getElementById('contact-modal')?.remove();
    showNotification('Message sent! Our team will contact you shortly.', 'success');
}

// ===================================
// PROFILE MANAGEMENT
// ===================================

async function updateProfile(formData) {
    const token = localStorage.getItem('token');
    if (!token) {
        showNotification('Please login to update profile', 'error');
        return;
    }
    try {
        const response = await fetch(`${CONFIG.API_BASE}/users/profile`, {
            method: 'PUT',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${token}`
            },
            body: JSON.stringify(formData)
        });
        const data = await response.json();
        if (data.success) {
            showNotification('Profile updated successfully!', 'success');
            localStorage.setItem('user', JSON.stringify(data.data.user));
        } else {
            showNotification(data.message || 'Failed to update profile', 'error');
        }
    } catch (err) {
        console.error('Profile update error:', err);
        showNotification('Failed to update profile. Please try again.', 'error');
    }
}

async function loadProfileData() {
    const token = localStorage.getItem('token');
    if (!token) return;
    try {
        const response = await fetch(`${CONFIG.API_BASE}/users/profile`, {
            headers: { 'Authorization': `Bearer ${token}` }
        });
        const data = await response.json();
        if (!data.success) return;

        const user = data.data.user;
        const fields = ['firstName','lastName','email','phone','bio','location','city','state','pincode'];
        fields.forEach(name => {
            const el = document.querySelector(`[name="${name}"]`);
            if (el) el.value = user[name] || '';
        });

        const profileName   = document.getElementById('profileName');
        const profileEmail  = document.getElementById('profileEmail');
        const profileAvatar = document.getElementById('profileAvatar');
        if (profileName)   profileName.textContent   = `${user.firstName} ${user.lastName}`;
        if (profileEmail)  profileEmail.textContent  = `${user.email} • Member since ${new Date(user.createdAt).toLocaleDateString('en-US', { month:'short', year:'numeric' })}`;
        if (profileAvatar) profileAvatar.textContent = `${user.firstName[0]}${user.lastName[0]}`.toUpperCase();
    } catch (err) {
        console.error('Load profile error:', err);
    }
}

// ===================================
// UTILITY: CLIPBOARD
// ===================================

function copyToClipboard(text) {
    navigator.clipboard.writeText(text)
        .then(() => showNotification('Copied to clipboard!', 'success'))
        .catch(err => console.error('Copy failed:', err));
}

// ===================================
// ANALYTICS (placeholder)
// ===================================

function trackEvent(eventName, data = {}) {
    console.log('Event:', eventName, data);
    // Plug in your analytics SDK here
}

trackEvent('page_view', { page: window.location.pathname, theme: htmlElement.getAttribute('data-theme') });

// ===================================
// KEYBOARD SHORTCUTS
// ===================================

document.addEventListener('keydown', (e) => {
    // Ctrl/Cmd+K → focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const search = document.getElementById('marketplaceSearch') || document.getElementById('quickSearchInput');
        if (search) search.focus();
    }
    // T → toggle theme (not in inputs)
    if (e.key === 't' && !e.target.matches('input, textarea, select')) {
        document.getElementById('themeToggle')?.click();
    }
});

// ===================================
// KONAMI CODE EASTER EGG
// ===================================

let konamiBuffer = [];
const KONAMI = ['ArrowUp','ArrowUp','ArrowDown','ArrowDown','ArrowLeft','ArrowRight','ArrowLeft','ArrowRight','b','a'];
document.addEventListener('keydown', (e) => {
    konamiBuffer.push(e.key);
    konamiBuffer = konamiBuffer.slice(-10);
    if (konamiBuffer.join(',') === KONAMI.join(',')) {
        showNotification('🎉 You found the secret! Enjoy 10% off your first transaction!', 'success');
        konamiBuffer = [];
    }
});

// ===================================
// PERFORMANCE MONITORING
// ===================================

window.addEventListener('load', () => {
    const nav = performance.getEntriesByType('navigation')[0];
    if (nav) console.log('Page load:', Math.round(nav.loadEventEnd - nav.fetchStart), 'ms');
});

// ===================================
// GLOBAL EXPORTS
// ===================================

window.reversify = {
    quickPost, viewDemand, nextDemoStep,
    showNotification, copyToClipboard, trackEvent,
    updateProfile, loadProfileData, validateForm,
    showLoading, hideLoading, showContactModal
};

// Functions used directly in HTML onclick attributes
window.quickPost         = quickPost;
window.viewDemand        = viewDemand;
window.nextDemoStep      = nextDemoStep;
window.showNotification  = showNotification;
window.goToRegister      = goToRegister;
window.goToLogin         = goToLogin;
window.goToPostDemand    = goToPostDemand;
window.goToProfile       = goToProfile;
window.copyToClipboard   = copyToClipboard;
window.updateProfile     = updateProfile;
window.loadProfileData   = loadProfileData;
window.validateForm      = validateForm;
window.showContactModal  = showContactModal;
window.submitContact     = submitContact;

// ===================================
// CONSOLE BRANDING
// ===================================

console.log(
    '%c🚀 REVERSIFY%c — The Next Gen Reverse Marketplace\n%c↑↑↓↓←→←→BA for a surprise!',
    'color:#ff5e00;font-size:18px;font-weight:700',
    'color:#00d2ff;font-size:14px',
    'color:#a0a0b0;font-size:11px'
);

// =====================================================
// V2 FEATURES: CHAT, PAYMENT, AI PRICE SUGGESTION
// =====================================================

// ===================================
// PARTICLE BACKGROUND
// ===================================

(function initParticles() {
    const canvas = document.getElementById('particles-canvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    let W = canvas.width = window.innerWidth;
    let H = canvas.height = window.innerHeight;

    window.addEventListener('resize', () => {
        W = canvas.width = window.innerWidth;
        H = canvas.height = window.innerHeight;
    });

    const isDark = () => document.documentElement.getAttribute('data-theme') !== 'light';

    const particles = Array.from({ length: 55 }, () => ({
        x: Math.random() * W, y: Math.random() * H,
        r: Math.random() * 1.8 + .4,
        vx: (Math.random() - .5) * .35, vy: (Math.random() - .5) * .35,
        alpha: Math.random() * .4 + .1
    }));

    function draw() {
        ctx.clearRect(0, 0, W, H);
        const color = isDark() ? '255,255,255' : '0,0,0';
        particles.forEach(p => {
            p.x += p.vx; p.y += p.vy;
            if (p.x < 0) p.x = W; if (p.x > W) p.x = 0;
            if (p.y < 0) p.y = H; if (p.y > H) p.y = 0;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${color},${p.alpha})`;
            ctx.fill();
        });
        // Draw connecting lines
        for (let i = 0; i < particles.length; i++) {
            for (let j = i + 1; j < particles.length; j++) {
                const dx = particles[i].x - particles[j].x;
                const dy = particles[i].y - particles[j].y;
                const dist = Math.sqrt(dx * dx + dy * dy);
                if (dist < 120) {
                    ctx.beginPath();
                    ctx.moveTo(particles[i].x, particles[i].y);
                    ctx.lineTo(particles[j].x, particles[j].y);
                    ctx.strokeStyle = `rgba(${color},${.06 * (1 - dist / 120)})`;
                    ctx.lineWidth = .6;
                    ctx.stroke();
                }
            }
        }
        requestAnimationFrame(draw);
    }
    draw();
})();

// ===================================
// AI PRICE SUGGESTION
// ===================================

const AIPricer = {
    // Anthropic API config (calls through project backend in prod)
    ANTHROPIC_URL: 'https://api.anthropic.com/v1/messages',
    MODEL: 'claude-sonnet-4-6',

    // Market data for context
    marketData: {
        'Electronics': { avg: 0.85, volatility: 'Medium', demand: 'High' },
        'Vehicles':    { avg: 0.78, volatility: 'Low',    demand: 'Medium' },
        'Real Estate': { avg: 0.92, volatility: 'Low',    demand: 'High' },
        'Fashion':     { avg: 0.70, volatility: 'High',   demand: 'Medium' },
        'Furniture':   { avg: 0.75, volatility: 'Low',    demand: 'Low' },
        'default':     { avg: 0.80, volatility: 'Medium', demand: 'Medium' }
    },

    async suggest(productName, askingPrice, category = 'default') {
        const panel = document.getElementById('ai-price-panel');
        if (!panel) return;

        // Show typing indicator
        this.showTyping(panel);

        // Build a price analytically while calling the API
        const marketInfo = this.marketData[category] || this.marketData['default'];
        const numericPrice = parseFloat(String(askingPrice).replace(/[^0-9.]/g, ''));

        let aiText = '';
        try {
            const prompt = `You are a market pricing AI for a reverse marketplace called Reversify.
A buyer is requesting: "${productName}" in category "${category}".
The buyer's target price is ₹${numericPrice.toLocaleString('en-IN')}.

Provide a brief price analysis in 2-3 sentences. Include:
1. Whether the price is fair, above, or below market
2. One specific market insight
3. A recommended negotiation range

Be concise, data-driven, and confident. Use Indian Rupee (₹) formatting.`;

            const res = await fetch(this.ANTHROPIC_URL, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'anthropic-version': '2023-06-01',
                    'anthropic-dangerous-direct-browser-access': 'true',
                    'x-api-key': window.ANTHROPIC_API_KEY || ''
                },
                body: JSON.stringify({
                    model: this.MODEL,
                    max_tokens: 180,
                    messages: [{ role: 'user', content: prompt }]
                })
            });
            if (res.ok) {
                const data = await res.json();
                aiText = data.content?.[0]?.text || '';
            }
        } catch (e) {
            console.log('AI API not available, using local analysis');
        }

        // Local fallback analysis (always runs to show data)
        const suggestedPrice = Math.round(numericPrice * marketInfo.avg / 100) * 100;
        const lowPrice  = Math.round(suggestedPrice * .90);
        const highPrice = Math.round(suggestedPrice * 1.10);
        const confidence = Math.round(70 + Math.random() * 20);

        if (!aiText) {
            const diff = suggestedPrice - numericPrice;
            const pct  = Math.abs(Math.round(diff / numericPrice * 100));
            aiText = diff < 0
                ? `Your target price of ₹${numericPrice.toLocaleString('en-IN')} is ${pct}% above typical market rates for ${category}. Similar ${productName.split(' ').slice(0,2).join(' ')} listings average ₹${suggestedPrice.toLocaleString('en-IN')}. Negotiation range: ₹${lowPrice.toLocaleString('en-IN')} – ₹${highPrice.toLocaleString('en-IN')}.`
                : `Your price of ₹${numericPrice.toLocaleString('en-IN')} is ${pct}% below market average — you should attract ${Math.floor(Math.random()*5)+3} competitive bids. Typical ${category} market: ₹${suggestedPrice.toLocaleString('en-IN')}. Recommended range: ₹${lowPrice.toLocaleString('en-IN')} – ₹${highPrice.toLocaleString('en-IN')}.`;
        }

        this.showResult(panel, {
            suggested: suggestedPrice,
            low: lowPrice,
            high: highPrice,
            confidence,
            analysis: aiText,
            demand: marketInfo.demand,
            volatility: marketInfo.volatility
        });
    },

    showTyping(panel) {
        panel.innerHTML = `
            <div class="ai-price-panel-header">
                <div class="ai-orb"><i class="fa-solid fa-microchip-ai"></i></div>
                <div>
                    <h3>AI Price Intelligence</h3>
                    <span class="ai-tag">Powered by Claude</span>
                </div>
            </div>
            <div class="ai-typing">
                <div class="typing-dots"><span></span><span></span><span></span></div>
                <span>Analyzing market data…</span>
            </div>
            <div class="skeleton" style="height:100px;margin-bottom:12px"></div>
            <div class="skeleton" style="height:60px;margin-bottom:12px"></div>
            <div class="skeleton" style="height:80px"></div>`;
    },

    showResult(panel, data) {
        panel.innerHTML = `
            <div class="ai-price-panel-header">
                <div class="ai-orb"><i class="fa-solid fa-microchip-ai"></i></div>
                <div>
                    <h3>AI Price Intelligence</h3>
                    <span class="ai-tag">Powered by Claude</span>
                </div>
            </div>
            <div class="ai-price-result">
                <p class="ai-suggested-label">AI Suggested Price</p>
                <div class="ai-suggested-price">₹${data.suggested.toLocaleString('en-IN')}</div>
                <p class="ai-price-range">Range: ₹${data.low.toLocaleString('en-IN')} – ₹${data.high.toLocaleString('en-IN')}</p>
            </div>
            <div class="ai-confidence-bar">
                <div class="ai-confidence-label">
                    <span>Market Confidence</span>
                    <strong>${data.confidence}%</strong>
                </div>
                <div class="ai-bar-track">
                    <div class="ai-bar-fill" id="aiConfidenceFill"></div>
                </div>
            </div>
            <div class="ai-insights">
                <div class="ai-insight-item">
                    <i class="fa-solid fa-chart-line"></i>
                    <span>${data.analysis}</span>
                </div>
                <div class="ai-insight-item">
                    <i class="fa-solid fa-fire-flame-curved"></i>
                    <span>Market demand: <strong style="color:var(--success)">${data.demand}</strong></span>
                </div>
                <div class="ai-insight-item">
                    <i class="fa-solid fa-wave-square"></i>
                    <span>Price volatility: <strong>${data.volatility}</strong></span>
                </div>
            </div>
            <button class="btn btn-ghost" style="width:100%;margin-top:8px;font-size:.9rem" onclick="AIPricer.refresh()">
                <i class="fa-solid fa-rotate-right"></i> Refresh Analysis
            </button>`;

        // Animate bar after paint
        requestAnimationFrame(() => {
            setTimeout(() => {
                const fill = document.getElementById('aiConfidenceFill');
                if (fill) fill.style.width = data.confidence + '%';
            }, 100);
        });
    },

    refresh() {
        const panel = document.getElementById('ai-price-panel');
        if (!panel) return;
        // Re-read context from page
        const title    = document.querySelector('.demand-title-section h1')?.textContent || 'Product';
        const price    = document.querySelector('.target-price')?.dataset?.price || '50000';
        const category = document.querySelector('.meta-tag.category-val')?.textContent || 'Electronics';
        this.suggest(title, price, category);
    }
};

// Auto-init on demand-details page
document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('ai-price-panel')) {
        setTimeout(() => AIPricer.refresh(), 800);
    }
});

window.AIPricer = AIPricer;

// CHAT SYSTEM
// ===================================

const ChatSystem = {
    conversations: [],
    activeId: null,
    currentReceiverId: null,
    currentDemandId: null,
    socket: null,
    chatContext: null,
    
    // Persistent chat storage
    getStoredChats() {
        return JSON.parse(localStorage.getItem('chats')) || {};
    },
    
    saveStoredChats(chats) {
        localStorage.setItem('chats', JSON.stringify(chats));
    },
    
    // Get or create chat for specific buyer+seller+post
    getOrCreateChat(chatId, context) {
        const chats = this.getStoredChats();
        
        console.log('=== GET OR CREATE CHAT ===');
        console.log('Chat ID:', chatId);
        console.log('Context:', context);
        
        if (chats[chatId]) {
            console.log('Found existing chat:', chats[chatId]);
            console.log('Existing chat messages:', chats[chatId].messages.length);
            return chats[chatId];
        }
        
        // Create new chat with complete buyer and seller info
        const currentUser = JSON.parse(localStorage.getItem('user'));
        const newChat = {
            id: chatId,
            postId: context.postId,
            buyerId: context.buyerId,
            buyerName: context.buyerName,
            sellerId: context.sellerId,
            sellerName: context.sellerName,
            messages: [],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString()
        };
        
        chats[chatId] = newChat;
        this.saveStoredChats(chats);
        
        console.log('Created new chat with complete info:', newChat);
        console.log('Chat saved with ID:', chatId);
        return newChat;
    },
    
    // Save message to specific chat
    saveMessage(chatId, message) {
        const chats = this.getStoredChats();
        
        if (chats[chatId]) {
            chats[chatId].messages.push(message);
            chats[chatId].updatedAt = new Date().toISOString();
            this.saveStoredChats(chats);
            
            console.log('Message saved to chat:', chatId, 'Total messages:', chats[chatId].messages.length);
        }
    },

    init() {
        console.log('=== CHAT SYSTEM INIT ===');
        
        // Check for URL parameters first
        const params = new URLSearchParams(window.location.search);
        const receiverId = params.get('receiverId');
        const demandId = params.get('demandId');
        const buyerId = params.get('buyerId'); // For seller access
        
        // Check for saved chat context (from bid clicks)
        const savedContext = localStorage.getItem('chatContext');
        
        console.log('URL Params - Receiver ID:', receiverId, 'Demand ID:', demandId, 'Buyer ID:', buyerId);
        console.log('Saved Context:', savedContext);
        
        const currentUser = JSON.parse(localStorage.getItem('user'));
        console.log('Current User:', currentUser);
        console.log('User Role:', currentUser?.role);
        
        if (savedContext) {
            // Parse saved context from bid click
            const context = JSON.parse(savedContext);
            console.log('Using saved chat context:', context);
            
            this.currentReceiverId = context.sellerId;
            this.currentDemandId = context.postId;
            this.chatContext = context;
            
            localStorage.removeItem('chatContext');
            this.initDirectChatWithContext(context);
        } else if (buyerId && demandId && currentUser?.role === 'seller') {
            // Seller accessing specific buyer chat
            console.log('Seller accessing buyer chat');
            this.initSellerChatWithBuyer(buyerId, demandId);
        } else if (receiverId && demandId) {
            // Direct URL access (legacy)
            console.log('Direct URL access, using URL parameters');
            this.currentReceiverId = receiverId;
            this.currentDemandId = demandId;
            this.initDirectChat(receiverId, demandId);
        } else {
            // Load normal chat list based on user role (Messages page)
            console.log('=== LOADING NORMAL CHAT LIST (Messages page) ===');
            console.log('Current User:', currentUser);
            console.log('User Role:', currentUser?.role);
            
            if (currentUser && currentUser.role === 'seller') {
                console.log('Loading seller conversations...');
                this.loadSellerConversations().then(conversations => {
                    console.log('Loaded seller conversations:', conversations.length);
                    console.log('Seller conversations details:', conversations);
                    this.conversations = conversations.map(chat => ({
                        id: chat.id,
                        name: chat.buyerName,
                        initials: this.getInitials(chat.buyerName),
                        online: true,
                        demand: `Post ${chat.postId}`,
                        lastMsg: chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].text : 'No messages',
                        time: chat.messages.length > 0 ? this.formatTime(chat.messages[chat.messages.length - 1].createdAt) : 'now',
                        unread: 0,
                        messages: chat.messages
                    }));
                    console.log('Mapped seller conversations for UI:', this.conversations);
                    this.renderSidebar();
                    this.bindSearch();
                    this.bindInput();
                });
            } else {
                console.log('Loading buyer conversations...');
                this.loadBuyerConversations().then(conversations => {
                    console.log('Loaded buyer conversations:', conversations.length);
                    console.log('Buyer conversations details:', conversations);
                    this.conversations = conversations.map(chat => ({
                        id: chat.id,
                        name: chat.sellerName,
                        initials: this.getInitials(chat.sellerName),
                        online: true,
                        demand: `Post ${chat.postId}`,
                        lastMsg: chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].text : 'No messages',
                        time: chat.messages.length > 0 ? this.formatTime(chat.messages[chat.messages.length - 1].createdAt) : 'now',
                        unread: 0,
                        messages: chat.messages
                    }));
                    console.log('Mapped buyer conversations for UI:', this.conversations);
                    this.renderSidebar();
                    this.bindSearch();
                    this.bindInput();
                });
            }
        }
    },

    async initDirectChatWithContext(context) {
        try {
            console.log('=== INITIALIZING DIRECT CHAT WITH CONTEXT ===');
            console.log('Chat context:', context);
            
            // Get current user
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (!currentUser) {
                alert('Please login to chat');
                window.location.href = 'login.html';
                return;
            }

            console.log('Current User ID:', currentUser.id);
            console.log('Current User Role:', currentUser.role);
            console.log('Current User Name:', `${currentUser.firstName} ${currentUser.lastName}`);
            console.log('Context Buyer ID:', context.buyerId);
            console.log('Context Buyer Name:', context.buyerName);
            console.log('Context Seller ID:', context.sellerId);
            console.log('Context Seller Name:', context.sellerName);
            console.log('Context Post ID:', context.postId);

            // Generate unique chat ID using consistent format: postId_buyerId_sellerId
            const chatId = `${context.postId}_${context.buyerId}_${context.sellerId}`;
            console.log('Generated Chat ID:', chatId);

            // Get or create chat from persistent storage
            const chat = this.getOrCreateChat(chatId, context);
            console.log('Loaded chat:', chat);

            // Get demand info for display
            const demandInfo = await this.getDemandInfo(context.postId);
            console.log('Demand Info:', demandInfo);

            // Determine participant name based on current user role - USE REAL NAMES
            let participantName;
            if (currentUser.role === 'seller') {
                // Seller is chatting with buyer - show buyer's REAL name
                participantName = context.buyerName || chat.buyerName;
                console.log('Seller chatting with buyer:', participantName);
            } else {
                // Buyer is chatting with seller - show seller's REAL name
                participantName = context.sellerName || chat.sellerName;
                console.log('Buyer chatting with seller:', participantName);
            }
            
            const participantInitials = this.getInitials(participantName);
            console.log('Participant Name:', participantName);
            console.log('Participant Initials:', participantInitials);

            // Create conversation object for UI
            const tempConversation = {
                id: chatId,
                name: participantName,
                initials: participantInitials,
                online: true,
                demand: demandInfo.title || 'Unknown Demand',
                demandId: context.postId,
                receiverId: currentUser.role === 'seller' ? context.buyerId : context.sellerId,
                lastMsg: chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].text : 'Start a conversation...',
                time: chat.messages.length > 0 ? this.formatTime(chat.messages[chat.messages.length - 1].createdAt) : 'now',
                unread: 0,
                messages: chat.messages.map(msg => ({
                    id: msg.id,
                    from: msg.senderId === currentUser.id ? 'me' : 'them',
                    text: msg.text,
                    time: new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                    offer: msg.offer || false,
                    amount: msg.amount || null,
                    desc: msg.desc || null
                }))
            };

            console.log('Created conversation object for UI:', tempConversation);

            this.conversations = [tempConversation];
            this.activeId = tempConversation.id;
            this.currentReceiverId = currentUser.role === 'seller' ? context.buyerId : context.sellerId;
            this.currentDemandId = context.postId;
            this.chatContext = context;
            
            // Update UI
            this.renderSidebar();
            this.loadConversation(tempConversation.id);
            this.bindSearch();
            this.bindInput();
            
            // Initialize socket connection
            this.initSocket();
            
            console.log('=== DIRECT CHAT WITH CONTEXT INITIALIZED SUCCESSFULLY ===');
            
        } catch (error) {
            console.error('Error initializing direct chat with context:', error);
            alert('Failed to load chat. Please try again.');
        }
    },

    async initDirectChat(receiverId, demandId) {
        try {
            // Get current user
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (!currentUser) {
                alert('Please login to chat');
                window.location.href = 'login.html';
                return;
            }

            console.log('=== INITIALIZING DIRECT CHAT ===');
            console.log('Current User ID:', currentUser.id);
            console.log('Role:', currentUser.role);
            console.log('Receiver ID:', receiverId);
            console.log('Demand ID:', demandId);

            // Generate unique conversation ID using backend logic
            const conversationId = this.makeConversationId(currentUser.id, receiverId, demandId);
            console.log('Generated Conversation ID:', conversationId);

            // Get seller and demand details
            const [sellerInfo, demandInfo, chatHistory] = await Promise.all([
                this.getSellerInfo(receiverId),
                this.getDemandInfo(demandId),
                this.loadChatHistory(conversationId)
            ]);

            console.log('Seller Info:', sellerInfo);
            console.log('Demand Info:', demandInfo);
            console.log('Chat History Length:', chatHistory.length);

            // Determine participant name based on current user role
            const participantName = currentUser.role === 'seller' ? 
                `${demandInfo.buyerFirstName || 'Buyer'}` : 
                `${sellerInfo.firstName || 'Unknown'} ${sellerInfo.lastName || ''}`.trim();
            
            const participantInitials = this.getInitials(participantName);

            // Create temporary conversation object with proper unique ID
            const tempConversation = {
                id: conversationId, // Use the actual conversation ID
                name: participantName || 'Unknown',
                initials: participantInitials,
                online: true,
                demand: demandInfo.title || 'Unknown Demand',
                demandId: demandId,
                receiverId: receiverId,
                lastMsg: chatHistory.length > 0 ? chatHistory[chatHistory.length - 1].content : 'Start a conversation...',
                time: chatHistory.length > 0 ? this.formatTime(chatHistory[chatHistory.length - 1].createdAt) : 'now',
                unread: 0,
                messages: chatHistory.map(msg => ({
                    id: msg.id,
                    from: msg.senderId === currentUser.id ? 'me' : 'them',
                    text: msg.content,
                    time: new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                    offer: msg.type === 'offer',
                    amount: msg.offerAmount ? `₹${parseInt(msg.offerAmount).toLocaleString('en-IN')}` : null,
                    desc: msg.offerDescription || null
                }))
            };

            console.log('Created conversation object:', tempConversation);

            this.conversations = [tempConversation];
            this.activeId = tempConversation.id;
            this.currentReceiverId = receiverId;
            this.currentDemandId = demandId;
            
            // Update UI
            this.renderSidebar();
            this.loadConversation(tempConversation.id);
            this.bindSearch();
            this.bindInput();
            
            // Initialize socket connection
            this.initSocket();
            
            console.log('=== DIRECT CHAT INITIALIZED SUCCESSFULLY ===');
            
        } catch (error) {
            console.error('Error initializing direct chat:', error);
            alert('Failed to load chat. Please try again.');
        }
    },

    async loadChatHistory(conversationId) {
        try {
            console.log('Loading chat history for conversation:', conversationId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/chat/messages?conversationId=${conversationId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('Loaded messages:', data.data.messages.length);
                    return data.data.messages;
                }
            } else {
                console.error('Failed to load chat history:', response.status);
            }
        } catch (error) {
            console.error('Error loading chat history:', error);
        }
        return [];
    },

    // Legacy method for backward compatibility
    async loadChatHistoryLegacy(receiverId, demandId) {
        try {
            console.log('Loading chat history (legacy) for:', receiverId, demandId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/chat/messages?receiverId=${receiverId}&demandId=${demandId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('Loaded messages (legacy):', data.data.messages.length);
                    return data.data.messages;
                }
            }
        } catch (error) {
            console.error('Error loading chat history (legacy):', error);
        }
        return [];
    },

    // Initialize seller chat with specific buyer
    async initSellerChatWithBuyer(buyerId, postId) {
        try {
            console.log('=== INITIALIZING SELLER CHAT WITH BUYER ===');
            
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (!currentUser || currentUser.role !== 'seller') {
                alert('Only sellers can access seller chats');
                return;
            }

            console.log('Current Seller ID:', currentUser.id);
            console.log('Current Seller Name:', `${currentUser.firstName} ${currentUser.lastName}`);
            console.log('Target Buyer ID:', buyerId);
            console.log('Post ID:', postId);

            // Generate same chatId format: postId_buyerId_sellerId
            const chatId = `${postId}_${buyerId}_${currentUser.id}`;
            console.log('Generated Chat ID:', chatId);

            // Try to get existing chat
            let chat = this.getChatById(chatId);
            
            if (!chat) {
                console.log('Chat not found, creating new one...');
                
                // Create new chat with buyer info (we need to fetch buyer name)
                const buyerInfo = await this.getBuyerInfo(buyerId);
                console.log('Fetched buyer info:', buyerInfo);
                
                const context = {
                    postId: postId,
                    buyerId: buyerId,
                    buyerName: `${buyerInfo.firstName} ${buyerInfo.lastName}`,
                    sellerId: currentUser.id,
                    sellerName: `${currentUser.firstName} ${currentUser.lastName}`,
                    chatId: chatId
                };
                
                console.log('Created context for seller chat:', context);
                chat = this.getOrCreateChat(chatId, context);
            }

            console.log('Final chat object:', chat);

            // Get demand info for display
            const demandInfo = await this.getDemandInfo(postId);
            console.log('Demand Info:', demandInfo);

            // Show buyer name to seller
            const participantName = chat.buyerName;
            const participantInitials = this.getInitials(participantName);

            console.log('Participant Name (Buyer):', participantName);
            console.log('Participant Initials:', participantInitials);
            console.log('Chat buyerName from storage:', chat.buyerName);

            // Create conversation object for UI
            const tempConversation = {
                id: chatId,
                name: participantName,
                initials: participantInitials,
                online: true,
                demand: demandInfo.title || 'Unknown Demand',
                demandId: postId,
                receiverId: buyerId,
                lastMsg: chat.messages.length > 0 ? chat.messages[chat.messages.length - 1].text : 'Start a conversation...',
                time: chat.messages.length > 0 ? this.formatTime(chat.messages[chat.messages.length - 1].createdAt) : 'now',
                unread: 0,
                messages: chat.messages.map(msg => ({
                    id: msg.id,
                    from: msg.senderId === currentUser.id ? 'me' : 'them',
                    text: msg.text,
                    time: new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                    offer: msg.offer || false,
                    amount: msg.amount || null,
                    desc: msg.desc || null
                }))
            };

            console.log('Created conversation object for seller UI:', tempConversation);

            this.conversations = [tempConversation];
            this.activeId = tempConversation.id;
            this.currentReceiverId = buyerId;
            this.currentDemandId = postId;
            this.chatContext = {
                postId: postId,
                buyerId: buyerId,
                buyerName: chat.buyerName,
                sellerId: currentUser.id,
                sellerName: `${currentUser.firstName} ${currentUser.lastName}`,
                chatId: chatId
            };
            
            // Update UI
            this.renderSidebar();
            this.loadConversation(tempConversation.id);
            this.bindSearch();
            this.bindInput();
            
            // Initialize socket connection
            this.initSocket();
            
            console.log('=== SELLER CHAT WITH BUYER INITIALIZED SUCCESSFULLY ===');
            
        } catch (error) {
            console.error('Error initializing seller chat with buyer:', error);
            alert('Failed to load chat. Please try again.');
        }
    },

    async getSellerInfo(userId) {
        try {
            console.log('Fetching user info for:', userId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/users/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('User info fetched:', data.data.user);
                    return data.data.user;
                }
            }
        } catch (error) {
            console.error('Error fetching user info:', error);
        }
        return { firstName: 'Unknown', lastName: 'User' };
    },

    async getBuyerInfo(userId) {
        try {
            console.log('Fetching buyer info for:', userId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/users/${userId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('Buyer info fetched:', data.data.user);
                    return data.data.user;
                }
            }
        } catch (error) {
            console.error('Error fetching buyer info:', error);
        }
        return { firstName: 'Unknown', lastName: 'Buyer' };
    },

    async getDemandInfo(demandId) {
        try {
            console.log('Fetching demand info for:', demandId);
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/demands/${demandId}`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('Demand info fetched:', data.data.demand);
                    return data.data.demand;
                }
            }
        } catch (error) {
            console.error('Error fetching demand info:', error);
        }
        return { title: 'Unknown Demand' };
    },

    // Load conversations for seller side (filtered by seller ID)
    async loadSellerConversations() {
        try {
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (!currentUser || currentUser.role !== 'seller') {
                console.error('Only sellers can load seller conversations');
                return [];
            }
            
            console.log('Loading conversations for seller:', currentUser.id);
            
            const chats = this.getStoredChats();
            const sellerChats = Object.values(chats).filter(chat => 
                chat.sellerId === currentUser.id
            );
            
            console.log('Found seller chats:', sellerChats.length);
            console.log('Seller chats details:', sellerChats);
            
            return sellerChats;
        } catch (error) {
            console.error('Error loading seller conversations:', error);
            return [];
        }
    },

    // Get specific chat by chatId for seller access
    getChatById(chatId) {
        try {
            const chats = this.getStoredChats();
            const chat = chats[chatId];
            
            console.log('=== GET CHAT BY ID ===');
            console.log('Requested chatId:', chatId);
            console.log('Found chat:', chat);
            
            if (chat) {
                console.log('Chat metadata:', {
                    id: chat.id,
                    postId: chat.postId,
                    buyerId: chat.buyerId,
                    buyerName: chat.buyerName,
                    sellerId: chat.sellerId,
                    sellerName: chat.sellerName,
                    messageCount: chat.messages.length
                });
                
                console.log('Chat messages:', chat.messages);
            }
            
            return chat;
        } catch (error) {
            console.error('Error getting chat by ID:', error);
            return null;
        }
    },

    // Load conversations for buyer side (filtered by buyer ID)
    async loadBuyerConversations() {
        try {
            const currentUser = JSON.parse(localStorage.getItem('user'));
            if (!currentUser || currentUser.role !== 'buyer') {
                console.error('Only buyers can load buyer conversations');
                return [];
            }
            
            console.log('Loading conversations for buyer:', currentUser.id);
            
            const chats = this.getStoredChats();
            const buyerChats = Object.values(chats).filter(chat => 
                chat.buyerId === currentUser.id
            );
            
            console.log('Found buyer chats:', buyerChats.length);
            return buyerChats;
        } catch (error) {
            console.error('Error loading buyer conversations:', error);
            return [];
        }
    },

    async loadConversations() {
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/chat/conversations`, {
                headers: {
                    'Authorization': `Bearer ${token}`
                }
            });
            
            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    this.conversations = data.data.conversations.map(conv => ({
                        id: conv.conversationId,
                        name: `${conv.participant.firstName} ${conv.participant.lastName}`,
                        initials: this.getInitials(`${conv.participant.firstName} ${conv.participant.lastName}`),
                        online: true, // Could be determined from user status
                        demand: conv.demand.title,
                        lastMsg: conv.lastMessage,
                        time: this.formatTime(conv.lastMessageAt),
                        unread: conv.unreadCount,
                        messages: [] // Will be loaded when conversation is opened
                    }));
                }
            }
        } catch (error) {
            console.error('Error loading conversations:', error);
            // Fallback to dummy data
            this.conversations = [
                {
                    id: 1, name: 'Rahul Mehta', initials: 'RM', online: true,
                    demand: 'iPhone 14 Pro Max 256GB',
                    lastMsg: 'Can you do ₹82,000? Final offer.',
                    time: '2m', unread: 2,
                    messages: [
                        { id: 1, from: 'them', text: 'Hi! I saw your demand for iPhone 14 Pro Max. I have one available.', time: '10:30 AM' },
                        { id: 2, from: 'them', text: 'It\'s in excellent condition, only 3 months old.', time: '10:31 AM' },
                        { id: 3, from: 'me',   text: 'Great! What\'s your asking price?', time: '10:35 AM' },
                        { id: 4, from: 'them', offer: true, amount: '₹84,000', desc: 'iPhone 14 Pro Max 256GB — Space Black, with original box, all accessories', time: '10:37 AM' },
                        { id: 5, from: 'me',   text: 'That\'s a bit high for me. Can you come down a little?', time: '10:42 AM' },
                        { id: 6, from: 'them', text: 'Can you do ₹82,000? Final offer.', time: '11:02 AM' },
                    ]
                }
            ];
        }
    },

    getInitials(name) {
        return name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);
    },

    formatTime(dateString) {
        const date = new Date(dateString);
        const now = new Date();
        const diff = now - date;
        const minutes = Math.floor(diff / 60000);
        const hours = Math.floor(diff / 3600000);
        const days = Math.floor(diff / 86400000);
        
        if (minutes < 1) return 'now';
        if (minutes < 60) return `${minutes}m`;
        if (hours < 24) return `${hours}h`;
        if (days < 7) return `${days}d`;
        return date.toLocaleDateString('en-IN');
    },

    initSocket() {
        if (this.socket) return;
        
        console.log('=== INITIALIZING SOCKET ===');
        this.socket = io(CONFIG.API_BASE.replace('/api/v1', ''));
        
        this.socket.on('connect', () => {
            console.log('Connected to chat server');
            
            // Join conversation room if we have active conversation
            if (this.currentReceiverId && this.currentDemandId) {
                const currentUser = JSON.parse(localStorage.getItem('user'));
                if (currentUser) {
                    const conversationId = this.makeConversationId(
                        currentUser.id,
                        this.currentReceiverId,
                        this.currentDemandId
                    );
                    console.log('Joining conversation room:', conversationId);
                    this.socket.emit('join-conversation', conversationId);
                }
            }
        });
        
        this.socket.on('chat-message', (message) => {
            console.log('Received message via socket:', message);
            this.handleIncomingMessage(message);
        });
        
        this.socket.on('new-message-notification', (data) => {
            console.log('New message notification:', data);
            // Could show a toast notification
            showNotification(`New message from ${data.from}: ${data.preview}`, 'info');
        });
        
        this.socket.on('disconnect', () => {
            console.log('Disconnected from chat server');
        });
        
        this.socket.on('error', (error) => {
            console.error('Socket error:', error);
        });
    },

    makeConversationId(userA, userB, demandId) {
        const sorted = [userA, userB].sort().join('-');
        return `${sorted}--${demandId}`;
    },

    handleIncomingMessage(message) {
        const conv = this.conversations.find(c => c.id === this.activeId);
        if (conv) {
            conv.messages.push({
                id: message.id,
                from: message.senderId === JSON.parse(localStorage.getItem('user')).id ? 'me' : 'them',
                text: message.content,
                time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })
            });
            this.renderMessages(conv.messages, conv.initials, conv.name);
        }
    },

    renderSidebar() {
        const list = document.getElementById('chatList');
        if (!list) return;
        list.innerHTML = this.conversations.map(c => `
            <div class="chat-item ${c.id === this.activeId ? 'active' : ''}" onclick="ChatSystem.loadConversation(${c.id})">
                <div class="chat-avatar" style="background:${this.avatarGradient(c.name)}">
                    ${c.initials}
                    ${c.online ? '<div class="online-dot"></div>' : ''}
                </div>
                <div class="chat-item-info">
                    <h4>${c.name}</h4>
                    <p>${c.lastMsg}</p>
                </div>
                <div class="chat-item-meta">
                    <span class="chat-time">${c.time}</span>
                    ${c.unread > 0 ? `<span class="unread-count">${c.unread}</span>` : ''}
                </div>
            </div>`).join('');
    },

    loadConversation(id) {
        console.log('=== LOADING CONVERSATION ===');
        console.log('Conversation ID:', id);
        
        this.activeId = id;
        
        // First try to load from persistent storage
        const chats = this.getStoredChats();
        let conv = chats[id];
        
        if (conv) {
            console.log('Found conversation in persistent storage:', conv);
            console.log('Messages in storage:', conv.messages.length);
            console.log('Chat buyerName:', conv.buyerName);
            console.log('Chat sellerName:', conv.sellerName);
            
            const currentUser = JSON.parse(localStorage.getItem('user'));
            console.log('Current User ID:', currentUser.id);
            console.log('Current User Role:', currentUser.role);
            console.log('Chat Buyer ID:', conv.buyerId);
            console.log('Chat Seller ID:', conv.sellerId);
            
            // Determine participant name based on current user role
            let participantName, participantInitials;
            if (currentUser.role === 'seller') {
                // Seller is chatting with buyer - show buyer name
                participantName = conv.buyerName;
                participantInitials = this.getInitials(participantName);
                console.log('Seller chatting with buyer:', participantName);
                console.log('Buyer name from chat:', conv.buyerName);
            } else {
                // Buyer is chatting with seller - show seller name
                participantName = conv.sellerName;
                participantInitials = this.getInitials(participantName);
                console.log('Buyer chatting with seller:', participantName);
                console.log('Seller name from chat:', conv.sellerName);
            }
            
            // Update or add to UI conversations array
            const existingConvIndex = this.conversations.findIndex(c => c.id === id);
            if (existingConvIndex !== -1) {
                this.conversations[existingConvIndex] = {
                    id: conv.id,
                    name: participantName,
                    initials: participantInitials,
                    online: true,
                    demand: `Post ${conv.postId}`,
                    lastMsg: conv.messages.length > 0 ? conv.messages[conv.messages.length - 1].text : 'No messages',
                    time: conv.messages.length > 0 ? this.formatTime(conv.messages[conv.messages.length - 1].createdAt) : 'now',
                    unread: 0,
                    messages: conv.messages.map(msg => ({
                        id: msg.id,
                        from: msg.senderId === currentUser.id ? 'me' : 'them',
                        text: msg.text,
                        time: new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                        offer: msg.offer || false,
                        amount: msg.amount || null,
                        desc: msg.desc || null
                    }))
                };
            } else {
                this.conversations.push({
                    id: conv.id,
                    name: participantName,
                    initials: participantInitials,
                    online: true,
                    demand: `Post ${conv.postId}`,
                    lastMsg: conv.messages.length > 0 ? conv.messages[conv.messages.length - 1].text : 'No messages',
                    time: conv.messages.length > 0 ? this.formatTime(conv.messages[conv.messages.length - 1].createdAt) : 'now',
                    unread: 0,
                    messages: conv.messages.map(msg => ({
                        id: msg.id,
                        from: msg.senderId === currentUser.id ? 'me' : 'them',
                        text: msg.text,
                        time: new Date(msg.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
                        offer: msg.offer || false,
                        amount: msg.amount || null,
                        desc: msg.desc || null
                    }))
                });
            }
            
            conv = this.conversations.find(c => c.id === id);
        } else {
            // Fallback to UI array if not in persistent storage
            conv = this.conversations.find(c => c.id === id);
            console.log('Conversation not found in persistent storage, using UI array:', conv);
        }
        
        if (!conv) {
            console.error('Conversation not found:', id);
            return;
        }

        console.log('Final conversation object:', conv);
        console.log('Final messages count:', conv.messages.length);
        
        // Mark read
        conv.unread = 0;
        this.renderSidebar();

        // Update header
        const header = document.getElementById('chatWindowHeader');
        if (header) {
            header.innerHTML = `
                <div class="chat-window-user">
                    <div class="chat-avatar" style="background:${this.avatarGradient(conv.name)};width:42px;height:42px;font-size:.9rem">
                        ${conv.initials}${conv.online ? '<div class="online-dot"></div>' : ''}
                    </div>
                    <div>
                        <h3>${conv.name}</h3>
                        <p><i class="fa-solid fa-circle" style="font-size:.6rem"></i> ${conv.online ? 'Online now' : 'Offline'}</p>
                    </div>
                </div>
                <div class="chat-window-actions">
                    <button class="chat-action-btn" title="Voice Call"><i class="fa-solid fa-phone"></i></button>
                    <button class="chat-action-btn" title="Video Call"><i class="fa-solid fa-video"></i></button>
                    <button class="chat-action-btn" title="View Profile"><i class="fa-solid fa-user"></i></button>
                </div>`;
        }

        // Update demand strip
        const strip = document.getElementById('chatDemandStrip');
        if (strip) strip.innerHTML = `<span><i class="fa-solid fa-tag"></i> Demand:</span><strong>${conv.demand}</strong><span class="badge" style="background:var(--primary);color:#fff;padding:3px 10px;border-radius:8px;font-size:.8rem">Active</span>`;

        // Render messages
        this.renderMessages(conv.messages, conv.initials, conv.name);
    },

    renderMessages(messages, theirInitials, theirName) {
        const area = document.getElementById('chatMessages');
        if (!area) return;
        area.innerHTML = `<div class="chat-date-sep">Today</div>`;

        messages.forEach(msg => {
            const isOwn = msg.from === 'me';

            if (msg.offer) {
                area.innerHTML += `
                    <div class="msg-group">
                        <div class="msg-avatar">${theirInitials}</div>
                        <div class="msg-bubbles">
                            <div class="msg-offer-card">
                                <div class="offer-amount">${msg.amount}</div>
                                <p>${msg.desc}</p>
                                <div class="msg-offer-actions">
                                    <button class="offer-accept-btn" onclick="ChatSystem.acceptOffer('${msg.amount}')">
                                        <i class="fa-solid fa-check"></i> Accept
                                    </button>
                                    <button class="offer-counter-btn" onclick="ChatSystem.counterOffer()">
                                        Counter
                                    </button>
                                </div>
                            </div>
                            <span class="msg-time">${msg.time}</span>
                        </div>
                    </div>`;
                return;
            }

            area.innerHTML += `
                <div class="msg-group ${isOwn ? 'own' : ''}">
                    ${!isOwn ? `<div class="msg-avatar">${theirInitials}</div>` : ''}
                    <div class="msg-bubbles">
                        <div class="msg-bubble">${msg.text}</div>
                        <span class="msg-time">${isOwn ? '<i class="fa-solid fa-check-double" style="color:var(--accent)"></i> ' : ''}${msg.time}</span>
                    </div>
                    ${isOwn ? `<div class="msg-avatar" style="background:linear-gradient(135deg,var(--success),var(--accent))">Me</div>` : ''}
                </div>`;
        });

        area.scrollTop = area.scrollHeight;
    },

    async sendMessage(text) {
        if (!text.trim() || !this.activeId) return;
        const conv = this.conversations.find(c => c.id === this.activeId);
        if (!conv) return;

        const currentUser = JSON.parse(localStorage.getItem('user'));
        if (!currentUser) {
            alert('Please login to send messages');
            return;
        }

        console.log('=== SENDING MESSAGE ===');
        console.log('Conversation ID:', this.activeId);
        console.log('Current User ID:', currentUser.id);
        console.log('Current User Role:', currentUser.role);
        console.log('Current User Name:', `${currentUser.firstName} ${currentUser.lastName}`);
        console.log('Receiver ID:', this.currentReceiverId);
        console.log('Demand ID:', this.currentDemandId);
        console.log('Chat Context:', this.chatContext);
        console.log('Message:', text.trim());

        // Create message object with sender name
        const message = {
            id: Date.now(),
            senderId: currentUser.id,
            senderRole: currentUser.role,
            senderName: `${currentUser.firstName} ${currentUser.lastName}`,
            text: text.trim(),
            createdAt: new Date().toISOString()
        };

        console.log('Created message object:', message);

        // Add message to UI immediately for better UX
        const uiMessage = { 
            id: message.id, 
            from: 'me', 
            text: message.text, 
            time: new Date(message.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) 
        };
        
        conv.messages.push(uiMessage);
        conv.lastMsg = message.text;
        conv.time = 'now';

        // Save message to persistent storage
        this.saveMessage(this.activeId, message);
        
        console.log('Message saved to persistent storage');

        // Update UI
        this.renderMessages(conv.messages, conv.initials, conv.name);
        this.renderSidebar();

        // Send to backend with correct receiver and demand ID
        try {
            const token = localStorage.getItem('token');
            const response = await fetch(`${CONFIG.API_BASE}/chat/messages`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${token}`
                },
                body: JSON.stringify({
                    receiverId: this.currentReceiverId,
                    demandId: this.currentDemandId,
                    content: message.text,
                    type: 'text'
                })
            });

            if (response.ok) {
                const data = await response.json();
                if (data.success) {
                    console.log('Message sent to backend successfully:', data.data.message);
                    // Update message ID with server response
                    message.id = data.data.message.id;
                    uiMessage.id = data.data.message.id;
                    
                    // Update persistent storage with server ID
                    const chats = this.getStoredChats();
                    if (chats[this.activeId]) {
                        const msgIndex = chats[this.activeId].messages.findIndex(m => m.id === Date.now());
                        if (msgIndex !== -1) {
                            chats[this.activeId].messages[msgIndex].id = data.data.message.id;
                            this.saveStoredChats(chats);
                        }
                    }
                }
            } else {
                console.error('Failed to send message to backend:', response.status);
                // Could show error in UI
            }
        } catch (error) {
            console.error('Error sending message to backend:', error);
            // Could show error in UI or retry
        }

        // Emit via socket for real-time delivery
        if (this.socket && this.currentReceiverId && this.currentDemandId) {
            const conversationId = this.makeConversationId(currentUser.id, this.currentReceiverId, this.currentDemandId);
            this.socket.emit('send_message', {
                conversationId: conversationId,
                senderId: currentUser.id,
                senderName: `${currentUser.firstName} ${currentUser.lastName}`,
                receiverId: this.currentReceiverId,
                demandId: this.currentDemandId,
                message: message.text
            });
            console.log('Emitted message via socket for conversation:', conversationId);
        }
        
        console.log('=== MESSAGE SEND COMPLETE ===');
    },

    sendOffer(amount) {
        if (!this.activeId) return;
        const conv = this.conversations.find(c => c.id === this.activeId);
        if (!conv) return;
        const offerMsg = { id: Date.now(), from: 'me', text: `I'm making an offer: ${amount}`, time: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) };
        conv.messages.push(offerMsg);
        this.renderMessages(conv.messages, conv.initials, conv.name);
        showNotification(`Offer of ${amount} sent!`, 'success');
    },

    acceptOffer(amount) {
        showNotification(`Offer ${amount} accepted! Proceeding to payment…`, 'success');
        setTimeout(() => { window.location.href = 'payment.html'; }, 1800);
    },

    counterOffer() {
        const val = prompt('Enter your counter offer amount (₹):');
        if (val) this.sendOffer('₹' + parseInt(val.replace(/\D/g,'')).toLocaleString('en-IN'));
    },

    bindSearch() {
        const input = document.getElementById('chatSearchInput');
        if (!input) return;
        input.addEventListener('input', (e) => {
            const q = e.target.value.toLowerCase();
            document.querySelectorAll('.chat-item').forEach((el, i) => {
                const conv = this.conversations[i];
                el.style.display = (conv.name.toLowerCase().includes(q) || conv.demand.toLowerCase().includes(q)) ? '' : 'none';
            });
        });
    },

    bindInput() {
        const field = document.getElementById('chatInputField');
        const sendBtn = document.getElementById('chatSendBtn');
        const offerBtn = document.getElementById('offerQuickBtn');

        if (field) {
            field.addEventListener('keydown', (e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    this.sendMessage(field.value);
                    field.value = '';
                }
            });
        }
        if (sendBtn) {
            sendBtn.addEventListener('click', () => {
                if (field) { this.sendMessage(field.value); field.value = ''; }
            });
        }
        if (offerBtn) {
            offerBtn.addEventListener('click', () => {
                const val = prompt('Enter your offer amount (₹):');
                if (val) this.sendOffer('₹' + parseInt(val.replace(/\D/g,'')).toLocaleString('en-IN'));
            });
        }
    },

    avatarGradient(name) {
        const colors = [
            'linear-gradient(135deg,#ff5e00,#ff8c42)',
            'linear-gradient(135deg,#00d2ff,#0099cc)',
            'linear-gradient(135deg,#7c3aed,#a855f7)',
            'linear-gradient(135deg,#00e676,#00b0ff)',
            'linear-gradient(135deg,#ff1744,#ff6d00)',
        ];
        return colors[name.charCodeAt(0) % colors.length];
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('chatList')) ChatSystem.init();
});

window.ChatSystem = ChatSystem;

// ===================================
// PAYMENT GATEWAY
// ===================================

const PaymentGateway = {
    activeMethod: 'card',
    selectedBank: null,
    selectedUPI: null,

    init() {
        this.bindMethods();
        this.bindCardInputs();
        this.bindBanks();
        this.bindUPIApps();
        this.loadOrderFromStorage();
    },

    loadOrderFromStorage() {
        const demandId = localStorage.getItem('selectedDemandId');
        const offerEl = document.getElementById('offer-amount-display');
        if (offerEl && demandId) {
            // In production: fetch offer details from API
            const offerMap = { 1: '₹82,000', 2: '₹68,500', 5: '₹1,18,000', 7: '₹1,42,000' };
            const amount = offerMap[demandId] || '₹85,000';
            offerEl.textContent = amount;
        }
    },

    bindMethods() {
        document.querySelectorAll('.payment-method').forEach(btn => {
            btn.addEventListener('click', () => {
                document.querySelectorAll('.payment-method').forEach(b => b.classList.remove('active'));
                btn.classList.add('active');
                this.activeMethod = btn.dataset.method;
                this.showMethodForm(this.activeMethod);
            });
        });
    },

    showMethodForm(method) {
        document.querySelectorAll('.method-form').forEach(f => f.style.display = 'none');
        const target = document.getElementById(`${method}-form`);
        if (target) target.style.display = 'block';
    },

    bindCardInputs() {
        const numInput = document.getElementById('cardNumber');
        if (numInput) {
            numInput.addEventListener('input', (e) => {
                let v = e.target.value.replace(/\D/g, '').substring(0, 16);
                e.target.value = v.match(/.{1,4}/g)?.join(' ') || v;
                document.getElementById('previewCardNumber').textContent =
                    (v + '################').substring(0, 16).match(/.{1,4}/g).join(' ');
            });
        }
        const expInput = document.getElementById('cardExpiry');
        if (expInput) {
            expInput.addEventListener('input', (e) => {
                let v = e.target.value.replace(/\D/g, '');
                if (v.length >= 2) v = v.substring(0, 2) + '/' + v.substring(2, 4);
                e.target.value = v;
                document.getElementById('previewExpiry').textContent = v || 'MM/YY';
            });
        }
        const nameInput = document.getElementById('cardName');
        if (nameInput) {
            nameInput.addEventListener('input', (e) => {
                document.getElementById('previewName').textContent = e.target.value.toUpperCase() || 'CARD HOLDER';
            });
        }
    },

    bindBanks() {
        document.querySelectorAll('.bank-item').forEach(item => {
            item.addEventListener('click', () => {
                document.querySelectorAll('.bank-item').forEach(b => b.classList.remove('selected'));
                item.classList.add('selected');
                this.selectedBank = item.dataset.bank;
            });
        });
    },

    bindUPIApps() {
        document.querySelectorAll('.upi-app').forEach(app => {
            app.addEventListener('click', () => {
                document.querySelectorAll('.upi-app').forEach(a => a.classList.remove('selected'));
                app.classList.add('selected');
                this.selectedUPI = app.dataset.upi;
                document.getElementById('upi-id-input').placeholder = `Enter ${this.selectedUPI} UPI ID`;
            });
        });
    },

    async processPayment() {
        const btn = document.getElementById('payBtn');
        if (!btn) return;

        // Validate
        if (this.activeMethod === 'card') {
            const num = document.getElementById('cardNumber')?.value.replace(/\s/g, '');
            if (!num || num.length < 16) { showNotification('Please enter a valid card number', 'warning'); return; }
            const exp = document.getElementById('cardExpiry')?.value;
            if (!exp || exp.length < 5) { showNotification('Please enter card expiry', 'warning'); return; }
            const cvv = document.getElementById('cardCVV')?.value;
            if (!cvv || cvv.length < 3) { showNotification('Please enter CVV', 'warning'); return; }
        } else if (this.activeMethod === 'upi') {
            const id = document.getElementById('upi-id-input')?.value;
            if (!id || !id.includes('@')) { showNotification('Please enter a valid UPI ID', 'warning'); return; }
        } else if (this.activeMethod === 'netbanking') {
            if (!this.selectedBank) { showNotification('Please select a bank', 'warning'); return; }
        }

        // Simulate processing
        const originalText = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processing…';
        btn.disabled = true;

        await new Promise(r => setTimeout(r, 2800));

        btn.innerHTML = originalText;
        btn.disabled = false;

        // Show success
        const txId = 'TXN' + Date.now().toString(36).toUpperCase();
        this.showSuccess(txId);
    },

    showSuccess(txId) {
        const overlay = document.getElementById('paymentSuccessOverlay');
        if (!overlay) return;
        document.getElementById('successTxId').textContent = txId;
        overlay.classList.add('show');
        // Confetti-like particle burst
        showNotification('Payment successful! 🎉', 'success');
    }
};

document.addEventListener('DOMContentLoaded', () => {
    if (document.getElementById('payBtn')) PaymentGateway.init();
});

window.PaymentGateway = PaymentGateway;
