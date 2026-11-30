from datetime import datetime, timedelta
from typing import Optional, Any
import bcrypt
import jwt
from .config import settings

def _to_bcrypt_bytes(password: str) -> bytes:
    """Bcrypt 5.0+ raises ValueError above 72 bytes; truncate consistently."""
    return (password or "").encode("utf-8")[:72]

def get_password_hash(password: str) -> str:
    """Mã hóa mật khẩu sử dụng thuật toán bcrypt"""
    salt = bcrypt.gensalt()
    hashed = bcrypt.hashpw(_to_bcrypt_bytes(password), salt)
    return hashed.decode("utf-8")

def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Kiểm tra mật khẩu nhập vào khớp với hash bcrypt"""
    try:
        return bcrypt.checkpw(_to_bcrypt_bytes(plain_password), hashed_password.encode("utf-8"))
    except Exception:
        return False

def create_access_token(subject: str | Any, expires_delta: Optional[timedelta] = None) -> str:
    """Tạo JWT Token có thời hạn sử dụng"""
    if expires_delta:
        expire = datetime.utcnow() + expires_delta
    else:
        expire = datetime.utcnow() + timedelta(minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES)
    
    to_encode = {
        "exp": expire,
        "sub": str(subject),
        "iat": datetime.utcnow()
    }
    
    encoded_jwt = jwt.encode(to_encode, settings.SECRET_KEY, algorithm=settings.ALGORITHM)
    return encoded_jwt

def decode_access_token(token: str) -> Optional[dict]:
    """Giải mã và xác thực tính hợp lệ của JWT token"""
    try:
        payload = jwt.decode(token, settings.SECRET_KEY, algorithms=[settings.ALGORITHM])
        return payload
    except jwt.PyJWTError:
        return None
