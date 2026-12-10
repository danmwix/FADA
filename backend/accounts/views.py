from rest_framework import generics, status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken
from django.contrib.auth import login
from .models import User, AuditLog
from .serializers import (
    UserSerializer, RegisterSerializer, LoginSerializer,
    ChangePasswordSerializer, AuditLogSerializer
)


def get_tokens_for_user(user):
    refresh = RefreshToken.for_user(user)
    return {
        'refresh': str(refresh),
        'access': str(refresh.access_token),
    }


def log_action(user, action, request, description='', metadata=None):
    AuditLog.objects.create(
        user=user,
        action=action,
        description=description,
        ip_address=request.META.get('REMOTE_ADDR'),
        user_agent=request.META.get('HTTP_USER_AGENT', ''),
        metadata=metadata or {}
    )


class RegisterView(generics.CreateAPIView):
    queryset = User.objects.all()
    permission_classes = [permissions.AllowAny]
    serializer_class = RegisterSerializer

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        log_action(user, 'register', request, f'New {user.role} registered')
        tokens = get_tokens_for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'tokens': tokens,
            'message': f'Welcome {user.get_full_name()}! Account created successfully.'
        }, status=status.HTTP_201_CREATED)


class LoginView(APIView):
    permission_classes = [permissions.AllowAny]

    def post(self, request):
        serializer = LoginSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        user = serializer.validated_data['user']
        tokens = get_tokens_for_user(user)
        log_action(user, 'login', request, f'{user.role} logged in')
        return Response({
            'user': UserSerializer(user).data,
            'tokens': tokens,
            'message': f'Welcome back, {user.get_full_name()}!'
        })


class LogoutView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        # Client discards tokens. Optional blacklist needs rest_framework_simplejwt.token_blacklist app.
        log_action(request.user, 'logout', request)
        return Response({'message': 'Successfully logged out.'})


class ProfileView(generics.RetrieveUpdateAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer

    def get_object(self):
        return self.request.user


class ChangePasswordView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        serializer = ChangePasswordSerializer(data=request.data, context={'request': request})
        serializer.is_valid(raise_exception=True)
        request.user.set_password(serializer.validated_data['new_password'])
        request.user.save()
        log_action(request.user, 'account_update', request, 'Password changed')
        return Response({'message': 'Password updated successfully.'})


class MeView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        return Response(UserSerializer(request.user).data)


class MotherByRegistrationView(APIView):
    """Clinician looks up a mother by registration number."""
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        if not request.user.is_clinician():
            return Response({'error': 'Clinicians only.'}, status=status.HTTP_403_FORBIDDEN)
        reg = request.query_params.get('registration_number', '').strip()
        if not reg:
            return Response({'error': 'registration_number required'}, status=status.HTTP_400_BAD_REQUEST)
        try:
            mother = User.objects.get(role='mother', registration_number=reg)
        except User.DoesNotExist:
            return Response({'error': 'No mother found with that registration number.'}, status=status.HTTP_404_NOT_FOUND)
        return Response(UserSerializer(mother).data)


# Admin only views
class AdminUserListView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = UserSerializer
    queryset = User.objects.all()
    filterset_fields = ['role', 'is_active', 'is_verified']
    search_fields = ['email', 'first_name', 'last_name']

    def get_queryset(self):
        if not self.request.user.is_admin_user():
            return User.objects.none()
        return super().get_queryset()


class AdminAuditLogView(generics.ListAPIView):
    permission_classes = [permissions.IsAuthenticated]
    serializer_class = AuditLogSerializer
    queryset = AuditLog.objects.all()
    filterset_fields = ['action', 'user']
    search_fields = ['description', 'user__email']

    def get_queryset(self):
        if not self.request.user.is_admin_user():
            return AuditLog.objects.none()
        return super().get_queryset()