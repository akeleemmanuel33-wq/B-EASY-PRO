// subscription-header.js
function addSubscriptionBanner() {
    if (!subscriptionManager) return;
    
    if (subscriptionManager.isPro()) {
        const daysRemaining = subscriptionManager.getDaysRemaining();
        
        // Show warning if expiring soon
        if (daysRemaining <= 7) {
            const banner = document.createElement('div');
            banner.className = 'subscription-banner warning';
            banner.innerHTML = `
                <span>⚠️ Your Pro subscription expires in ${daysRemaining} days</span>
                <a href="upgrade.html" class="banner-btn">Renew Now</a>
            `;
            document.body.insertBefore(banner, document.body.firstChild);
        } else {
            // Show Pro badge
            const banner = document.createElement('div');
            banner.className = 'subscription-banner pro';
            banner.innerHTML = `
                <span>⭐ Pro Member - ${daysRemaining} days remaining</span>
            `;
            document.body.insertBefore(banner, document.body.firstChild);
        }
    }
}