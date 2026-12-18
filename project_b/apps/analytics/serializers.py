from rest_framework import serializers

from .models import MatchResult


class MatchResultSerializer(serializers.ModelSerializer):
    class Meta:
        model = MatchResult
        fields = (
            "external_id",
            "season",
            "home_team",
            "away_team",
            "home_score",
            "away_score",
            "played_at",
            "received_at",
        )
        read_only_fields = ("received_at",)
        # external_id is unique in the DB, but for an upsert we must not reject a repeat here.
        extra_kwargs = {"external_id": {"validators": []}}
