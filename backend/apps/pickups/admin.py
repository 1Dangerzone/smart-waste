from django.contrib import admin

from .models import PickupRequest, StatusLog


class StatusLogInline(admin.TabularInline):
    model = StatusLog
    extra = 0
    readonly_fields = ("from_status", "to_status", "changed_by", "note", "timestamp")


@admin.register(PickupRequest)
class PickupRequestAdmin(admin.ModelAdmin):
    list_display = ("id", "resident", "area", "waste_type", "preferred_date", "time_slot", "status", "collector")
    list_filter = ("status", "area", "waste_type", "time_slot")
    search_fields = ("address", "resident__full_name", "collector__full_name")
    inlines = [StatusLogInline]
