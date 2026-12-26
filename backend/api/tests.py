import json

from django.test import Client, TestCase
from rest_framework import status

from .models import Activity, Application, Member, Role, User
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
