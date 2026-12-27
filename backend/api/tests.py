import json
from datetime import timedelta

from django.test import Client, TestCase
from django.utils import timezone
from rest_framework import status

from .models import Activity, Application, EventItem, EventRegistration, Member, Role, User
from .permissions import empty_permissions


class ServerSecurityTests(TestCase):
    password = "test-security-Password-2026!"

    @classmethod
    def setUpTestData(cls):
        all_permissions = empty_permissions()
        for module in all_permissions:
            all_permissions[module] = {action: True for action in all_permissions[module]}
        member_read_only = empty_permissions()
        member_read_only["members"]["view"] = True

        Role.objects.create(
            id="test-admin",
            name="Administrateur de test",
            permissions=all_permissions,
        )
        Role.objects.create(
            id="test-reader",
            name="Lecteur de test",
            permissions=member_read_only,
        )
        cls.admin = User.objects.create_user(
            id="test-admin-user",
            email="test-admin@example.ci",
            password=cls.password,
            firstName="Test",
            lastName="Admin",
            roleId="test-admin",
            status="active",
            jobTitle="Administrateur",
        )
        cls.reader = User.objects.create_user(
            id="test-reader-user",
            email="test-reader@example.ci",
            password=cls.password,
            firstName="Test",
            lastName="Lecteur",
            roleId="test-reader",
            status="active",
            jobTitle="Lecteur",
        )

    def setUp(self):
        self.client = Client(enforce_csrf_checks=True)

    def csrf(self, client=None):
        client = client or self.client
        response = client.get("/api/auth/csrf/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        return client.cookies["csrftoken"].value

    def post_with_csrf(self, path, data, client=None, method="post"):
        client = client or self.client
        token = client.cookies.get("csrftoken")
        if token is None:
            self.csrf(client)
            token = client.cookies["csrftoken"]
        return getattr(client, method)(
            path,
            data=json.dumps(data),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token.value,
        )

    def login_as(self, user):
        token = self.csrf()
        return self.client.post(
            "/api/auth/login/",
            data=json.dumps({"email": user.email, "password": self.password}),
            content_type="application/json",
            HTTP_X_CSRFTOKEN=token,
        )

    def test_session_authentication_and_csrf(self):
        response = self.client.post(
            "/api/auth/login/",
            data=json.dumps({"email": self.admin.email, "password": self.password}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        response = self.login_as(self.admin)
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        payload = response.json()
        self.assertNotIn("token", payload)
        self.assertNotIn("token", payload["user"])
        self.assertTrue(payload["csrfToken"])
        self.assertTrue(payload["user"]["permissions"]["members"]["view"])
        self.assertTrue(response.cookies["afshci_session"]["httponly"])
        self.assertEqual(response.cookies["afshci_session"]["samesite"], "Lax")

        response = self.client.get("/api/auth/me/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertEqual(response.json()["user"]["id"], self.admin.id)
        self.assertEqual(response["Cache-Control"], "no-store, no-cache, must-revalidate, private")

        response = self.client.post(
            "/api/members/",
            data=json.dumps({"id": "no-csrf", "firstName": "Test"}),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

    def test_server_permissions_cannot_be_bypassed_by_frontend(self):
        response = self.login_as(self.reader)
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        response = self.client.get("/api/members/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)

        payload = {
            "id": "forbidden-member",
            "firstName": "Non",
            "lastName": "Autorisé",
            "email": "forbidden@example.ci",
        }
        response = self.post_with_csrf("/api/members/", payload)
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertFalse(Member.objects.filter(pk="forbidden-member").exists())

    def test_public_application_is_validated_and_server_fields_are_trusted(self):
        self.csrf()
        incomplete = self.post_with_csrf(
            "/api/applications/",
            {"firstName": "Test", "consent": True},
        )
        self.assertEqual(incomplete.status_code, status.HTTP_400_BAD_REQUEST)

        payload = {
            "firstName": "Awa",
            "lastName": "Test",
            "email": "awa.test@example.ci",
            "phone": "+225 07 00 00 00 02",
            "company": "Hôtel test",
            "function": "Directrice",
            "city": "Abidjan",
            "message": "Demande de test",
            "consent": True,
            "status": "approved",
            "submittedAt": "2000-01-01T00:00:00Z",
            "processedAt": "2000-01-01T00:00:00Z",
            "processedBy": "Client usurpateur",
        }
        response = self.post_with_csrf("/api/applications/", payload)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        application = response.json()
        self.assertEqual(application["status"], "pending")
        self.assertEqual(application["processedBy"], "")
        self.assertNotEqual(application["submittedAt"], payload["submittedAt"])

        self.login_as(self.admin)
        response = self.post_with_csrf(
            f"/api/applications/{application['id']}/",
            {"status": "approved", "processedBy": "Client usurpateur", "processedAt": "2000-01-01"},
            method="patch",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        updated = response.json()
        self.assertEqual(updated["status"], "approved")
        self.assertNotEqual(updated["processedBy"], "Client usurpateur")
        self.assertNotEqual(updated["processedAt"], "2000-01-01")

    def test_activity_log_is_server_managed_and_read_only_to_clients(self):
        self.login_as(self.admin)
        response = self.post_with_csrf(
            "/api/activities/",
            {"action": "Faux journal", "module": "Connexion", "result": "success"},
        )
        self.assertEqual(response.status_code, status.HTTP_405_METHOD_NOT_ALLOWED)
        self.assertFalse(Activity.objects.filter(action="Faux journal").exists())

        response = self.client.get("/api/activities/")
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        self.assertTrue(any(item["action"] == "Connexion à l'interface d'administration" for item in response.json()))

    def test_profile_cannot_change_role_or_account_status(self):
        self.login_as(self.admin)
        response = self.post_with_csrf(
            "/api/auth/profile/",
            {"roleId": "test-reader", "status": "inactive", "preferences": {"weeklyDigest": False}},
            method="patch",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK)
        user = response.json()["user"]
        self.assertEqual(user["roleId"], "test-admin")
        self.assertEqual(user["status"], "active")
        self.assertFalse(user["preferences"]["weeklyDigest"])

    def test_member_cotisations_and_payment_history(self):
        self.login_as(self.admin)
        member = Member.objects.create(
            id="cot-member-1",
            firstName="Awa",
            lastName="Test",
            email="awa.cotisation@example.ci",
            status="active",
        )
        response = self.post_with_csrf(
            "/api/cotisations/",
            {
                "id": "cot-test-2026",
                "memberId": member.id,
                "year": timezone.localdate().year,
                "amountDue": 100000,
                "waived": False,
                "note": "Cotisation annuelle",
            },
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.content)
        cotisation = response.json()
        self.assertEqual(cotisation["status"], "unpaid")
        self.assertEqual(cotisation["balance"], 100000)

        payment_url = f"/api/cotisations/{cotisation['id']}/payments/"
        response = self.post_with_csrf(
            payment_url,
            {"amount": 30000, "paidAt": timezone.localdate().isoformat(), "method": "mobile"},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.content)
        self.assertEqual(response.json()["status"], "partial")
        self.assertEqual(response.json()["amountPaid"], 30000)
        self.assertEqual(response.json()["balance"], 70000)
        self.assertEqual(len(response.json()["payments"]), 1)

        response = self.post_with_csrf(
            payment_url,
            {"amount": 70001, "paidAt": timezone.localdate().isoformat(), "method": "cash"},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        response = self.post_with_csrf(
            payment_url,
            {"amount": 70000, "paidAt": timezone.localdate().isoformat(), "method": "cash"},
        )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.content)
        self.assertEqual(response.json()["status"], "paid")
        self.assertEqual(response.json()["balance"], 0)

        response = self.post_with_csrf(
            "/api/cotisations/",
            {"id": "cot-test-duplicate", "memberId": member.id, "year": timezone.localdate().year, "amountDue": 100000},
        )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)

        anon = Client(enforce_csrf_checks=True)
        self.assertEqual(anon.get("/api/cotisations/").status_code, status.HTTP_401_UNAUTHORIZED)

    def test_public_event_registration_records_attendance_and_capacity(self):
        today = timezone.localdate()
        member = Member.objects.create(
            id="event-member-1",
            firstName="Awa",
            lastName="Test",
            email="awa.event@example.ci",
            status="active",
        )
        event = EventItem.objects.create(
            id="event-register-1",
            title="Atelier de test",
            description="Atelier public de test des inscriptions.",
            date=(today + timedelta(days=5)).isoformat(),
            time="10:00",
            location="Abidjan",
            city="Abidjan",
            status="upcoming",
            capacity=1,
            registered=0,
        )
        public = Client(enforce_csrf_checks=True)
        token = self.csrf(public)
        payload = {
            "eventId": event.id,
            "firstName": "Awa",
            "lastName": "Test",
            "email": "AWA.EVENT@example.ci",
            "phone": "+225 07 00 00 00 00",
            "consent": True,
            "status": "attended",
            "memberId": "intrus",
        }
        response = public.post(
            "/api/event-registrations/",
            data=json.dumps(payload),
            content_type="application/json",
        )
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)

        response = self.post_with_csrf("/api/event-registrations/", payload, client=public)
        self.assertEqual(response.status_code, status.HTTP_201_CREATED, response.content)
        registration = response.json()
        self.assertEqual(registration["status"], "registered")
        self.assertNotIn("memberId", registration)
        self.assertEqual(EventRegistration.objects.get(pk=registration["id"]).member_id, member.id)
        self.assertNotIn("consent", registration)
        self.assertEqual(EventItem.objects.get(pk=event.id).registered, 1)

        duplicate = dict(payload, email="awa.event@example.ci")
        response = self.post_with_csrf("/api/event-registrations/", duplicate, client=public)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        full = dict(payload, email="other.event@example.ci", firstName="Autre")
        response = self.post_with_csrf("/api/event-registrations/", full, client=public)
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertEqual(public.get("/api/event-registrations/").status_code, status.HTTP_401_UNAUTHORIZED)

        self.login_as(self.admin)
        response = self.post_with_csrf(
            f"/api/event-registrations/{registration['id']}/",
            {"status": "attended"},
            method="patch",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.content)
        self.assertEqual(EventItem.objects.get(pk=event.id).registered, 1)
        response = self.post_with_csrf(
            f"/api/event-registrations/{registration['id']}/",
            {"status": "cancelled"},
            method="patch",
        )
        self.assertEqual(response.status_code, status.HTTP_200_OK, response.content)
        self.assertEqual(EventItem.objects.get(pk=event.id).registered, 0)

        reopened = self.post_with_csrf(
            "/api/event-registrations/",
            dict(payload, email="other.event@example.ci", firstName="Autre"),
            client=public,
        )
        self.assertEqual(reopened.status_code, status.HTTP_201_CREATED, reopened.content)
