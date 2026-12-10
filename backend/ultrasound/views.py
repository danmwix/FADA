import traceback
from django.utils import timezone
from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework.parsers import MultiPartParser, FormParser
from accounts.views import log_action
from .models import UltrasoundScan
from .serializers import UltrasoundScanSerializer, UltrasoundScanListSerializer


class IsClinician(permissions.BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.is_clinician()


class UltrasoundScanListCreateView(generics.ListCreateAPIView):
    permission_classes = [IsClinician]
    parser_classes = [MultiPartParser, FormParser]

    def get_serializer_class(self):
        if self.request.method == 'GET':
            return UltrasoundScanListSerializer
        return UltrasoundScanSerializer

    def get_queryset(self):
        return UltrasoundScan.objects.filter(clinician=self.request.user)

    def perform_create(self, serializer):
        scan = serializer.save()
        log_action(
            self.request.user, 'upload', self.request,
            f'Uploaded {scan.get_scan_type_display()} for {scan.patient_name or "patient"}',
            {'scan_id': scan.id, 'scan_type': scan.scan_type}
        )


class UltrasoundScanDetailView(generics.RetrieveUpdateDestroyAPIView):
    permission_classes = [IsClinician]
    serializer_class = UltrasoundScanSerializer
    parser_classes = [MultiPartParser, FormParser]

    def get_queryset(self):
        return UltrasoundScan.objects.filter(clinician=self.request.user)


class AnalyzeScanView(APIView):
    permission_classes = [IsClinician]

    def post(self, request, pk):
        try:
            scan = UltrasoundScan.objects.get(pk=pk, clinician=request.user)
        except UltrasoundScan.DoesNotExist:
            return Response({'error': 'Scan not found.'}, status=status.HTTP_404_NOT_FOUND)

        if scan.status == 'analyzing':
            return Response({'error': 'Analysis already in progress.'}, status=status.HTTP_400_BAD_REQUEST)

        if not scan.image:
            return Response({'error': 'Scan has no image.'}, status=status.HTTP_400_BAD_REQUEST)

        scan.status = 'analyzing'
        scan.save(update_fields=['status'])

        try:
            from ml.inference import analyze_scan
            result = analyze_scan(scan.image.path, scan.scan_type)
        except Exception as e:
            traceback.print_exc()
            scan.status = 'failed'
            scan.save(update_fields=['status'])
            return Response(
                {'error': f'Analysis failed: {type(e).__name__}: {e}'},
                status=status.HTTP_500_INTERNAL_SERVER_ERROR,
            )

        analysis_result = dict(result.get('analysis_result') or {})
        simple_explanation = result.get('simple_explanation')
        if simple_explanation and 'simple_explanation' not in analysis_result:
            analysis_result['simple_explanation'] = simple_explanation

        scan.analysis_result = analysis_result
        scan.confidence_score = float(result.get('confidence_score') or 0)
        scan.anomalies_detected = bool(result.get('anomalies_detected'))
        scan.anomaly_details = result.get('anomaly_details') or ''
        scan.status = 'analyzed'
        scan.analyzed_at = timezone.now()
        scan.save()

        log_action(
            request.user, 'analyze', request,
            f'Analyzed scan #{scan.id}',
            {
                'scan_id': scan.id,
                'anomalies': scan.anomalies_detected,
                'confidence': scan.confidence_score,
            },
        )

        serializer = UltrasoundScanSerializer(scan, context={'request': request})
        return Response({
            'message': 'Analysis completed.',
            'scan': serializer.data,
            'simple_explanation': simple_explanation,
        })