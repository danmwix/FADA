
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from django.http import HttpResponse
from django.conf import settings
from django.utils import timezone

from .mpesa import initiate_stk_push
from accounts.views import log_action
from accounts.models import User
from ultrasound.models import UltrasoundScan
from .models import Report, ConsultationBooking
from .serializers import ReportSerializer, ConsultationBookingSerializer


# ============================================================
# CONSULTATION FEE TIERS
# ============================================================

FEE_TIERS = {
    "test": 1,
    "followup": int(getattr(settings, "CONSULTATION_FEE_FOLLOWUP", 500)),
    "standard": int(getattr(settings, "CONSULTATION_FEE_STANDARD", 1000)),
    "specialist": int(getattr(settings, "CONSULTATION_FEE_SPECIALIST", 2500)),
}


# ============================================================
# PERMISSIONS
# ============================================================

class IsClinician(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_clinician()


class IsMother(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_mother()


# ============================================================
# REPORT HELPERS
# ============================================================

def _fill_report_from_scan_and_mother(report, scan, mother=None, extra=None):
    """Populate e-file fields from scan analysis + mother profile."""
    extra = extra or {}
    ar = scan.analysis_result or {}
    raw = ar.get("raw") or {}

    report.scan_type = scan.scan_type
    report.ai_label = raw.get("label") or ar.get("label") or ""
    report.confidence_score = scan.confidence_score
    report.anomalies_detected = bool(scan.anomalies_detected)
    report.analysis_snapshot = ar if isinstance(ar, dict) else {}

    report.simple_explanation = (
        extra.get("simple_explanation")
        or ar.get("simple_explanation")
        or ""
    )

    if not report.findings:
        report.findings = ar.get("findings") or scan.anomaly_details or ""

    if not report.summary:
        report.summary = (
            ar.get("findings") or report.findings or "Analysis completed."
        )

    if not report.recommendations:
        report.recommendations = (
            "Please discuss these results with your clinician. "
            "AI results are for decision support only and are not a final diagnosis."
        )

    if not report.title:
        report.title = (
            f"Ultrasound Report – {scan.get_scan_type_display()} – "
            f"{scan.patient_name or (mother.get_full_name() if mother else 'Patient')}"
        )

    if mother:
        report.mother = mother
        report.registration_number = mother.registration_number or ""
        report.patient_full_name = mother.get_full_name() or ""
        report.patient_phone = mother.phone_number or ""
        report.patient_email = mother.email or ""

    elif scan.patient_name and not report.patient_full_name:
        report.patient_full_name = scan.patient_name

    return report


# ============================================================
# REPORT MANAGEMENT
# ============================================================

class ReportListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsClinician]
    serializer_class = ReportSerializer

    def get_queryset(self):
        return Report.objects.filter(clinician=self.request.user)

    def create(self, request, *args, **kwargs):
        scan_id = request.data.get("scan")

        if not scan_id:
            return Response(
                {"error": "scan is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            scan = UltrasoundScan.objects.get(
                pk=scan_id,
                clinician=request.user
            )
        except UltrasoundScan.DoesNotExist:
            return Response(
                {"error": "Scan not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if hasattr(scan, "report"):
            return Response(
                {
                    "error": "A report already exists for this scan.",
                    "report_id": scan.report.id,
                },
                status=status.HTTP_400_BAD_REQUEST,
            )

        mother = None

        mother_id = request.data.get("mother_id") or request.data.get("mother")
        reg = (request.data.get("registration_number") or "").strip()

        if mother_id:
            mother = User.objects.filter(
                pk=mother_id,
                role="mother"
            ).first()

        elif reg:
            mother = User.objects.filter(
                role="mother",
                registration_number=reg
            ).first()

        report = Report(
            scan=scan,
            clinician=request.user,
            title=request.data.get("title") or "",
            summary=request.data.get("summary") or "",
            findings=request.data.get("findings") or "",
            recommendations=request.data.get("recommendations") or "",
            clinical_notes=request.data.get("clinical_notes") or "",
            simple_explanation=request.data.get("simple_explanation") or "",
        )

        _fill_report_from_scan_and_mother(
            report,
            scan,
            mother,
            extra=request.data
        )

        report.save()

        log_action(
            request.user,
            "report_create",
            request,
            f"Created report #{report.id}"
        )

        return Response(
            ReportSerializer(report).data,
            status=status.HTTP_201_CREATED
        )


class ReportDetailView(generics.RetrieveUpdateAPIView):
    permission_classes = [IsClinician]
    serializer_class = ReportSerializer

    def get_queryset(self):
        return Report.objects.filter(clinician=self.request.user)


class SendReportView(APIView):
    permission_classes = [IsClinician]

    def post(self, request, pk):
        try:
            report = Report.objects.select_related(
                "scan", "mother"
            ).get(
                pk=pk,
                clinician=request.user
            )

        except Report.DoesNotExist:
            return Response(
                {"error": "Report not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        mother_id = request.data.get("mother_id")
        reg = (request.data.get("registration_number") or "").strip()

        mother = None

        if mother_id:
            mother = User.objects.filter(
                pk=mother_id,
                role="mother"
            ).first()

        elif reg:
            mother = User.objects.filter(
                role="mother",
                registration_number=reg
            ).first()

        elif report.mother_id:
            mother = report.mother

        if not mother:
            return Response(
                {
                    "error": (
                        "Mother not found. Provide mother_id "
                        "or registration_number."
                    )
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        report.registration_number = (
            mother.registration_number or report.registration_number
        )
        report.patient_full_name = (
            mother.get_full_name() or report.patient_full_name
        )
        report.patient_phone = mother.phone_number or report.patient_phone
        report.patient_email = mother.email or report.patient_email

        report.mark_sent(mother=mother)

        log_action(
            request.user,
            "report_send",
            request,
            f"Sent report #{report.id} to {mother.email}",
            {
                "report_id": report.id,
                "mother_id": mother.id
            },
        )

        return Response(
            {
                "message": f"Report sent to {mother.get_full_name()}.",
                "report": ReportSerializer(report).data,
            }
        )


class ReportPDFView(APIView):
    """Download e-file PDF. Clinician (owner) or mother (recipient) only."""

    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            report = Report.objects.select_related(
                "scan", "clinician", "mother"
            ).get(pk=pk)

        except Report.DoesNotExist:
            return Response(
                {"error": "Report not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        user = request.user

        allowed = (
            (user.is_clinician() and report.clinician_id == user.id)
            or (
                user.is_mother()
                and report.mother_id == user.id
                and report.status in ("sent", "viewed")
            )
            or user.is_admin_user()
        )

        if not allowed:
            return Response(
                {"error": "Not allowed."},
                status=status.HTTP_403_FORBIDDEN
            )

        if user.is_mother():
            report.mark_viewed()

        from .pdf import build_report_pdf

        pdf_bytes = build_report_pdf(report)

        filename = f"FADA_Report_{report.registration_number or report.id}.pdf"

        response = HttpResponse(
            pdf_bytes,
            content_type="application/pdf"
        )

        response["Content-Disposition"] = (
            f'attachment; filename="{filename}"'
        )

        return response


# ============================================================
# MOTHER REPORTS
# ============================================================

class MotherReportsView(generics.ListAPIView):
    permission_classes = [IsMother]
    serializer_class = ReportSerializer

    def get_queryset(self):
        return Report.objects.filter(
            mother=self.request.user,
            status__in=["sent", "viewed"]
        )


class MotherReportDetailView(generics.RetrieveAPIView):
    permission_classes = [IsMother]
    serializer_class = ReportSerializer

    def get_queryset(self):
        return Report.objects.filter(
            mother=self.request.user
        )

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()
        instance.mark_viewed()

        return Response(
            ReportSerializer(instance).data
        )


# ============================================================
# CONSULTATION BOOKINGS
# ============================================================

class ConsultationBookingListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsMother]
    serializer_class = ConsultationBookingSerializer

    def get_queryset(self):
        return ConsultationBooking.objects.filter(
            mother=self.request.user
        )

    def perform_create(self, serializer):
        serializer.save(
            mother=self.request.user,
            status="pending"
        )


class AdminPaymentsView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = ConsultationBookingSerializer
    queryset = ConsultationBooking.objects.all()

    def get_queryset(self):
        if not self.request.user.is_admin_user():
            return ConsultationBooking.objects.none()

        return super().get_queryset()


# ============================================================
# M-PESA STK PUSH PAYMENT INITIATION
# ============================================================

class InitiateBookingPaymentView(APIView):
    """
    Trigger Daraja M-Pesa STK Push for a mother's consultation booking.
    """

    permission_classes = [IsMother]

    def post(self, request, pk):
        try:
            booking = ConsultationBooking.objects.get(
                pk=pk,
                mother=request.user
            )

        except ConsultationBooking.DoesNotExist:
            return Response(
                {"error": "Booking not found."},
                status=status.HTTP_404_NOT_FOUND
            )

        if booking.status == "paid":
            return Response(
                {
                    "message": "This consultation is already paid.",
                    "booking": ConsultationBookingSerializer(booking).data,
                }
            )

        # Get phone number
        phone = (
            request.data.get("phone_number")
            or getattr(request.user, "phone_number", "")
            or ""
        ).strip()

        if not phone:
            return Response(
                {"error": "A valid M-Pesa phone number is required."},
                status=status.HTTP_400_BAD_REQUEST
            )

        # Get configured consultation fee
        tier = (
            request.data.get("fee_tier") or "standard"
        ).lower().strip()

        if tier not in FEE_TIERS:
            return Response(
                {
                    "error": "Invalid fee tier.",
                    "available_tiers": list(FEE_TIERS.keys()),
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        amount = FEE_TIERS[tier]

        if amount < 1:
            return Response(
                {"error": "Invalid consultation fee configuration."},
                status=status.HTTP_400_BAD_REQUEST
            )

        try:
            daraja_res = initiate_stk_push(
                amount=amount,
                phone_number=phone,
                account_reference=f"FADABKG{booking.id}",
                transaction_desc="Consultation",
            )

        except ValueError as e:
            return Response(
                {"error": str(e)},
                status=status.HTTP_400_BAD_REQUEST
            )

        except Exception as e:
            return Response(
                {"error": f"M-Pesa STK Push failed: {e}"},
                status=status.HTTP_502_BAD_GATEWAY
            )

        # Save CheckoutRequestID so the callback can identify the booking
        checkout_request_id = daraja_res.get("CheckoutRequestID", "")

        if not checkout_request_id:
            return Response(
                {"error": "M-Pesa did not return a CheckoutRequestID."},
                status=status.HTTP_502_BAD_GATEWAY
            )

        booking.amount = amount
        booking.payment_reference = checkout_request_id
        booking.status = "pending"

        booking.save(
            update_fields=[
                "amount",
                "payment_reference",
                "status"
            ]
        )

        return Response(
            {
                "message": (
                    daraja_res.get("CustomerMessage")
                    or "STK Push sent. Enter your M-Pesa PIN on your phone."
                ),
                "checkout_request_id": checkout_request_id,
                "fee_tier": tier,
                "amount": amount,
                "booking": ConsultationBookingSerializer(booking).data,
            },
            status=status.HTTP_200_OK
        )


# ============================================================
# M-PESA CALLBACK
# ============================================================

class MpesaCallbackView(APIView):
    """
    Safaricom Daraja STK Push callback URL.
    Receives the payment result and updates the booking.
    """

    permission_classes = [permissions.AllowAny]

    def post(self, request):
        body = request.data or {}

        stk_callback = (
            body.get("Body", {}).get("stkCallback", {})
        )

        checkout_request_id = stk_callback.get(
            "CheckoutRequestID", ""
        )

        result_code = stk_callback.get("ResultCode")

        if not checkout_request_id:
            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                },
                status=status.HTTP_200_OK
            )

        booking = ConsultationBooking.objects.filter(
            payment_reference=checkout_request_id
        ).first()

        if not booking:
            return Response(
                {
                    "ResultCode": 0,
                    "ResultDesc": "Accepted"
                },
                status=status.HTTP_200_OK
            )

        # Successful payment
        if result_code == 0:

            items = (
                stk_callback.get("CallbackMetadata", {}).get("Item", [])
            )

            metadata = {
                item.get("Name"): item.get("Value")
                for item in items
                if isinstance(item, dict)
            }

            receipt = metadata.get("MpesaReceiptNumber")

            booking.status = "paid"

            if receipt:
                booking.payment_reference = str(receipt)

            if not booking.paid_at:
                booking.paid_at = timezone.now()

            booking.save(
                update_fields=[
                    "status",
                    "payment_reference",
                    "paid_at"
                ]
            )

        # Failed or cancelled payment
        else:
            booking.status = "failed"

            booking.save(
                update_fields=["status"]
            )

        return Response(
            {
                "ResultCode": 0,
                "ResultDesc": "Accepted"
            },
            status=status.HTTP_200_OK
        )
