import os
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(BACKEND_DIR))

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "config.settings")
os.environ.setdefault("USE_SQLITE", "true")
os.environ.setdefault("SQLITE_PATH", "/tmp/smart_waste.sqlite3")
os.environ.setdefault("DEBUG", "false")
os.environ.setdefault("ALLOWED_HOSTS", "*")
os.environ.setdefault("CORS_ALLOW_ALL_ORIGINS", "true")

import django

django.setup()

from django.core.management import call_command
from django.contrib.auth import get_user_model

call_command("migrate", interactive=False, verbosity=0)
if not get_user_model().objects.filter(username="admin").exists():
    call_command("seed_demo", verbosity=0)

from django.core.wsgi import get_wsgi_application

app = get_wsgi_application()
