"""
Pickup requests and their history.
A request moves: pending -> assigned -> on_the_way -> collected
(or pending -> cancelled). Every move is saved in StatusLog.
"""
from django.conf import settings
from django.db import models
from django.utils import timezone


class PickupRequest(models.Model):
    class WasteType(models.TextChoices):
        HOUSEHOLD = "household", "Household"
        RECYCLABLE = "recyclable", "Recyclable"
        ORGANIC = "organic", "Organic"
        BULK = "bulk", "Bulk"

    class TimeSlot(models.TextChoices):
        MORNING = "morning", "Morning (8–11 AM)"
        AFTERNOON = "afternoon", "Afternoon (12–3 PM)"
        EVENING = "evening", "Evening (4–7 PM)"

    class Status(models.TextChoices):
        PENDING = "pending", "Pending"
        ASSIGNED = "assigned", "Assigned"
        ON_THE_WAY = "on_the_way", "On the way"
        COLLECTED = "collected", "Collected"
        CANCELLED = "cancelled", "Cancelled"

    resident = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE,
                                 related_name="requests")
    collector = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL,
                                  null=True, blank=True, related_name="assignments")
    waste_type = models.CharField(max_length=20, choices=WasteType.choices)
    preferred_date = models.DateField()
    time_slot = models.CharField(max_length=20, choices=TimeSlot.choices)
    address = models.CharField(max_length=255)
    area = models.CharField(max_length=80)
    notes = models.TextField(blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    created_at = models.DateTimeField(default=timezone.now)
    updated_at = models.DateTimeField(auto_now=True)
    collected_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"#{self.pk} {self.area} ({self.status})"


class StatusLog(models.Model):
    request = models.ForeignKey(PickupRequest, on_delete=models.CASCADE, related_name="logs")
    from_status = models.CharField(max_length=20, blank=True)
    to_status = models.CharField(max_length=20)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True)
    note = models.CharField(max_length=255, blank=True)
    timestamp = models.DateTimeField(default=timezone.now)

    class Meta:
        ordering = ["timestamp"]
