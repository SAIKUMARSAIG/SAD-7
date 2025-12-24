from pydantic_settings import BaseSettings

class Settings(BaseSettings):
    PROJECT_NAME: str = "Smart Attendance System"
    API_V1_STR: str = "/api/v1"
    SECRET_KEY: str = "YOUR_SUPER_SECRET_KEY_CHANGE_IN_PRODUCTION"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 30
    
    # Database
    # Connecting to local MySQL 'major' database
    DATABASE_URL: str = "mysql+pymysql://root:9014090842%40Sai@localhost:3306/major"
    
    # Celery
    CELERY_BROKER_URL: str = "redis://localhost:6379/0"
    CELERY_RESULT_BACKEND: str = "redis://localhost:6379/0"

    # Email Settings
    SMTP_SERVER: str = "smtp.gmail.com"
    SMTP_PORT: int = 587
    SMTP_USER: str = "sakethkumar71@gmail.com"
    SMTP_PASSWORD: str = "mqbf chck aozd hhro"

    # SMS Settings (Twilio)
    TWILIO_ACCOUNT_SID: str = "your_account_sid" # REPLACE THIS
    TWILIO_AUTH_TOKEN: str = "your_auth_token"   # REPLACE THIS
    TWILIO_PHONE_NUMBER: str = "+1234567890"    # REPLACE THIS

    class Config:
        env_file = ".env"

settings = Settings()
