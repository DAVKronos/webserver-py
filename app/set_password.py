"""Links that let a user set a (new) password: invites for new users and "forgot password".

The token in the link is a signed JWT, so nothing is stored in the database. It is
single use because it carries a fingerprint of the user's password hash at the
time it was made: once the password changes, that token and every older one stop
working.
"""
import hashlib
import hmac
import secrets
import time
from datetime import datetime, timedelta, timezone
from html import escape
from typing import Literal, Optional

from jose import JWTError, jwt
from sqlmodel import select

from .authentication import hash_password
from .config import config
from .mail import Mail, SendResult, send_mail, site_url
from .models.user import User

PURPOSE = "set_password"
Kind = Literal["invite", "reset"]

# Minutes a link stays valid, overridable in [authentication.set_password_token].
# OPEN DECISION: these defaults (48 h / 2 h) are a proposal, not agreed on yet.
DEFAULT_EXPIRATION_MINUTES = {"invite": 48 * 60, "reset": 2 * 60}
# Minimum seconds between forgot-password emails to the same address.
DEFAULT_RESET_COOLDOWN_SECONDS = 45
_MAX_COOLDOWN_ENTRIES = 10_000
_reset_sent_until: dict[str, float] = {}

# bcrypt only looks at the first 72 bytes.
MIN_PASSWORD_LENGTH = 8
MAX_PASSWORD_BYTES = 72


def _jwt_settings():
    jwt_config = config["authentication"]["jwt"]
    return jwt_config["secret"], jwt_config["algorithm"]


def _expiration_minutes(kind: Kind) -> int:
    token_config = config["authentication"].get("set_password_token", {})
    return token_config.get(f"{kind}_expiration_minutes", DEFAULT_EXPIRATION_MINUTES[kind])


def reset_cooldown_seconds() -> float:
    token_config = config["authentication"].get("set_password_token", {})
    return float(token_config.get("reset_cooldown_seconds", DEFAULT_RESET_COOLDOWN_SECONDS))


def allow_reset_email(email: str, now_monotonic: Optional[float] = None) -> bool:
    """Return True and record a cooldown deadline if this address may receive a reset mail."""
    normalized = email.strip().lower()
    if not normalized:
        return False
    cooldown = reset_cooldown_seconds()
    if cooldown <= 0:
        return True

    current = time.monotonic() if now_monotonic is None else now_monotonic
    if len(_reset_sent_until) >= _MAX_COOLDOWN_ENTRIES:
        expired = [addr for addr, deadline in _reset_sent_until.items() if deadline <= current]
        for addr in expired:
            del _reset_sent_until[addr]

    deadline = _reset_sent_until.get(normalized)
    if deadline is not None and deadline > current:
        return False

    _reset_sent_until[normalized] = current + cooldown
    return True


def _password_fingerprint(password_hash: str) -> str:
    # Keyed, so the token (whose payload anyone can read) reveals nothing about the hash.
    secret, _ = _jwt_settings()
    return hmac.new(secret.encode(), password_hash.encode(), hashlib.sha256).hexdigest()[:16]


def unusable_password_hash() -> str:
    """Password hash for an account nobody can log into until a password is set."""
    return hash_password(secrets.token_urlsafe(32))


def create_set_password_token(user: User, kind: Kind) -> str:
    secret, algo = _jwt_settings()
    now = datetime.now(timezone.utc)
    payload = {
        "sub": str(user.id),
        "purpose": PURPOSE,
        "pwd": _password_fingerprint(user.password),
        "iat": int(now.timestamp()),
        "exp": int((now + timedelta(minutes=_expiration_minutes(kind))).timestamp()),
    }
    return jwt.encode(payload, secret, algorithm=algo)


async def user_for_set_password_token(database, token: str) -> Optional[User]:
    """The user the token belongs to, or None if the token is invalid, expired or already used.

    Locks the user's row until the transaction ends, so two requests with the same
    token can't both get through.
    """
    secret, algo = _jwt_settings()
    try:
        payload = jwt.decode(token, secret, algorithms=[algo])
    except JWTError:
        return None

    if payload.get("purpose") != PURPOSE:
        return None
    try:
        user_id = int(payload["sub"])
        fingerprint = str(payload["pwd"])
    except (KeyError, TypeError, ValueError):
        return None

    query = select(User).where(User.id == user_id).with_for_update()
    user = (await database.exec(query)).first()
    if not user or not hmac.compare_digest(fingerprint, _password_fingerprint(user.password)):
        return None
    return user


def set_password_mail(user: User, kind: Kind) -> Mail:
    link = site_url(f"/users/reset_password?token={create_set_password_token(user, kind)}")
    minutes = _expiration_minutes(kind)
    if minutes % 60:
        valid_nl, valid_en = f"{minutes} minuten", f"{minutes} minutes"
    else:
        hours = minutes // 60
        valid_nl, valid_en = f"{hours} uur", f"{hours} hour" + ("s" if hours != 1 else "")

    if kind == "invite":
        subject = "Welkom bij Kronos: stel je wachtwoord in / Welcome to Kronos: set your password"
        nl = [
            f"Hoi {user.name},",
            "Er is een account voor je aangemaakt op de website van Kronos. "
            "Via de link hieronder kies je je wachtwoord. Daarna log je in met dit e-mailadres.",
        ]
        en = [
            f"Hi {user.name},",
            "An account has been created for you on the Kronos website. "
            "Use the link below to choose your password, then log in with this email address.",
        ]
    else:
        subject = "Nieuw wachtwoord instellen / Reset your password"
        nl = [
            f"Hoi {user.name},",
            "Iemand (hopelijk jij) heeft gevraagd om je wachtwoord voor de website van Kronos opnieuw in te stellen. "
            "Via de link hieronder kies je een nieuw wachtwoord. Heb je dit niet aangevraagd? Dan kun je deze mail negeren.",
        ]
        en = [
            f"Hi {user.name},",
            "Someone (hopefully you) asked to reset your password for the Kronos website. "
            "Use the link below to choose a new one. If you didn't ask for this, you can ignore this email.",
        ]
    nl.append(f"De link is {valid_nl} geldig en werkt maar één keer.")
    en.append(f"The link is valid for {valid_en} and works only once.")

    text = "\n\n".join(nl + [link, "-- English below --"] + en + [link]) + "\n"

    def paragraphs(lines):
        return "".join(f"<p>{escape(line)}</p>" for line in lines)

    link_html = f'<p><a href="{escape(link)}">{escape(link)}</a></p>'
    html = (
        "<html><body style=\"font-family: sans-serif\">"
        f"{paragraphs(nl)}{link_html}<hr>{paragraphs(en)}{link_html}"
        "</body></html>"
    )
    return Mail(to=user.email, subject=subject, text=text, html=html)


async def send_set_password_mail(user: User, kind: Kind) -> SendResult:
    return await send_mail(set_password_mail(user, kind))
