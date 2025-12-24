from typing import List
import logging
import smtplib
from email.mime.text import MIMEText
from email.mime.multipart import MIMEMultipart
from backend.app.core.config import settings

# Configure logging
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class NotificationService:
    def __init__(self):
        self.smtp_server = settings.SMTP_SERVER
        self.smtp_port = settings.SMTP_PORT
        self.smtp_user = settings.SMTP_USER
        self.smtp_password = settings.SMTP_PASSWORD
        
        # Twilio Config
        self.twilio_sid = settings.TWILIO_ACCOUNT_SID
        self.twilio_token = settings.TWILIO_AUTH_TOKEN
        self.twilio_from = settings.TWILIO_PHONE_NUMBER
        
        self.twilio_client = None
        try:
            if "your_account_sid" not in self.twilio_sid:
                from twilio.rest import Client
                self.twilio_client = Client(self.twilio_sid, self.twilio_token)
        except Exception as e:
            logger.warning(f"Failed to initialize Twilio client: {e}")

    def send_email(self, to_email: str, subject: str, body: str):
        """
        Sends an email using configured SMTP settings.
        """
        # Check if using placeholder
        if "your_" in self.smtp_user or "your_" in self.smtp_password:
            logger.info(f"[MOCK EMAIL] To: {to_email} | Subject: {subject}") 
            logger.info("To send real emails, update SMTP settings in backend/app/core/config.py")
            return True

        try:
            msg = MIMEMultipart()
            msg['From'] = self.smtp_user
            msg['To'] = to_email
            msg['Subject'] = subject

            msg.attach(MIMEText(body, 'plain'))

            server = smtplib.SMTP(self.smtp_server, self.smtp_port)
            server.starttls()
            server.login(self.smtp_user, self.smtp_password)
            text = msg.as_string()
            server.sendmail(self.smtp_user, to_email, text)
            server.quit()
            logger.info(f"[EMAIL SENT] To: {to_email}")
            return True
        except Exception as e:
            logger.error(f"Failed to send email: {e}")
            return False

    def send_sms(self, phone_number: str, message: str):
        """
        Sends an SMS using Twilio.
        """
        if not self.twilio_client:
            logger.info(f"[MOCK SMS] To: {phone_number} | Message: {message}")
            if "your_" in self.twilio_sid:
                 logger.info("To send real SMS, update TWILIO settings in backend/app/core/config.py")
            return True
            
        try:
            # Format phone number if needed (e.g. assume IN region +91 if missing)
            if not phone_number.startswith("+"):
                phone_number = f"+91{phone_number}" # Defaulting to India as per user context
                
            msg = self.twilio_client.messages.create(
                body=message,
                from_=self.twilio_from,
                to=phone_number
            )
            logger.info(f"[SMS SENT] SID: {msg.sid} | To: {phone_number}")
            return True
        except Exception as e:
            logger.error(f"Failed to send SMS: {e}")
            return False

    def notify_absent_student(self, student_name: str, student_email: str, student_phone: str, class_name: str, date: str):
        """
        High-level method to notify a student they have been marked absent.
        """
        subject = f"Absence Alert: {class_name}"
        body = f"Dear {student_name},\n\nYou have been marked ABSENT for the class '{class_name}' on {date}.\n\nIf this is a mistake, please contact your faculty immediately.\n\nRegards,\nSmartAttend System"
        
        # Send Email
        if student_email and "@" in student_email:
            self.send_email(student_email, subject, body)
            
        # Send SMS
        if student_phone and len(student_phone) >= 10:
            sms_msg = f"Alert: You are marked ABSENT for {class_name} today. Please contact your faculty if this is a mistake."
            self.send_sms(student_phone, sms_msg)

    def notify_late_student(self, student_name: str, student_email: str, student_phone: str, class_name: str):
        """
        Notify a student that they are late and should come to class fast.
        """
        subject = f"Late Alert: {class_name}"
        body = f"Dear {student_name},\n\nYou are late for the class '{class_name}'.\nPlease come to the class immediately.\n\nRegards,\nSmartAttend System"
        
        # Send Email
        if student_email and "@" in student_email:
            self.send_email(student_email, subject, body)
            
        # Send SMS
        if student_phone and len(student_phone) >= 10:
            sms_msg = f"Alert: You are late for {class_name}. Please come fast."
            self.send_sms(student_phone, sms_msg)

notification_service = NotificationService()
