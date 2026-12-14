"""
User model with a role. One table holds residents, collectors and admins;
the role field decides what each person can see and do.
"""
from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    class Role(models.TextChoices):
        RESIDENT = "resident", "Resident"
        COLLECTOR = "collector", "Collector"
        ADMIN = "admin", "Admin"

    role = models.CharField(max_length=20, choices=Role.choices, default=Role.RESIDENT)
    full_name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20, blank=True)
    address = models.CharField(max_length=255, blank=True)
    area = models.CharField(max_length=80, blank=True)

    def save(self, *args, **kwargs):
        # Admins can also open the Django admin panel.
        if self.role == self.Role.ADMIN:
            self.is_staff = True
        super().save(*args, **kwargs)

    def __str__(self):
        return f"{self.full_name or self.username} ({self.role})"
