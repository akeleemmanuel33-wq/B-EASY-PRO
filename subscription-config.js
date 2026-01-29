// subscription-config.js
const SUBSCRIPTION_CONFIG = {
    plans: {
        free: {
            name: 'Free',
            price: 0,
            duration: null,
            features: {
                maxCustomers: 50,
                invoices: true,
                salesTracking: true,
                basicDashboard: true,
                whatsappSharing: true,
                autoReminders: false,
                advancedAnalytics: false,
                expenseTracking: false,
                dataExport: false,
                staffAccounts: false,
                prioritySupport: false
            }
        },
        pro: {
            name: 'Pro',
            price: 2500,
            duration: 30, // days
            features: {
                maxCustomers: -1, // unlimited
                invoices: true,
                salesTracking: true,
                basicDashboard: true,
                whatsappSharing: true,
                autoReminders: true,
                advancedAnalytics: true,
                expenseTracking: true,
                dataExport: true,
                staffAccounts: true,
                prioritySupport: true
            }
        }
    },

    // Paystack configuration (get from https://dashboard.paystack.com)
    paystack: {
        publicKey: 'pk_test_9b90baa9e73bbbb61600b10268422d4ec8160403', // Replace with your key
        // For live: pk_live_YOUR_LIVE_KEY
    },

    // Check if user has access to a feature
    hasFeature(userPlan, featureName) {
        const plan = this.plans[userPlan] || this.plans.free;
        return plan.features[featureName] === true;
    },

    // Check customer limit
    canAddCustomer(userPlan, currentCount) {
        const plan = this.plans[userPlan] || this.plans.free;
        if (plan.features.maxCustomers === -1) return true;
        return currentCount < plan.features.maxCustomers;
    }
};