from django.db import models
from django.conf import settings


class UltrasoundScan(models.Model):
    SCAN_TYPE_CHOICES = (
        ('brain', 'Fetal Brain Ultrasound'),
        ('heart', 'Fetal Heart Ultrasound (Congenital)'),
    )

    STATUS_CHOICES = (
        ('uploaded', 'Uploaded'),
        ('analyzing', 'Analyzing'),
        ('analyzed', 'Analyzed'),
        ('failed', 'Analysis Failed'),
    )

    clinician = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='scans',
        limit_choices_to={'role': 'clinician'}
    )
    patient_name = models.CharField(max_length=255, blank=True)
    patient_id = models.CharField(max_length=100, blank=True, null=True)
    scan_type = models.CharField(max_length=20, choices=SCAN_TYPE_CHOICES)
    image = models.ImageField(upload_to='ultrasound_scans/%Y/%m/')
    original_filename = models.CharField(max_length=255, blank=True)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='uploaded')
    notes = models.TextField(blank=True)

    # AI Analysis results (placeholder structure)
    analysis_result = models.JSONField(default=dict, blank=True)
    confidence_score = models.FloatField(blank=True, null=True)
    anomalies_detected = models.BooleanField(default=False)
    anomaly_details = models.TextField(blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)
    analyzed_at = models.DateTimeField(blank=True, null=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Ultrasound Scan'
        verbose_name_plural = 'Ultrasound Scans'

    def __str__(self):
        return f"{self.get_scan_type_display()} - {self.patient_name or 'Unknown'} ({self.status})"
