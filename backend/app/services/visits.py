from datetime import datetime, timezone
from urllib.parse import urlparse

from ..models import Visit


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
