from fastapi import APIRouter # type: ignore
from models.goal import Goal # type: ignore
from database import db

router = APIRouter()

@router.post("/goals")
async def add_goal(goal: Goal):
    await db.goals.insert_one(goal.dict())
    return {"message": "Goal added"}
