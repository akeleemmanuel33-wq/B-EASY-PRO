// subscription-manager.js

class SubscriptionManager {
    constructor(supabaseClient) {
        this.supabase = supabaseClient;
        this.currentUser = null;
        this.userProfile = null;
    }

    async init(userId) {
        this.currentUser = userId;
        await this.loadUserProfile();
        return this;
    }

    async loadUserProfile() {
        try {
            const { data, error } = await this.supabase
                .from('user_profiles')
                .select('*')
                .eq('id', this.currentUser)
                .single();

            if (error) throw error;
            this.userProfile = data;
            return data;
        } catch (error) {
            console.error('Error loading profile:', error);
            return null;
        }
    }

    // Check if user is Pro
    isPro() {
        if (!this.userProfile) return false;
        
        const now = new Date();
        const expiryDate = new Date(this.userProfile.subscription_ends_at);
        
        return (
            this.userProfile.plan === 'pro' &&
            this.userProfile.subscription_status === 'active' &&
            expiryDate > now
        );
    }

    // Check if user has access to a feature
    hasAccess(featureName) {
        const userPlan = this.isPro() ? 'pro' : 'free';
        return SUBSCRIPTION_CONFIG.hasFeature(userPlan, featureName);
    }

    // Get days remaining in subscription
    getDaysRemaining() {
        if (!this.isPro()) return 0;
        
        const now = new Date();
        const expiry = new Date(this.userProfile.subscription_ends_at);
        const diffTime = expiry - now;
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
        
        return Math.max(0, diffDays);
    }

    // Start Paystack payment
    async initiatePayment(email, metadata = {}) {
        return new Promise((resolve, reject) => {
            const handler = PaystackPop.setup({
                key: SUBSCRIPTION_CONFIG.paystack.publicKey,
                email: email,
                amount: SUBSCRIPTION_CONFIG.plans.pro.price * 100, // Convert to kobo
                currency: 'NGN',
                ref: 'BSY_' + Math.floor((Math.random() * 1000000000) + 1),
                metadata: {
                    custom_fields: [
                        {
                            display_name: "User ID",
                            variable_name: "user_id",
                            value: this.currentUser
                        },
                        {
                            display_name: "Plan",
                            variable_name: "plan",
                            value: "pro"
                        },
                        ...Object.keys(metadata).map(key => ({
                            display_name: key,
                            variable_name: key,
                            value: metadata[key]
                        }))
                    ]
                },
                onClose: () => {
                    reject(new Error('Payment cancelled'));
                },
                callback: (response) => {
                    resolve(response);
                }
            });
            
            handler.openIframe();
        });
    }

    // Verify payment and activate subscription
    async verifyAndActivate(reference) {
        try {
            // Record the subscription
            const startDate = new Date();
            const endDate = new Date();
            endDate.setDate(endDate.getDate() + SUBSCRIPTION_CONFIG.plans.pro.duration);

            // Insert subscription record
            const { error: subError } = await this.supabase
                .from('subscriptions')
                .insert([{
                    user_id: this.currentUser,
                    plan: 'pro',
                    amount: SUBSCRIPTION_CONFIG.plans.pro.price,
                    payment_reference: reference,
                    payment_method: 'paystack',
                    status: 'successful',
                    started_at: startDate.toISOString(),
                    expires_at: endDate.toISOString()
                }]);

            if (subError) throw subError;

            // Update user profile
            const { error: profileError } = await this.supabase
                .from('user_profiles')
                .update({
                    plan: 'pro',
                    subscription_status: 'active',
                    subscription_started_at: startDate.toISOString(),
                    subscription_ends_at: endDate.toISOString(),
                    last_payment_date: startDate.toISOString(),
                    payment_reference: reference,
                    updated_at: new Date().toISOString()
                })
                .eq('id', this.currentUser);

            if (profileError) throw profileError;

            // Reload profile
            await this.loadUserProfile();

            return {
                success: true,
                message: 'Subscription activated successfully!',
                expiresAt: endDate
            };

        } catch (error) {
            console.error('Error activating subscription:', error);
            return {
                success: false,
                message: error.message
            };
        }
    }

    // Show upgrade modal
    showUpgradeModal(featureName) {
        const modal = document.createElement('div');
        modal.className = 'upgrade-modal';
        modal.innerHTML = `
            <div class="upgrade-modal-overlay"></div>
            <div class="upgrade-modal-content">
                <button class="upgrade-modal-close" onclick="this.closest('.upgrade-modal').remove()">×</button>
                <div class="upgrade-icon">⭐</div>
                <h2>Upgrade to Pro</h2>
                <p>This feature requires a Pro subscription.</p>
                <div class="upgrade-feature-name">${featureName}</div>
                <ul class="upgrade-benefits">
                    <li>✓ Unlimited customers</li>
                    <li>✓ Auto payment reminders</li>
                    <li>✓ Advanced analytics</li>
                    <li>✓ Expense tracking</li>
                    <li>✓ Data export</li>
                    <li>✓ Priority support</li>
                </ul>
                <div class="upgrade-price">₦2,500/month</div>
                <button class="btn-upgrade" onclick="window.location.href='upgrade.html'">
                    Upgrade Now
                </button>
            </div>
        `;
        document.body.appendChild(modal);
    }
}