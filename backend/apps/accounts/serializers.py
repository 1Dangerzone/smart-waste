"""Turns users into JSON and validates signup / admin user forms."""
from rest_framework import serializers
from rest_framework_simplejwt.serializers import TokenObtainPairSerializer

from .models import User


class UserSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ["id", "username", "full_name", "email", "phone", "address",
                  "area", "role", "is_active", "date_joined"]
        read_only_fields = ["id", "date_joined"]


class RegisterSerializer(serializers.ModelSerializer):
    """Public signup. Always creates a resident."""
    password = serializers.CharField(write_only=True, min_length=8)

    class Meta:
        model = User
        fields = ["username", "password", "full_name", "email", "phone", "address", "area"]
        extra_kwargs = {"full_name": {"required": True}, "address": {"required": True}}

    def create(self, data):
        password = data.pop("password")
        user = User(**data, role=User.Role.RESIDENT)
        user.set_password(password)
        user.save()
        return user


class AdminUserSerializer(UserSerializer):
    """Used by admins to add or edit residents and collectors."""
    password = serializers.CharField(write_only=True, required=False, min_length=8)

    class Meta(UserSerializer.Meta):
        fields = UserSerializer.Meta.fields + ["password"]

    def create(self, data):
        password = data.pop("password", None) or "password123"
        user = User(**data)
        user.set_password(password)
        user.save()
        return user

    def update(self, user, data):
        password = data.pop("password", None)
        for key, value in data.items():
            setattr(user, key, value)
        if password:
            user.set_password(password)
        user.save()
        return user


class LoginSerializer(TokenObtainPairSerializer):
    """Login returns the tokens plus the user, so apps can route by role."""

    def validate(self, attrs):
        data = super().validate(attrs)
        data["user"] = UserSerializer(self.user).data
        return data
