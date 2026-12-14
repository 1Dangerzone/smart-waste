"""
python manage.py seed_demo
Wipes old data and fills the database with realistic demo users and
60 pickup requests over the last 14 days, for the exhibition demo.
"""
import random
from datetime import datetime, time, timedelta

from django.core.management.base import BaseCommand
from django.db import transaction
from django.utils import timezone

from apps.accounts.models import User
from apps.pickups.models import PickupRequest, StatusLog

S = PickupRequest.Status
AREAS = ["Sector A", "Sector B", "Model Town", "Saddar"]
STREETS = ["Street 2", "Street 4", "Street 7", "Street 9", "Street 12", "Main Boulevard"]
COLLECTORS = [("Imran Khan", "Sector A"), ("Bilal Ahmed", "Sector B"),
              ("Shahid Afridi", "Model Town"), ("Naveed Akhtar", "Saddar")]
RESIDENTS = ["Ayesha Siddiqui", "Usman Tariq", "Fatima Noor", "Hamza Ali", "Sana Javed",
             "Zainab Malik", "Ahmed Raza", "Hira Shah", "Faisal Qureshi", "Maryam Iqbal",
             "Saad Hussain", "Amna Yousaf"]
NOTES = ["", "", "", "Gate is on the side lane.", "Please ring the bell twice.",
         "Old furniture pieces.", "Two large bags.", "Call before arriving."]
PASSWORD = "demo1234"


class Command(BaseCommand):
    help = "Reset and create demo data"

    @transaction.atomic
    def handle(self, *args, **opts):
        rng = random.Random(42)
        StatusLog.objects.all().delete()
        PickupRequest.objects.all().delete()
        User.objects.all().delete()

        admin = self.make_user("admin", "City Admin", "admin", "Saddar", "Municipal Office")
        collectors = [self.make_user(f"collector{i + 1}", n, "collector", a, "")
                      for i, (n, a) in enumerate(COLLECTORS)]
        residents = []
        for i, name in enumerate(RESIDENTS):
            area = AREAS[i % 4]
            residents.append(self.make_user(f"resident{i + 1}", name, "resident", area,
                                            f"House {rng.randint(1, 250)}, {rng.choice(STREETS)}, {area}"))

        today = timezone.localdate()
        tz = timezone.get_current_timezone()
        for _ in range(60):
            res = rng.choice(residents)
            days_ago = rng.randint(0, 13)
            created = timezone.make_aware(
                datetime.combine(today - timedelta(days=days_ago), time(rng.randint(7, 20), rng.randint(0, 59))), tz)
            pref = created.date() + timedelta(days=rng.randint(0, 2))
            req = PickupRequest.objects.create(
                resident=res, waste_type=rng.choice(PickupRequest.WasteType.values),
                preferred_date=pref, time_slot=rng.choice(PickupRequest.TimeSlot.values),
                address=res.address, area=res.area, notes=rng.choice(NOTES), created_at=created)
            self.log(req, "", S.PENDING, res, created, "Request created")

            # Older requests are mostly finished; recent ones are still in progress.
            if days_ago >= 3:
                path = rng.choices([[S.ASSIGNED, S.ON_THE_WAY, S.COLLECTED], [S.CANCELLED]], [9, 1])[0]
            elif days_ago >= 1:
                path = rng.choice([[S.ASSIGNED, S.ON_THE_WAY, S.COLLECTED], [S.ASSIGNED, S.ON_THE_WAY], [S.ASSIGNED]])
            else:
                path = rng.choice([[], [], [S.ASSIGNED], [S.ASSIGNED, S.ON_THE_WAY, S.COLLECTED]])

            collector = next(c for c in collectors if c.area == res.area)
            moment, prev = created, S.PENDING
            for step in path:
                moment = min(moment + timedelta(hours=rng.randint(1, 6)), timezone.now())
                if step == S.ASSIGNED:
                    req.collector = collector
                    self.log(req, prev, step, admin, moment, f"Assigned to {collector.full_name}")
                elif step == S.CANCELLED:
                    self.log(req, prev, step, res, moment, "Cancelled by resident")
                else:
                    self.log(req, prev, step, collector, moment, "")
                    if step == S.COLLECTED:
                        req.collected_at = moment
                prev = step
            req.status = prev
            req.save()

        self.stdout.write(self.style.SUCCESS("Demo data ready. Logins (password for all: demo1234):"))
        self.stdout.write("  Admin:     admin")
        self.stdout.write("  Collector: collector1 ... collector4")
        self.stdout.write("  Resident:  resident1 ... resident12")

    def make_user(self, username, name, role, area, address):
        u = User(username=username, full_name=name, role=role, area=area, address=address,
                 phone=f"03{random.randint(0, 4)}{random.randint(10000000, 99999999)}",
                 email=f"{username}@example.com")
        u.set_password(PASSWORD)
        u.save()
        return u

    def log(self, req, frm, to, user, when, note):
        StatusLog.objects.create(request=req, from_status=frm, to_status=to,
                                 changed_by=user, timestamp=when, note=note)
