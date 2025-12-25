# backend/app/services/email_service.py
import smtplib
from email.mime.text import MIMEText
import os
from dotenv import load_dotenv

load_dotenv()


def send_pnl_alert(pnl: float):
    sender = os.getenv("SMTP_USER")
    recipient = os.getenv("RECIPIENT_EMAIL")
    password = os.getenv("SMTP_PASSWORD")

    subject = f"Portfolio Alert: Daily PnL is ${pnl:,.2f}"
    body = f"Your portfolio's profit for the day has reached ${pnl:,.2f}."

    msg = MIMEText(body)
    msg['Subject'] = subject
    msg['From'] = sender
    msg['To'] = recipient

    try:
        with smtplib.SMTP(os.getenv("SMTP_SERVER"), int(os.getenv("SMTP_PORT"))) as server:
            server.starttls()
            server.login(sender, password)
            server.sendmail(sender, recipient, msg.as_string())
            print("Email alert sent successfully.")
    except Exception as e:
        print(f"Failed to send email: {e}")