"""
API endpoints, grouped by who uses them:
residents (create and track), admins (manage and assign, stats),
collectors (their own pickups and status updates).
"""
from datetime import timedelta

import django_filters
from django.db.models import Count, Q
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, mixins, viewsets
from rest_framework.decorators import action
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.accounts.models import User
from apps.accounts.permissions import IsAdminRole, IsCollector, IsResident

from .models import PickupRequest
from .serializers import AssignSerializer, PickupRequestSerializer, StatusUpdateSerializer
from .workflow import change_status

S = PickupRequest.Status
BASE_QS = PickupRequest.objects.select_related("resident", "collector").prefetch_related("logs__changed_by")
SLOT_ORDER = {"morning": 0, "afternoon": 1, "evening": 2}


# ---------- Resident ----------
class ResidentRequestViewSet(mixins.CreateModelMixin, mixins.ListModelMixin,
                             mixins.RetrieveModelMixin, viewsets.GenericViewSet):
    serializer_class = PickupRequestSerializer
    permission_classes = [IsResident]
    filterset_fields = ["status"]

    def get_queryset(self):
        return BASE_QS.filter(resident=self.request.user)

    def perform_create(self, serializer):
        user = self.request.user
        req = serializer.save(resident=user, area=serializer.validated_data.get("area") or user.area)
        req.logs.create(from_status="", to_status=S.PENDING, changed_by=user, note="Request created")

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        req = change_status(self.get_object(), S.CANCELLED, request.user, "Cancelled by resident")
        return Response(PickupRequestSerializer(req).data)


# ---------- Admin ----------
class AdminRequestFilter(django_filters.FilterSet):
    date_from = django_filters.DateFilter(field_name="preferred_date", lookup_expr="gte")
    date_to = django_filters.DateFilter(field_name="preferred_date", lookup_expr="lte")
    collector = django_filters.NumberFilter(field_name="collector_id")

    class Meta:
        model = PickupRequest
        fields = ["status", "area", "waste_type", "date_from", "date_to", "collector"]


class AdminRequestViewSet(viewsets.ReadOnlyModelViewSet):
    serializer_class = PickupRequestSerializer
    permission_classes = [IsAdminRole]
    queryset = BASE_QS
    filterset_class = AdminRequestFilter
    search_fields = ["id", "address", "area", "resident__full_name", "collector__full_name"]
    ordering_fields = ["created_at", "preferred_date", "status"]

    @action(detail=True, methods=["post"])
    def assign(self, request, pk=None):
        data = AssignSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        collector = get_object_or_404(User, pk=data.validated_data["collector_id"],
                                      role=User.Role.COLLECTOR, is_active=True)
        req = self.get_object()
        req.collector = collector
        change_status(req, S.ASSIGNED, request.user, f"Assigned to {collector.full_name}")
        return Response(PickupRequestSerializer(req).data)

    @action(detail=True, methods=["post"])
    def cancel(self, request, pk=None):
        req = change_status(self.get_object(), S.CANCELLED, request.user, "Cancelled by admin")
        return Response(PickupRequestSerializer(req).data)


class AdminStatsView(APIView):
    """Numbers for the admin dashboard cards and charts."""
    permission_classes = [IsAdminRole]

    def get(self, request):
        today = timezone.localdate()
        qs = PickupRequest.objects.all()
        by_status = {s: 0 for s in S.values}
        by_status.update(dict(qs.values_list("status").annotate(c=Count("id"))))
        total = qs.count()
        active = total - by_status["cancelled"]

        start = today - timedelta(days=13)
        daily_raw = dict(
            qs.filter(created_at__date__gte=start)
            .values_list("created_at__date").annotate(c=Count("id"))
        )
        per_day = [{"date": (start + timedelta(days=i)).isoformat(),
                    "count": daily_raw.get(start + timedelta(days=i), 0)} for i in range(14)]

        by_area = list(qs.values("area").annotate(count=Count("id")).order_by("-count"))
        workload = list(
            User.objects.filter(role=User.Role.COLLECTOR, is_active=True)
            .annotate(open=Count("assignments", filter=Q(assignments__status__in=[S.ASSIGNED, S.ON_THE_WAY])),
                      collected=Count("assignments", filter=Q(assignments__status=S.COLLECTED)))
            .values("id", "full_name", "area", "open", "collected").order_by("-open")
        )
        last_week = qs.filter(created_at__date__gte=today - timedelta(days=6)).count()
        prev_week = qs.filter(created_at__date__range=(today - timedelta(days=13), today - timedelta(days=7))).count()

        return Response({
            "total": total,
            "by_status": by_status,
            "collected_today": qs.filter(collected_at__date=today).count(),
            "completion_rate": round(by_status["collected"] * 100 / active, 1) if active else 0,
            "this_week": last_week,
            "previous_week": prev_week,
            "per_day": per_day,
            "by_area": by_area,
            "collector_workload": workload,
        })


# ---------- Collector ----------
class CollectorRequestListView(generics.ListAPIView):
    """Collector's own pickups. ?date=YYYY-MM-DD, ?scope=history for finished ones."""
    serializer_class = PickupRequestSerializer
    permission_classes = [IsCollector]
    pagination_class = None

    def get_queryset(self):
        qs = BASE_QS.filter(collector=self.request.user)
        if self.request.query_params.get("scope") == "history":
            return qs.filter(status=S.COLLECTED).order_by("-collected_at")[:50]
        qs = qs.filter(status__in=[S.ASSIGNED, S.ON_THE_WAY])
        if date := self.request.query_params.get("date"):
            qs = qs.filter(preferred_date=date)
        return sorted(qs, key=lambda r: (r.preferred_date, SLOT_ORDER.get(r.time_slot, 9)))


class CollectorRequestDetailView(generics.RetrieveAPIView):
    serializer_class = PickupRequestSerializer
    permission_classes = [IsCollector]

    def get_queryset(self):
        return BASE_QS.filter(collector=self.request.user)


class CollectorStatusView(APIView):
    permission_classes = [IsCollector]

    def post(self, request, pk):
        req = get_object_or_404(PickupRequest, pk=pk, collector=request.user)
        data = StatusUpdateSerializer(data=request.data)
        data.is_valid(raise_exception=True)
        change_status(req, data.validated_data["status"], request.user,
                      data.validated_data.get("note", ""))
        return Response(PickupRequestSerializer(BASE_QS.get(pk=pk)).data)
