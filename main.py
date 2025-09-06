from fastapi import FastAPI # type: ignore
from routes import user_routes, bill_routes, goal_routes # type: ignore
from fastapi.middleware.cors import CORSMiddleware # type: ignore

app = FastAPI()

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Replace with frontend origin in production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Routers
app.include_router(user_routes.router, prefix="/api")
app.include_router(bill_routes.router, prefix="/api")
app.include_router(goal_routes.router, prefix="/api")
