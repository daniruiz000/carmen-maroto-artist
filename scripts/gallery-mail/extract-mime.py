"""Extract a candidate command, artwork text, and image from Gmail MIME."""
import base64
import email
import email.policy
import json
import re
import sys
from html.parser import HTMLParser

MAX_RAW = 32 * 1024 * 1024
MAX_IMAGE = 18 * 1024 * 1024
def refuse(reason):
    print(json.dumps({"error": reason}, ensure_ascii=False))
    raise SystemExit(2)

ADD_SUBJECT = re.compile(r'^\s*["“«]?\s*a(?:ñ|n)adir(?:\s*:\s*|\s+)\S', re.IGNORECASE)
BLOCK_TAGS = {"div", "p", "br", "li", "section", "article", "h1", "h2"}
VOID_TAGS = {"area", "base", "br", "col", "embed", "hr", "img", "input",
             "link", "meta", "param", "source", "track", "wbr"}

class BodyText(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.stack = []
        self.parts = []

    def handle_starttag(self, tag, attrs):
        classes = set((dict(attrs).get("class") or "").lower().split())
        hidden = (tag in {"head", "script", "style", "blockquote", "footer", "address"} or
                  bool(classes & {"gmail_quote", "gmail_quote_container", "gmail_signature",
                                  "moz-cite-prefix", "yahoo_quoted", "signature"}) or
                  any(skip for _, skip in self.stack))
        if not hidden and tag in BLOCK_TAGS:
            self.parts.append("\n")
        if tag not in VOID_TAGS:
            self.stack.append((tag, hidden))

    def handle_endtag(self, tag):
        if not any(skip for _, skip in self.stack) and tag in BLOCK_TAGS:
            self.parts.append("\n")
        for i in range(len(self.stack) - 1, -1, -1):
            if self.stack[i][0] == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        if not any(skip for _, skip in self.stack):
            self.parts.append(data)

def artwork_body(message):
    subjects = message.get_all("Subject", [])
    if len(subjects) != 1 or not ADD_SUBJECT.match(str(subjects[0])):
        return None
    part = message.get_body(preferencelist=("plain", "html"))
    if part is None or part.get_filename() or part.get_content_disposition() == "attachment":
        return None
    payload = part.get_payload(decode=True)
    if not payload or len(payload) > 16384 or part.defects:
        return None
    try:
        body = payload.decode(part.get_content_charset() or "utf-8", errors="strict")
        if part.get_content_type() == "text/html":
            reader = BodyText()
            reader.feed(body)
            reader.close()
            body = "".join(reader.parts)
    except (UnicodeError, ValueError, LookupError):
        return None
    lines = []
    for line in body.splitlines():
        line = line.strip()
        if re.match(r"^(?:>|--\s*$|_{3,}|-{3,}|(?:el|en)\s+.+\bescribi[oó]:\s*$|on\s+.+\bwrote:\s*$|"
                    r"(?:de|from|asunto|subject)\s*:|(?:enviado desde|sent from)\b|(?:inicio del mensaje reenviado|mensaje reenviado|"
                    r"original message|forwarded message|"
                    r"un abrazo|un beso|saludos|atentamente|cordialmente|best regards|"
                    r"carmen(?:\s+maroto)?)\s*[,!.]?\s*$)", line, re.IGNORECASE):
            break
        if not line:
            if lines:
                break
            continue
        if not lines and re.match(r"^(?:hola|buenos d[ií]as|buenas tardes|hey)(?:[ ,!].*)?$", line, re.IGNORECASE):
            continue
        if not lines:
            line = re.sub(r"^descripci[oó]n\s*:\s*", "", line, flags=re.IGNORECASE)
        if line:
            lines.append(line)
    candidate = " ".join(lines)
    return candidate if candidate and len(candidate) <= 460 else None

try:
    raw_input = sys.stdin.buffer.read(MAX_RAW + 1)
    if len(raw_input) > MAX_RAW:
        refuse("correo-demasiado-grande")
    source = json.loads(raw_input)
    value = source["raw"]
    if not isinstance(value, str) or not re.fullmatch(r"[A-Za-z0-9_=-]+", value):
        refuse("correo-no-valido")
    decoded = base64.b64decode(value + "=" * (-len(value) % 4), altchars=b"-_", validate=True)
    message = email.message_from_bytes(decoded, policy=email.policy.default)
    if message.defects:
        refuse("correo-no-valido")

    wanted = {"received", "authentication-results", "from", "subject"}
    headers = [
        {"name": name, "value": str(message.policy.header_fetch_parse(name, value))}
        for name, value in message.raw_items()
        if name.casefold() in wanted
    ]
    assets = []
    for part in message.walk():
        if part.get_content_maintype() == "message":
            refuse("correo-adjunto-no-admitido")
        if part.is_multipart():
            continue
        if part.get_content_disposition() != "attachment" and not part.get_filename():
            continue
        if part.get_content_type() not in ("image/jpeg", "image/png", "image/webp"):
            refuse("adjunto-formato")
        bytes_ = part.get_payload(decode=True)
        if not bytes_ or len(bytes_) > MAX_IMAGE or part.defects:
            refuse("adjunto-tamano-o-formato")
        assets.append(base64.b64encode(bytes_).decode("ascii"))
        if len(assets) > 1:
            refuse("envia-una-sola-foto")

    print(json.dumps({
        "messageId": source.get("messageId"),
        "catalogue": source.get("catalogue"),
        "headers": headers,
        "authorText": artwork_body(message),
        "generatedDescription": source.get("generatedDescription"),
        **({"imageBase64": assets[0]} if assets else {}),
    }, ensure_ascii=False))
except (ValueError, KeyError, TypeError, UnicodeError):
    refuse("correo-no-valido")
