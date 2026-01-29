class AutoReminders {
    constructor(supabase, userId) {
        this.supabase = supabase;
        this.userId = userId;
    }

    async checkAndSendReminders() {
        try {
            // Get overdue invoices
            const today = new Date().toISOString().split('T')[0];
            
            const { data: overdueInvoices, error } = await this.supabase
                .from('invoices')
                .select('*, customers(*)')
                .eq('user_id', this.userId)
                .eq('status', 'unpaid')
                .lt('due_date', today);

            if (error) throw error;

            if (!overdueInvoices || overdueInvoices.length === 0) {
                return { sent: 0, message: 'No overdue invoices' };
            }

            // Send reminders
            let sentCount = 0;
            for (const invoice of overdueInvoices) {
                if (invoice.customers && invoice.customers.phone) {
                    await this.sendWhatsAppReminder(invoice);
                    sentCount++;
                }
            }

            return { 
                sent: sentCount, 
                message: `Sent ${sentCount} payment reminders` 
            };

        } catch (error) {
            console.error('Error sending reminders:', error);
            return { sent: 0, error: error.message };
        }
    }

    async sendWhatsAppReminder(invoice) {
        const customer = invoice.customers;
        const amount = parseFloat(invoice.amount);
        const daysOverdue = Math.floor(
            (new Date() - new Date(invoice.due_date)) / (1000 * 60 * 60 * 24)
        );

        const message = `
Hello ${customer.name},

This is a friendly reminder from B-Easy.

Invoice: ${invoice.invoice_number}
Amount: ₦${amount.toLocaleString()}
Due Date: ${new Date(invoice.due_date).toLocaleDateString()}
Days Overdue: ${daysOverdue}

Please make payment at your earliest convenience.

Thank you!
        `.trim();

        // Open WhatsApp with pre-filled message
        const phone = customer.phone.replace(/[^0-9]/g, '');
        const whatsappUrl = `https://wa.me/234${phone.slice(-10)}?text=${encodeURIComponent(message)}`;
        
        // In production, you'd use WhatsApp Business API
        // For now, we'll just open the WhatsApp web/app
        console.log('WhatsApp reminder:', whatsappUrl);
        
        // Log the reminder
        await this.supabase
            .from('reminders_log')
            .insert([{
                user_id: this.userId,
                invoice_id: invoice.id,
                customer_id: customer.id,
                sent_at: new Date().toISOString()
            }]);

        return whatsappUrl;
    }
}