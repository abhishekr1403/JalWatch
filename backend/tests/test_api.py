import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture(scope="module")
def client():
    with TestClient(app) as test_client:
        yield test_client


def test_health(client):
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["data_ready"] is True


def test_stations(client):
    response = client.get("/api/v1/stations")

    assert response.status_code == 200
    assert len(response.json()) == 100


def test_station_details(client):
    stations = client.get("/api/v1/stations").json()

    station_id = stations[0]["station_id"]

    response = client.get(
        f"/api/v1/stations/{station_id}"
    )

    assert response.status_code == 200
    assert response.json()["station_id"] == station_id


def test_station_history(client):
    stations = client.get("/api/v1/stations").json()

    station_id = stations[0]["station_id"]

    response = client.get(
        f"/api/v1/stations/{station_id}/history?days=30"
    )

    assert response.status_code == 200
    assert len(response.json()["observations"]) == 30


def test_station_availability(client):
    stations = client.get("/api/v1/stations").json()

    station_id = stations[0]["station_id"]

    response = client.get(
        f"/api/v1/stations/{station_id}/availability"
    )

    assert response.status_code == 200
    assert isinstance(response.json()["available"], bool)


def test_unknown_station(client):
    response = client.post(
        "/api/v1/predictions",
        json={"station_id": "invalid-station"}
    )

    assert response.status_code == 404


def test_invalid_prediction_request(client):
    response = client.post(
        "/api/v1/predictions",
        json={}
    )

    assert response.status_code == 422


def test_prediction(client):
    stations = client.get("/api/v1/stations").json()

    for station in stations:

        response = client.post(
            "/api/v1/predictions",
            json={"station_id": station["station_id"]}
        )

        if response.status_code == 503:
            continue

        assert response.status_code == 200

        result = response.json()

        assert result["risk_class"] in [
            "Normal", "Moderate", "High"
        ]

        assert abs(
            sum(result["class_scores"].values()) - 1
        ) < 1e-6

        return

    pytest.skip("No fresh forecast available.")