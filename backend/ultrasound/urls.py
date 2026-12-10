from django.urls import path
from .views import (
    UltrasoundScanListCreateView,
    UltrasoundScanDetailView,
    AnalyzeScanView,
)

urlpatterns = [
    path('scans/', UltrasoundScanListCreateView.as_view(), name='scan_list_create'),
    path('scans/<int:pk>/', UltrasoundScanDetailView.as_view(), name='scan_detail'),
    path('scans/<int:pk>/analyze/', AnalyzeScanView.as_view(), name='scan_analyze'),
]
