from django.contrib import admin
from .models import UltrasoundScan


@admin.register(UltrasoundScan)
class UltrasoundScanAdmin(admin.ModelAdmin):
    list_display = ('id', 'patient_name', 'scan_type', 'status', 'clinician', 'anomalies_detected', 'created_at')
    list_filter = ('scan_type', 'status', 'anomalies_detected')
    search_fields = ('patient_name', 'patient_id', 'clinician__email')
    readonly_fields = ('created_at', 'updated_at', 'analyzed_at')
