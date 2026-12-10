from django.contrib import admin
from .models import Report, ConsultationBooking


@admin.register(Report)
class ReportAdmin(admin.ModelAdmin):
    list_display = ('title', 'clinician', 'mother', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('title', 'clinician__email', 'mother__email')


@admin.register(ConsultationBooking)
class ConsultationBookingAdmin(admin.ModelAdmin):
    list_display = ('mother', 'clinician', 'preferred_date', 'amount', 'status', 'created_at')
    list_filter = ('status',)
    search_fields = ('mother__email', 'payment_reference')
