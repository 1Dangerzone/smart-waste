"""
The single place that changes a request's status.
It checks the move is allowed for that role and writes the history row.
"""
from django.utils import timezone
from rest_framework.exceptions import ValidationError

from .models import PickupRequest, StatusLog

S = PickupRequest.Status

# (from, to) -> roles allowed to make that move
ALLOWED = {
    (S.PENDING, S.ASSIGNED): {"admin"},
    (S.ASSIGNED, S.ASSIGNED): {"admin"},          # reassign to another collector
    (S.ASSIGNED, S.ON_THE_WAY): {"collector"},
    (S.ON_THE_WAY, S.COLLECTED): {"collector"},
    (S.PENDING, S.CANCELLED): {"resident", "admin"},
    (S.ASSIGNED, S.CANCELLED): {"admin"},
}


def change_status(req, new_status, user, note=""):
    key = (req.status, new_status)
    if user.role not in ALLOWED.get(key, set()):
        raise ValidationError({"status": f"Cannot move from {req.status} to {new_status}."})
    old = req.status
    req.status = new_status
    if new_status == S.COLLECTED:
        req.collected_at = timezone.now()
    req.save()
    StatusLog.objects.create(request=req, from_status=old, to_status=new_status,
                             changed_by=user, note=note)
    return req
