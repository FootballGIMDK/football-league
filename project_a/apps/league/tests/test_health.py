import pytest


def test_health_endpoint(client):
    response = client.get("/health/")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.django_db
def test_home_page_opens(client):
    response = client.get("/uk/")
    assert response.status_code == 200
