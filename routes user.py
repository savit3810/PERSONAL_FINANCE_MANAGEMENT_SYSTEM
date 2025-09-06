from fastapi import APIRouter # type: ignore
from models.user import User # type: ignore
from database import db

router = APIRouter()

@router.post("/users")
async def create_user(user: User):
    await db.users.insert_one(user.dict())
    return {"message": "User created"}
