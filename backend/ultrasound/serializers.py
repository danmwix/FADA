from rest_framework import serializers
from .models import UltrasoundScan


class UltrasoundScanSerializer(serializers.ModelSerializer):
    clinician_name = serializers.CharField(source='clinician.get_full_name', read_only=True)
    scan_type_display = serializers.CharField(source='get_scan_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = UltrasoundScan
        fields = [
            'id', 'clinician', 'clinician_name', 'patient_name', 'patient_id',
            'scan_type', 'scan_type_display', 'image', 'image_url', 'original_filename',
            'status', 'status_display', 'notes', 'analysis_result', 'confidence_score',
            'anomalies_detected', 'anomaly_details', 'created_at', 'updated_at', 'analyzed_at'
        ]
        read_only_fields = [
            'id', 'clinician', 'status', 'analysis_result', 'confidence_score',
            'anomalies_detected', 'anomaly_details', 'created_at', 'updated_at', 'analyzed_at'
        ]

    def get_image_url(self, obj):
        request = self.context.get('request')
        if obj.image and request:
            return request.build_absolute_uri(obj.image.url)
        return None

    def create(self, validated_data):
        request = self.context.get('request')
        validated_data['clinician'] = request.user
        if 'image' in validated_data:
            validated_data['original_filename'] = validated_data['image'].name
        return super().create(validated_data)


class UltrasoundScanListSerializer(serializers.ModelSerializer):
    scan_type_display = serializers.CharField(source='get_scan_type_display', read_only=True)
    status_display = serializers.CharField(source='get_status_display', read_only=True)

    class Meta:
        model = UltrasoundScan
        fields = [
            'id', 'patient_name', 'scan_type', 'scan_type_display',
            'status', 'status_display', 'anomalies_detected',
            'confidence_score', 'created_at'
        ]
