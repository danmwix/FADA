from django.db import models
from django.conf import settings
from ultrasound.models import UltrasoundScan


class Report(models.Model):
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('sent', 'Sent to Mother'),
        ('viewed', 'Viewed by Mother'),
    )

    scan = models.OneToOneField(
        UltrasoundScan,
        on_delete=models.CASCADE,
        related_name='report',
    )
    clinician = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reports_created',
        limit_choices_to={'role': 'clinician'},
    )
    mother = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='reports_received',
        limit_choices_to={'role': 'mother'},
    )

    # Header / identity (e-file style)
    title = models.CharField(max_length=255)
    registration_number = models.CharField(max_length=50, blank=True)
    patient_full_name = models.CharField(max_length=255, blank=True)
    patient_phone = models.CharField(max_length=30, blank=True)
    patient_email = models.EmailField(blank=True)
    patient_residence = models.CharField(max_length=255, blank=True)

    # Clinical narrative
    summary = models.TextField()
    findings = models.TextField()
    simple_explanation = models.TextField(
        blank=True,
        help_text='Plain-language explanation for the mother',
    )
    recommendations = models.TextField(blank=True)
    clinical_notes = models.TextField(
        blank=True,
        help_text='Optional extra notes from the clinician',
    )

    # Snapshot of AI result (so PDF stays stable even if scan changes)
    scan_type = models.CharField(max_length=20, blank=True)
    ai_label = models.CharField(max_length=255, blank=True)
    confidence_score = models.FloatField(blank=True, null=True)
    anomalies_detected = models.BooleanField(default=False)
    analysis_snapshot = models.JSONField(default=dict, blank=True)

    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    sent_at = models.DateTimeField(blank=True, null=True)
    viewed_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']
        verbose_name = 'Report'
        verbose_name_plural = 'Reports'

    def __str__(self):
        return f"Report: {self.title} ({self.status})"

    def mark_sent(self, mother=None):
        from django.utils import timezone
        if mother is not None:
            self.mother = mother
        self.status = 'sent'
        self.sent_at = timezone.now()
        self.save(update_fields=['mother', 'status', 'sent_at', 'updated_at'])

    def mark_viewed(self):
        from django.utils import timezone
        if self.status == 'sent':
            self.status = 'viewed'
            self.viewed_at = timezone.now()
            self.save(update_fields=['status', 'viewed_at', 'updated_at'])


class ConsultationBooking(models.Model):
    """Placeholder for future payment / consultation booking feature."""
    STATUS_CHOICES = (
        ('pending', 'Pending Payment'),
        ('paid', 'Paid'),
        ('completed', 'Completed'),
        ('cancelled', 'Cancelled'),
    )

    mother = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='bookings',
        limit_choices_to={'role': 'mother'},
    )
    clinician = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name='consultations',
        limit_choices_to={'role': 'clinician'},
    )
    preferred_date = models.DateField()
    preferred_time = models.TimeField(blank=True, null=True)
    reason = models.TextField(blank=True)
    amount = models.DecimalField(max_digits=10, decimal_places=2, default=0)
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='pending')
    payment_reference = models.CharField(max_length=255, blank=True)
    paid_at = models.DateTimeField(blank=True, null=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"Booking by {self.mother} - {self.status}"