.PHONY: up test test-backend test-frontend

up:
	docker compose up --build

test: test-backend test-frontend

test-backend:
	cd backend && python -m pytest -q

test-frontend:
	cd frontend && npm test
