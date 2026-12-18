"""DynamoDB repository and local in-memory adapter for PalaGuard."""

from __future__ import annotations

import copy
import math
import os
from collections.abc import Mapping, Sequence
from datetime import datetime
from decimal import Decimal
from typing import Any

import boto3
from boto3.dynamodb.conditions import Attr, Key
from botocore.exceptions import ClientError
from pydantic import BaseModel

from common.models import PumpSlot
from common.seed_data import CLUSTER_ID, get_default_cluster, get_default_plots


def floats_to_decimals(value: Any) -> Any:
    """Recursively convert Python floats (and Pydantic models) to DynamoDB Decimals."""
    if isinstance(value, bool):
        return value
    if isinstance(value, BaseModel):
        return floats_to_decimals(value.model_dump(mode="python"))
    if isinstance(value, float):
        if not math.isfinite(value):
            raise ValueError(f"Non-finite float cannot be stored in DynamoDB: {value}")
        return Decimal(str(value))
    if isinstance(value, Mapping):
        return {str(k): floats_to_decimals(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [floats_to_decimals(v) for v in value]
    return value


def decimals_to_floats(value: Any) -> Any:
    """Recursively convert DynamoDB Decimals back to native int or float values."""
    if isinstance(value, bool):
        return value
    if isinstance(value, Decimal):
        if value == value.to_integral_value():
            return int(value)
        return float(value)
    if isinstance(value, Mapping):
        return {str(k): decimals_to_floats(v) for k, v in value.items()}
    if isinstance(value, (list, tuple)):
        return [decimals_to_floats(v) for v in value]
    return value


def _plot_sort_key(plot: Mapping[str, Any]) -> tuple[int, str]:
    plot_id = str(plot.get("plot_id") or plot.get("id") or "")
    if plot_id.startswith("plot-"):
        suffix = plot_id.split("-", 1)[1]
        if suffix.isdigit():
            return int(suffix), plot_id
    return 9999, plot_id


def _captured_at_sort_key(record: Mapping[str, Any]) -> tuple[float, str]:
    raw = str(record.get("captured_at") or "")
    try:
        dt = datetime.fromisoformat(raw.replace("Z", "+00:00"))
        return dt.timestamp(), raw
    except ValueError:
        return 0.0, raw


def _to_plain_dict(obj: Mapping[str, Any] | BaseModel) -> dict[str, Any]:
    if isinstance(obj, BaseModel):
        return obj.model_dump(mode="python")
    return dict(obj)


class PalaGuardRepository:
    """Data-access layer backed by AWS DynamoDB or an automatic in-memory fallback."""

    def __init__(
        self,
        *,
        region_name: str | None = None,
        local_in_memory: bool | None = None,
        dynamodb_resource: Any = None,
    ) -> None:
        self.clusters_table_name = os.getenv("CLUSTERS_TABLE", "PalaGuardClusters")
        self.plots_table_name = os.getenv("PLOTS_TABLE", "PalaGuardPlots")
        self.slots_table_name = os.getenv("SLOTS_TABLE", "PalaGuardSlots")
        self.evidence_table_name = os.getenv("EVIDENCE_TABLE", "PalaGuardEvidence")
        self.region_name = (
            region_name
            or os.getenv("AWS_REGION")
            or os.getenv("AWS_DEFAULT_REGION")
            or "ap-south-1"
        )

        if local_in_memory is None:
            env_flag = os.getenv("LOCAL_IN_MEMORY", "false").strip().lower()
            self.local_in_memory = env_flag in {"1", "true", "yes"}
        else:
            self.local_in_memory = bool(local_in_memory)

        self._mem_clusters: dict[str, dict[str, Any]] = {}
        self._mem_plots: dict[str, dict[str, dict[str, Any]]] = {}
        self._mem_slots: dict[str, dict[str, dict[str, Any]]] = {}
        self._mem_evidence: dict[str, dict[str, Any]] = {}

        if self.local_in_memory:
            self._dynamodb = None
            self._clusters_table = None
            self._plots_table = None
            self._slots_table = None
            self._evidence_table = None
        else:
            self._dynamodb = dynamodb_resource or boto3.resource(
                "dynamodb", region_name=self.region_name
            )
            self._clusters_table = self._dynamodb.Table(self.clusters_table_name)
            self._plots_table = self._dynamodb.Table(self.plots_table_name)
            self._slots_table = self._dynamodb.Table(self.slots_table_name)
            self._evidence_table = self._dynamodb.Table(self.evidence_table_name)

    @staticmethod
    def _query_all(table: Any, **kwargs: Any) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        resp = table.query(**kwargs)
        items.extend(resp.get("Items", []))
        while "LastEvaluatedKey" in resp:
            resp = table.query(ExclusiveStartKey=resp["LastEvaluatedKey"], **kwargs)
            items.extend(resp.get("Items", []))
        return items

    @staticmethod
    def _scan_all(table: Any, **kwargs: Any) -> list[dict[str, Any]]:
        items: list[dict[str, Any]] = []
        resp = table.scan(**kwargs)
        items.extend(resp.get("Items", []))
        while "LastEvaluatedKey" in resp:
            resp = table.scan(ExclusiveStartKey=resp["LastEvaluatedKey"], **kwargs)
            items.extend(resp.get("Items", []))
        return items

    def _seed_cluster_records(self, cluster_id: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        if cluster_id != CLUSTER_ID:
            raise ValueError(f"Unknown cluster_id: {cluster_id}")

        cluster_model = get_default_cluster()
        plot_models = get_default_plots()

        cluster_item: dict[str, Any] = {
            "cluster_id": cluster_model.id,
            **cluster_model.model_dump(mode="python"),
        }
        plot_items: list[dict[str, Any]] = [
            {
                "cluster_id": cluster_model.id,
                "plot_id": plot.id,
                **plot.model_dump(mode="python"),
                "svg_centroid": list(plot.svg_centroid),
            }
            for plot in plot_models
        ]

        if self.local_in_memory:
            self._mem_clusters[cluster_id] = copy.deepcopy(cluster_item)
            self._mem_plots[cluster_id] = {
                item["plot_id"]: copy.deepcopy(item) for item in plot_items
            }
            return copy.deepcopy(cluster_item), copy.deepcopy(plot_items)

        self._clusters_table.put_item(Item=floats_to_decimals(cluster_item))
        with self._plots_table.batch_writer() as batch:
            for item in plot_items:
                batch.put_item(Item=floats_to_decimals(item))

        return decimals_to_floats(cluster_item), [
            decimals_to_floats(item) for item in plot_items
        ]

    def ensure_seeded(self, cluster_id: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        """Return (cluster_dict, 8 plot_dicts), auto-seeding bharatpur-01 if missing."""
        if self.local_in_memory:
            cluster_item = self._mem_clusters.get(cluster_id)
            plots_map = self._mem_plots.get(cluster_id, {})
            if cluster_item is not None and len(plots_map) == 8:
                sorted_plots = sorted(plots_map.values(), key=_plot_sort_key)
                return copy.deepcopy(cluster_item), copy.deepcopy(sorted_plots)
            return self._seed_cluster_records(cluster_id)

        cluster_resp = self._clusters_table.get_item(Key={"cluster_id": cluster_id})
        cluster_item = cluster_resp.get("Item")
        plot_items = self._query_all(
            self._plots_table,
            KeyConditionExpression=Key("cluster_id").eq(cluster_id),
        )
        if cluster_item is not None and len(plot_items) == 8:
            sorted_plots = sorted(plot_items, key=_plot_sort_key)
            return decimals_to_floats(cluster_item), [
                decimals_to_floats(item) for item in sorted_plots
            ]

        # Clean up extraneous stale plot keys if corrupted count (> 8 or stray IDs)
        valid_ids = {f"plot-{i}" for i in range(1, 9)}
        stale_plots = [p for p in plot_items if p.get("plot_id") not in valid_ids]
        if stale_plots:
            with self._plots_table.batch_writer() as batch:
                for p in stale_plots:
                    batch.delete_item(
                        Key={"cluster_id": cluster_id, "plot_id": p["plot_id"]}
                    )

        return self._seed_cluster_records(cluster_id)

    def reset_and_seed(self, cluster_id: str) -> tuple[dict[str, Any], list[dict[str, Any]]]:
        """Clear cached slots and stale plots for cluster_id, then re-seed fresh defaults."""
        if cluster_id != CLUSTER_ID:
            raise ValueError(f"Unknown cluster_id: {cluster_id}")

        if self.local_in_memory:
            self._mem_slots.pop(cluster_id, None)
            self._mem_plots.pop(cluster_id, None)
            self._mem_clusters.pop(cluster_id, None)
            return self._seed_cluster_records(cluster_id)

        existing_slots = self._query_all(
            self._slots_table,
            KeyConditionExpression=Key("cluster_id").eq(cluster_id),
        )
        if existing_slots:
            with self._slots_table.batch_writer() as batch:
                for slot in existing_slots:
                    batch.delete_item(
                        Key={"cluster_id": cluster_id, "slot_key": slot["slot_key"]}
                    )

        existing_plots = self._query_all(
            self._plots_table,
            KeyConditionExpression=Key("cluster_id").eq(cluster_id),
        )
        if existing_plots:
            with self._plots_table.batch_writer() as batch:
                for plot in existing_plots:
                    batch.delete_item(
                        Key={"cluster_id": cluster_id, "plot_id": plot["plot_id"]}
                    )

        return self._seed_cluster_records(cluster_id)

    def update_plot_elevations(
        self,
        cluster_id: str,
        elevation_map: Mapping[str, Mapping[str, float]],
    ) -> None:
        """Cache Copernicus 90 m elevation_m and raw_tpi_m on plot records."""
        for plot_id, metrics in elevation_map.items():
            updates: dict[str, Any] = {}
            if "elevation_m" in metrics and metrics["elevation_m"] is not None:
                updates["elevation_m"] = float(metrics["elevation_m"])
            if "raw_tpi_m" in metrics and metrics["raw_tpi_m"] is not None:
                updates["raw_tpi_m"] = float(metrics["raw_tpi_m"])
            if not updates:
                continue

            if self.local_in_memory:
                plot_row = self._mem_plots.setdefault(cluster_id, {}).setdefault(
                    plot_id, {"cluster_id": cluster_id, "plot_id": plot_id}
                )
                plot_row.update(updates)
                continue

            expr_parts: list[str] = []
            attr_values: dict[str, Any] = {}
            for idx, (field_name, val) in enumerate(updates.items()):
                placeholder = f":v{idx}"
                expr_parts.append(f"{field_name} = {placeholder}")
                attr_values[placeholder] = floats_to_decimals(val)

            self._plots_table.update_item(
                Key={"cluster_id": cluster_id, "plot_id": plot_id},
                UpdateExpression="SET " + ", ".join(expr_parts),
                ExpressionAttributeValues=attr_values,
            )

    def get_slots(self, cluster_id: str, mode: str) -> list[dict[str, Any]]:
        """Load saved feeder pump slots for (cluster_id, mode)."""
        prefix = f"{mode}#"
        if self.local_in_memory:
            slot_map = self._mem_slots.get(cluster_id, {})
            items = [
                copy.deepcopy(v)
                for k, v in slot_map.items()
                if k.startswith(prefix)
            ]
        else:
            raw_items = self._query_all(
                self._slots_table,
                KeyConditionExpression=Key("cluster_id").eq(cluster_id)
                & Key("slot_key").begins_with(prefix),
            )
            items = [decimals_to_floats(item) for item in raw_items]

        return sorted(
            items,
            key=lambda s: (
                str(s.get("start", "")),
                str(s.get("pump_id", "")),
                str(s.get("plot_id", "")),
            ),
        )

    def save_slots(
        self,
        cluster_id: str,
        mode: str,
        slots: Sequence[PumpSlot | Mapping[str, Any]],
    ) -> None:
        """Persist feeder pump slots for (cluster_id, mode) keyed by mode#plot_id."""
        prefix = f"{mode}#"
        prepared: dict[str, dict[str, Any]] = {}
        for slot in slots:
            slot_dict = _to_plain_dict(slot)
            plot_id = str(slot_dict["plot_id"])
            slot_key = f"{prefix}{plot_id}"
            prepared[slot_key] = {
                "cluster_id": cluster_id,
                "slot_key": slot_key,
                "mode": mode,
                **slot_dict,
            }

        if self.local_in_memory:
            cluster_slots = self._mem_slots.setdefault(cluster_id, {})
            for existing_key in [k for k in cluster_slots if k.startswith(prefix)]:
                if existing_key not in prepared:
                    del cluster_slots[existing_key]
            for slot_key, item in prepared.items():
                cluster_slots[slot_key] = copy.deepcopy(item)
            return

        existing_items = self._query_all(
            self._slots_table,
            KeyConditionExpression=Key("cluster_id").eq(cluster_id)
            & Key("slot_key").begins_with(prefix),
        )
        stale_keys = [
            item["slot_key"]
            for item in existing_items
            if item["slot_key"] not in prepared
        ]

        with self._slots_table.batch_writer() as batch:
            for stale_key in stale_keys:
                batch.delete_item(Key={"cluster_id": cluster_id, "slot_key": stale_key})
            for item in prepared.values():
                batch.put_item(Item=floats_to_decimals(item))

    def save_cluster_evaluation(
        self,
        cluster_id: str,
        mode: str,
        evaluated_at: str,
        weather_summary: Mapping[str, Any] | BaseModel,
        plot_min_canopy: Mapping[str, float] | None = None,
    ) -> None:
        """Save latest cluster evaluation mode, timestamp, weather summary, and optional plot temps."""
        summary_dict = _to_plain_dict(weather_summary)

        if self.local_in_memory:
            cluster_row = self._mem_clusters.setdefault(
                cluster_id, {"cluster_id": cluster_id, "id": cluster_id}
            )
            cluster_row["mode"] = mode
            cluster_row["evaluated_at"] = evaluated_at
            cluster_row["weather_summary"] = copy.deepcopy(summary_dict)
            if plot_min_canopy:
                plots_map = self._mem_plots.setdefault(cluster_id, {})
                for pid, canopy_c in plot_min_canopy.items():
                    if pid in plots_map:
                        plots_map[pid]["min_canopy_c"] = float(canopy_c)
            return

        self._clusters_table.update_item(
            Key={"cluster_id": cluster_id},
            UpdateExpression="SET #m = :m, evaluated_at = :ea, weather_summary = :ws",
            ExpressionAttributeNames={"#m": "mode"},
            ExpressionAttributeValues={
                ":m": mode,
                ":ea": evaluated_at,
                ":ws": floats_to_decimals(summary_dict),
            },
        )
        if plot_min_canopy:
            for pid, canopy_c in plot_min_canopy.items():
                try:
                    self._plots_table.update_item(
                        Key={"cluster_id": cluster_id, "plot_id": pid},
                        UpdateExpression="SET min_canopy_c = :mc",
                        ConditionExpression="attribute_exists(plot_id)",
                        ExpressionAttributeValues={":mc": floats_to_decimals(float(canopy_c))},
                    )
                except ClientError as exc:
                    if exc.response.get("Error", {}).get("Code") != "ConditionalCheckFailedException":
                        raise

    def get_cluster_and_plot(
        self, cluster_id: str, plot_id: str
    ) -> tuple[dict[str, Any] | None, dict[str, Any] | None]:
        """Fetch raw cluster and plot rows if present without triggering auto-seeding."""
        if self.local_in_memory:
            cluster_item = self._mem_clusters.get(cluster_id)
            plot_item = self._mem_plots.get(cluster_id, {}).get(plot_id)
            return copy.deepcopy(cluster_item), copy.deepcopy(plot_item)

        c_resp = self._clusters_table.get_item(Key={"cluster_id": cluster_id})
        p_resp = self._plots_table.get_item(
            Key={"cluster_id": cluster_id, "plot_id": plot_id}
        )
        cluster_item = decimals_to_floats(c_resp["Item"]) if "Item" in c_resp else None
        plot_item = decimals_to_floats(p_resp["Item"]) if "Item" in p_resp else None
        return cluster_item, plot_item

    def save_evidence(self, record: Mapping[str, Any] | BaseModel) -> dict[str, Any]:
        """Persist a geo-tagged crop frost damage EvidenceRecord."""
        item = _to_plain_dict(record)
        evidence_id = str(item.get("evidence_id") or "").strip()
        cluster_id = str(item.get("cluster_id") or "").strip()
        if not evidence_id or not cluster_id:
            raise ValueError("Evidence record must include non-empty evidence_id and cluster_id")

        if self.local_in_memory:
            self._mem_evidence[evidence_id] = copy.deepcopy(item)
            return copy.deepcopy(item)

        self._evidence_table.put_item(Item=floats_to_decimals(item))
        return decimals_to_floats(item)

    def list_evidence(self, cluster_id: str) -> list[dict[str, Any]]:
        """List stored evidence records for a cluster, sorted newest-first by captured_at."""
        if self.local_in_memory:
            records = [
                copy.deepcopy(item)
                for item in self._mem_evidence.values()
                if item.get("cluster_id") == cluster_id
            ]
        else:
            raw_items = self._scan_all(
                self._evidence_table,
                FilterExpression=Attr("cluster_id").eq(cluster_id),
            )
            records = [decimals_to_floats(item) for item in raw_items]

        records.sort(key=_captured_at_sort_key, reverse=True)
        return records
