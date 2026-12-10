from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    RegisterView, LoginView, LogoutView, ProfileView,
    ChangePasswordView, MeView, MotherByRegistrationView,
    AdminUserListView, AdminAuditLogView
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('login/', LoginView.as_view(), name='login'),
    path('logout/', LogoutView.as_view(), name='logout'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('me/', MeView.as_view(), name='me'),
    path('profile/', ProfileView.as_view(), name='profile'),
    path('change-password/', ChangePasswordView.as_view(), name='change_password'),
    path('mothers/by-registration/', MotherByRegistrationView.as_view(), name='mother_by_reg'),
    # Admin
    path('admin/users/', AdminUserListView.as_view(), name='admin_users'),
    path('admin/audit-logs/', AdminAuditLogView.as_view(), name='admin_audit_logs'),
]