"""Checks login, role permissions and the status rules."""
from datetime import timedelta

from django.utils import timezone
from rest_framework.test import APITestCase

from apps.accounts.models import User


class FlowTests(APITestCase):
    def setUp(self):
        self.admin = self.user("admin", "admin")
        self.col = self.user("col", "collector")
        self.res = self.user("res", "resident")
        self.other = self.user("res2", "resident")

    def user(self, name, role):
        u = User(username=name, full_name=name.title(), role=role, area="Sector A", address="House 1")
        u.set_password("demo1234")
        u.save()
        return u

    def login(self, name):
        r = self.client.post("/api/auth/login/", {"username": name, "password": "demo1234"})
        self.assertEqual(r.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION="Bearer " + r.data["access"])
        return r.data

    def create_request(self):
        self.login("res")
        r = self.client.post("/api/requests/", {
            "waste_type": "household", "time_slot": "morning", "address": "House 1",
            "preferred_date": (timezone.localdate() + timedelta(days=1)).isoformat()})
        self.assertEqual(r.status_code, 201, r.data)
        return r.data["id"]

    def test_login_returns_role(self):
        self.assertEqual(self.login("col")["user"]["role"], "collector")

    def test_full_flow(self):
        rid = self.create_request()
        self.login("admin")
        self.assertEqual(self.client.post(f"/api/admin/requests/{rid}/assign/",
                                          {"collector_id": self.col.id}).status_code, 200)
        self.login("col")
        self.assertEqual(self.client.post(f"/api/collector/requests/{rid}/status/",
                                          {"status": "on_the_way"}).status_code, 200)
        r = self.client.post(f"/api/collector/requests/{rid}/status/", {"status": "collected"})
        self.assertEqual(r.data["status"], "collected")
        self.assertEqual(len(r.data["logs"]), 4)

    def test_collector_cannot_skip_steps(self):
        rid = self.create_request()
        self.login("admin")
        self.client.post(f"/api/admin/requests/{rid}/assign/", {"collector_id": self.col.id})
        self.login("col")
        r = self.client.post(f"/api/collector/requests/{rid}/status/", {"status": "collected"})
        self.assertEqual(r.status_code, 400)
        self.assertIn("error", r.data)

    def test_resident_sees_only_own(self):
        rid = self.create_request()
        self.login("res2")
        self.assertEqual(self.client.get(f"/api/requests/{rid}/").status_code, 404)

    def test_resident_blocked_from_admin(self):
        self.login("res")
        self.assertEqual(self.client.get("/api/admin/stats/").status_code, 403)

    def test_cancel_only_when_pending(self):
        rid = self.create_request()
        self.assertEqual(self.client.post(f"/api/requests/{rid}/cancel/").status_code, 200)
        self.assertEqual(self.client.post(f"/api/requests/{rid}/cancel/").status_code, 400)
