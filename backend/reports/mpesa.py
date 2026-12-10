import base64
import re
from datetime import datetime
import requests
from django.conf import settings


def get_base_url() -> str:
    if getattr(settings, "MPESA_ENV", "sandbox") == "production":
        return "https://api.safaricom.co.ke"
    return "https://sandbox.safaricom.co.ke"


def normalize_kenya_phone(phone: str) -> str:
    digits = re.sub(r"\D", "", phone or "")
    if digits.startswith("254") and len(digits) == 12:
        return digits
    if digits.startswith("0") and len(digits) == 10:
        return "254" + digits[1:]
    if len(digits) == 9 and digits.startswith(("7", "1")):
        return "254" + digits
    raise ValueError("Enter a valid Kenyan M-Pesa phone number (e.g. 0712345678 or 254712345678).")


def get_access_token() -> str:
    key = settings.MPESA_CONSUMER_KEY
    secret = settings.MPESA_CONSUMER_SECRET
    if not key or not secret:
        raise RuntimeError("MPESA_CONSUMER_KEY and MPESA_CONSUMER_SECRET must be set in .env.")

    url = f"{get_base_url()}/oauth/v1/generate?grant_type=client_credentials"
    resp = requests.get(url, auth=(key, secret), timeout=20)
    if resp.status_code != 200:
        raise RuntimeError(f"Daraja OAuth failed ({resp.status_code}): {resp.text}")
    token = resp.json().get("access_token")
    if not token:
        raise RuntimeError("Daraja OAuth response did not include access_token.")
    return token


def initiate_stk_push(*, amount: int, phone_number: str, account_reference: str, transaction_desc: str = "FADA Consultation"):
    if not settings.MPESA_CALLBACK_URL:
        raise RuntimeError("MPESA_CALLBACK_URL is not configured in .env.")

    phone = normalize_kenya_phone(phone_number)
    shortcode = str(settings.MPESA_SHORTCODE)
    passkey = settings.MPESA_PASSKEY
    timestamp = datetime.now().strftime("%Y%m%d%H%M%S")
    raw_password = f"{shortcode}{passkey}{timestamp}"
    password = base64.b64encode(raw_password.encode("utf-8")).decode("utf-8")

    token = get_access_token()
    url = f"{get_base_url()}/mpesa/stkpush/v1/processrequest"
    headers = {
        "Authorization": f"Bearer {token}",
        "Content-Type": "application/json",
    }
    payload = {
        "BusinessShortCode": shortcode,
        "Password": password,
        "Timestamp": timestamp,
        "TransactionType": "CustomerPayBillOnline",
        "Amount": int(amount),
        "PartyA": phone,
        "PartyB": shortcode,
        "PhoneNumber": phone,
        "CallBackURL": settings.MPESA_CALLBACK_URL,
        "AccountReference": str(account_reference)[:12],
        "TransactionDesc": str(transaction_desc)[:13],
    }

    resp = requests.post(url, json=payload, headers=headers, timeout=25)
    data = resp.json() if resp.content else {}
    if resp.status_code >= 400 or str(data.get("ResponseCode")) != "0":
        raise RuntimeError(
            data.get("errorMessage")
            or data.get("ResponseDescription")
            or f"Daraja STK Push error ({resp.status_code})"
        )
    return data