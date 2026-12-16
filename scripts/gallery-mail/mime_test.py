import base64
import json
from concurrent.futures import ThreadPoolExecutor
from email.message import EmailMessage
from pathlib import Path
import subprocess
import sys
import unittest

SCRIPT = Path(__file__).with_name("extract-mime.py")

def extract(subject, plain=None, html=None, proposed=None):
    msg = EmailMessage()
    msg["From"] = "Carmen <carmen0maroto@gmail.com>"
    msg["Subject"] = subject
    if plain is not None:
        msg.set_content(plain)
        if html is not None:
            msg.add_alternative(html, subtype="html")
    elif html is not None:
        msg.set_content(html, subtype="html")
    else:
        msg.set_content("")
    result = subprocess.run([sys.executable, "-X", "utf8", str(SCRIPT)],
        input=json.dumps({"raw":base64.urlsafe_b64encode(msg.as_bytes()).decode(),
                          "messageId":"abcdef00","catalogue":{},
                          "generatedDescription":proposed}),
        capture_output=True, text=True, encoding="utf-8", check=True)
    return json.loads(result.stdout)

class ExtractionTests(unittest.TestCase):
    def test_prefers_plain_and_excludes_signature_and_quotes(self):
        value = extract("Añadir: Luz", "Hola Dani,\n\nSobre la luz de la tarde.\nOtra frase.\n-- \nCarmen\n> Privado",
                        "<p>Texto duplicado.</p>")
        self.assertEqual(value["authorText"],"Sobre la luz de la tarde. Otra frase.")
    def test_html_only_keeps_work_without_signature_script_or_quotes(self):
        value = extract("Añadir: Luz", html='<p>El silencio de un patio al caer la tarde.</p><div class="gmail_signature">Privado</div><script>oculto</script><blockquote>Otro mensaje</blockquote>')
        self.assertEqual(value["authorText"],"El silencio de un patio al caer la tarde.")
    def test_text_on_subject_with_quotes_and_missing_colon(self):
        value = extract('" Añadir Fuerza "', 'La fuerza del movimiento.')
        self.assertEqual(value['authorText'], 'La fuerza del movimiento.')
    def test_blank_and_retire_never_provide_authored_text(self):
        self.assertIsNone(extract("Añadir: Luz")["authorText"])
        self.assertIsNone(extract("Retirar: CM-001", "Un subtítulo que no corresponde.")["authorText"])
    def test_generated_candidate_can_only_come_from_runner_input(self):
        self.assertIsNone(extract("Añadir: Luz","Descripción: La calma en la espera.")["generatedDescription"])
        self.assertEqual(extract("Añadir: Luz",proposed="Una lectura del cuadro.")["generatedDescription"],"Una lectura del cuadro.")

if __name__ == "__main__":
    unittest.main()
