"""The FastAPI app. Run with `uvicorn backend.main:app`."""

import json
from contextlib import asynccontextmanager

from fastapi import APIRouter, FastAPI

from backend import activities, contacts, dashboard, deals, organizations, seed


@asynccontextmanager
async def lifespan(_app: FastAPI):
    seed.seed_if_new()
    yield


app = FastAPI(title="Accountable", lifespan=lifespan)
api = APIRouter(prefix="/api")


@api.get("/health", tags=["health"])
def health() -> dict[str, str]:
    return {"status": "ok"}


for feature in (dashboard, organizations, contacts, deals, activities):
    api.include_router(feature.router)
app.include_router(api)


if __name__ == "__main__":
    # `npm run gen:api` reads this to generate the frontend's types.
    print(json.dumps(app.openapi()))
