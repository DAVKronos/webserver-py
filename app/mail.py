"""Sending email over SMTP, configured by the [mail] section of config.toml.

Without a [mail] section (or without a host in it) nothing is sent: the message
is printed to the server log instead, so local development works without SMTP.
"""
import smtplib
import ssl
from dataclasses import dataclass
from email.message import EmailMessage
from email.utils import formataddr, formatdate, make_msgid
from typing import Literal, Optional

from anyio import to_thread

from .config import config

DEFAULT_PORTS = {"ssl": 465, "starttls": 587, "none": 25}

SendResult = Literal["sent", "logged", "failed"]


@dataclass
class Mail:
    to: str
    subject: str
    text: str
    html: Optional[str] = None


def mail_config() -> Optional[dict]:
    cfg = config.get("mail")
    if not cfg or not cfg.get("host"):
        return None
    return cfg


def site_url(path: str = "") -> str:
    """Absolute URL of a page on the website, for links in emails.

    Comes from config, never from the request's Host header (which a client controls).
    """
    base = config.get("mail", {}).get("site_url", "http://localhost:8000")
    return base.rstrip("/") + "/" + path.lstrip("/")


def _build_message(mail: Mail, cfg: dict) -> EmailMessage:
    from_address = cfg["from_address"]
    msg = EmailMessage()
    msg["From"] = formataddr((cfg.get("from_name", ""), from_address))
    msg["To"] = mail.to
    msg["Subject"] = mail.subject
    msg["Date"] = formatdate(localtime=True)
    msg["Message-ID"] = make_msgid(domain=from_address.rpartition("@")[2] or None)
    msg.set_content(mail.text)
    if mail.html:
        msg.add_alternative(mail.html, subtype="html")
    return msg


def _send_blocking(msg: EmailMessage, cfg: dict) -> None:
    security = cfg.get("security", "starttls")
    if security not in DEFAULT_PORTS:
        raise ValueError(f"[mail] security must be one of {list(DEFAULT_PORTS)}, not {security!r}")
    host = cfg["host"]
    port = cfg.get("port", DEFAULT_PORTS[security])
    timeout = cfg.get("timeout_seconds", 15)

    if security == "ssl":
        smtp = smtplib.SMTP_SSL(host, port, timeout=timeout, context=ssl.create_default_context())
    else:
        smtp = smtplib.SMTP(host, port, timeout=timeout)

    with smtp:
        if security == "starttls":
            smtp.starttls(context=ssl.create_default_context())
        if cfg.get("username"):
            smtp.login(cfg["username"], cfg.get("password", ""))
        smtp.send_message(msg)


async def send_mail(mail: Mail) -> SendResult:
    """Send a mail. Never raises: failures are logged and reported as "failed"."""
    cfg = mail_config()
    if cfg is None:
        print(
            "[mail] No [mail] host configured, so this email was NOT sent:\n"
            f"  To: {mail.to}\n  Subject: {mail.subject}\n\n{mail.text}",
            flush=True,
        )
        return "logged"

    try:
        msg = _build_message(mail, cfg)
        # smtplib blocks, so keep it off the event loop.
        await to_thread.run_sync(_send_blocking, msg, cfg)
    except Exception as e:
        print(f"[mail] Sending '{mail.subject}' to {mail.to} failed: {e!r}", flush=True)
        return "failed"

    print(f"[mail] Sent '{mail.subject}' to {mail.to}", flush=True)
    return "sent"
