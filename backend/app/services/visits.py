import ipaddress
import socket
from datetime import datetime, timedelta, timezone
from urllib.parse import urlparse

from ..config import settings
from ..models import Visit

BLOCKED_SUFFIXES = (".internal", ".local", ".localhost", ".railway.internal")


def _is_ip(host: str) -> bool:
    try:
        ipaddress.ip_address(host.strip("[]"))
        return True
    except ValueError:
        return False


def site_origin(url: str) -> str:
    """Validate a site URL and return its origin. Public https only, unless ALLOW_PRIVATE_URLS=1 (local dev).
    Raises ValueError. Stops a site from pointing fetch_page at internal addresses (SSRF)."""
    u = urlparse(url.strip() if "://" in url else f"https://{url.strip()}")
    host = (u.hostname or "").lower()
    if u.scheme not in ("http", "https") or not host or u.username or u.password:
        raise ValueError("url must be an http(s) website without credentials")
    if settings.allow_private_urls:
        return f"{u.scheme}://{u.netloc}"
    if u.scheme != "https":
        raise ValueError("url must use https")
    if _is_ip(host):
        raise ValueError("url must use a domain name, not an IP address")
    if "." not in host or host == "localhost" or host.endswith(BLOCKED_SUFFIXES):
        raise ValueError("url must be a public website")
    return f"https://{u.netloc.lower()}"


def assert_public_host(host: str) -> None:
    """Resolve host and refuse private, loopback, link-local and reserved addresses (unless ALLOW_PRIVATE_URLS=1)."""
    if settings.allow_private_urls:
        return
    try:
        infos = socket.getaddrinfo(host, None)
    except socket.gaierror as e:
        raise ValueError(f"can't resolve {host}") from e
    for info in infos:
        ip = ipaddress.ip_address(info[4][0])
        if not ip.is_global:
            raise ValueError("url resolves to a private address")


def _host_port(url: str) -> tuple[str, int | None]:
    u = urlparse(url)
    host = (u.hostname or "").lower().removeprefix("www.")
    return host, u.port or {"https": 443, "http": 80}.get(u.scheme)


def same_host(a: str, b: str) -> bool:
    """Same hostname and port (so a site can't be used to reach other ports on its host).
    `www.` is ignored, so a site that redirects example.com -> www.example.com still works."""
    return _host_port(a) == _host_port(b)


def prune(visits: dict[str, Visit], keep_for: timedelta = timedelta(hours=2)) -> int:
    """Drop visits that expired more than keep_for ago and were never reported; drop page text from old reported ones.
    Keeps reported visits (insights read their region). Returns how many were removed."""
    cutoff = datetime.now(timezone.utc) - keep_for
    old = [t for t, v in visits.items() if v.expires_at < cutoff and not v.reported]
    for t in old:
        del visits[t]
    for v in visits.values():
        if v.reported and v.expires_at < cutoff and v.page_text:
            v.page_text = {}
    return len(old)


def normalize(path_or_url: str) -> str:
    p = urlparse(path_or_url).path if "://" in path_or_url else path_or_url.split("?")[0]
    return "/" + p.strip("/") if p.strip("/") else "/"


def is_live(v: Visit) -> bool:
    return datetime.now(timezone.utc) < v.expires_at


def record_page(v: Visit, path: str) -> None:
    if not is_live(v):
        return
    p = normalize(path)
    if p not in v.pages:
        v.pages.append(p)
