from rest_framework import serializers
from .models import Report, ConsultationBooking
from ultrasound.serializers import UltrasoundScanListSerializer


class ReportSerializer(serializers.ModelSerializer):
    clinician_name = serializers.CharField(source='clinician.get_full_name', read_only=True)
    mother_name = serializers.SerializerMethodField()
    scan_info = UltrasoundScanListSerializer(source='scan', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = Report
        fields = [
            'id', 'scan', 'scan_info', 'clinician', 'clinician_name',
            'mother', 'mother_name',
            'title', 'registration_number', 'patient_full_name',
            'patient_phone', 'patient_email', 'patient_residence',
            'summary', 'findings', 'simple_explanation', 'recommendations',
            'clinical_notes',
            'scan_type', 'ai_label', 'confidence_score', 'anomalies_detected',
            'analysis_snapshot',
            'status', 'status_display', 'sent_at', 'viewed_at',
            'created_at', 'updated_at',
        ]
        read_only_fields = [
            'id', 'clinician', 'status', 'sent_at', 'viewed_at',
            'created_at', 'updated_at',
            'scan_type', 'ai_label', 'confidence_score', 'anomalies_detected',
            'analysis_snapshot',
            'registration_number', 'patient_full_name', 'patient_phone',
            'patient_email', 'patient_residence',
        ]

    def get_mother_name(self, obj):
        if obj.mother:
            return obj.mother.get_full_name()
        return obj.patient_full_name or None


class ConsultationBookingSerializer(serializers.ModelSerializer):
    mother_name = serializers.CharField(source='mother.get_full_name', read_only=True)
    clinician_name = serializers.CharField(source='clinician.get_full_name', read_only=True)

    class Meta:
        model = ConsultationBooking
        fields = [
            'id', 'mother', 'mother_name', 'clinician', 'clinician_name',
            'preferred_date', 'preferred_time', 'reason', 'amount',
            'status', 'payment_reference', 'paid_at', 'created_at',
        ]
        read_only_fields = ['id', 'mother', 'status', 'payment_reference', 'paid_at', 'created_at']