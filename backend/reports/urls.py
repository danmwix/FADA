from django.urls import path
from .views import (
    ReportListCreateView,
    ReportDetailView,
    SendReportView,
    ReportPDFView,
    MotherReportsView,
    MotherReportDetailView,
    ConsultationBookingListCreateView,
    AdminPaymentsView,
    InitiateBookingPaymentView,
    MpesaCallbackView,
)

urlpatterns = [
    path('', ReportListCreateView.as_view(), name='report_list_create'),
    path('<int:pk>/', ReportDetailView.as_view(), name='report_detail'),
    path('<int:pk>/send/', SendReportView.as_view(), name='report_send'),
    path('<int:pk>/pdf/', ReportPDFView.as_view(), name='report_pdf'),
    path('my-reports/', MotherReportsView.as_view(), name='mother_reports'),
    path('my-reports/<int:pk>/', MotherReportDetailView.as_view(), name='mother_report_detail'),
    path('bookings/', ConsultationBookingListCreateView.as_view(), name='consultation_bookings'),
    path('bookings/<int:pk>/pay/', InitiateBookingPaymentView.as_view(), name='booking_pay'),
    path('payments/mpesa/callback/', MpesaCallbackView.as_view(), name='mpesa_callback'),
    path('admin/payments/', AdminPaymentsView.as_view(), name='admin_payments'),
]