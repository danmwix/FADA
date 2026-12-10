import os
from django.conf import settings
from rest_framework import status, permissions
from rest_framework.response import Response
from rest_framework.views import APIView


class ChatbotView(APIView):
    """
    FADA AI Chatbot endpoint.
    Uses Groq API. Set GROQ_API_KEY in backend/.env.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        message = (request.data.get('message') or '').strip()
        if not message:
            return Response({'error': 'Message is required.'}, status=status.HTTP_400_BAD_REQUEST)

        groq_api_key = getattr(settings, 'GROQ_API_KEY', '') or os.getenv('GROQ_API_KEY') or ''
        role = getattr(request.user, 'role', 'user')
        name = request.user.get_full_name() or request.user.email

        if not groq_api_key:
            return Response({
                'reply': (
                    f"Hello {name}. I'm FADA. The AI chatbot key is not configured yet "
                    "(set GROQ_API_KEY in backend/.env and restart the server)."
                ),
                'source': 'fallback'
            })

        try:
            from groq import Groq
            client = Groq(api_key=groq_api_key)

            if role == 'clinician':
                system = (
                    "You are FADA, an AI assistant for clinicians using a fetal anomaly detection platform. "
                    "Help interpret ultrasound analysis results for fetal brain (CSP, ventricles, malformations) "
                    "and congenital heart disease screening. Be concise, professional, and always state that "
                    "AI output is decision support only and not a diagnosis."
                )
            else:
                system = (
                    "You are FADA, a friendly AI assistant for expectant mothers. "
                    "Explain ultrasound findings in simple, calm language. "
                    "Never scare the user. Always say a qualified clinician must confirm any result."
                )

            completion = client.chat.completions.create(
                messages=[
                    {"role": "system", "content": system},
                    {"role": "user", "content": message},
                ],
                model="openai/gpt-oss-20b",
                temperature=0.4,
                max_tokens=512,
            )
            reply = completion.choices[0].message.content
            return Response({'reply': reply, 'source': 'groq'})
        except Exception as e:
            return Response({
                'reply': (
                    "I'm having trouble reaching the AI service right now. "
                    "Please try again in a moment, or ask your clinician."
                ),
                'error': str(e),
                'source': 'error'
            }, status=status.HTTP_503_SERVICE_UNAVAILABLE)


class HealthCheckView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request):
        return Response({
            'status': 'ok',
            'service': 'FADA API',
            'version': '1.0.0'
        })