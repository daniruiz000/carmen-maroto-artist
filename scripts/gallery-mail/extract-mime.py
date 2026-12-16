"""Extract only the command and its single picture from authorized Gmail raw input."""
import base64
import email
import email.policy
import json
import re
import sys

MAX_RAW = 32 * 1024 * 1024
MAX_IMAGE = 18 * 1024 * 1024
def refuse(reason):
    print(json.dumps({"error": reason}, ensure_ascii=False))
    raise SystemExit(2)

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
        **({"imageBase64": assets[0]} if assets else {}),
    }, ensure_ascii=False))
except (ValueError, KeyError, TypeError, UnicodeError):
    refuse("correo-no-valido")
