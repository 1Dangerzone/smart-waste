"""Role checks used by every API view."""
from rest_framework.permissions import BasePermission


class IsResident(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "resident"


class IsCollector(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "collector"


class IsAdminRole(BasePermission):
    def has_permission(self, request, view):
        return request.user.is_authenticated and request.user.role == "admin"
