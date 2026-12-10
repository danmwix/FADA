from django.urls import path
from .views import ChatbotView, HealthCheckView

urlpatterns = [
    path('health/', HealthCheckView.as_view(), name='health'),
    path('chatbot/', ChatbotView.as_view(), name='chatbot'),
]
