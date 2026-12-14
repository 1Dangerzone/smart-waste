"""JSON shapes for pickup requests and their history."""
from django.utils import timezone
from rest_framework import serializers

from .models import PickupRequest, StatusLog


class PersonSerializer(serializers.Serializer):
    id = serializers.IntegerField()
    full_name = serializers.CharField()
    phone = serializers.CharField()


class StatusLogSerializer(serializers.ModelSerializer):
    changed_by = serializers.CharField(source="changed_by.full_name", default=None)

    class Meta:
        model = StatusLog
        fields = ["from_status", "to_status", "changed_by", "note", "timestamp"]


class PickupRequestSerializer(serializers.ModelSerializer):
    resident = PersonSerializer(read_only=True)
    collector = PersonSerializer(read_only=True)
    logs = StatusLogSerializer(many=True, read_only=True)

    class Meta:
        model = PickupRequest
        fields = ["id", "resident", "collector", "waste_type", "preferred_date", "time_slot",
                  "address", "area", "notes", "status", "created_at", "updated_at",
                  "collected_at", "logs"]
        read_only_fields = ["status", "created_at", "updated_at", "collected_at"]
        # Area is optional: it is filled from the resident's profile if left out.
        extra_kwargs = {"area": {"required": False}}

    def validate_preferred_date(self, value):
        if value < timezone.localdate():
            raise serializers.ValidationError("Pickup date cannot be in the past.")
        return value


class AssignSerializer(serializers.Serializer):
    collector_id = serializers.IntegerField()


class StatusUpdateSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=["on_the_way", "collected"])
    note = serializers.CharField(required=False, allow_blank=True, max_length=255)
