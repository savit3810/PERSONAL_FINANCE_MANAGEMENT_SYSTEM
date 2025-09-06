from fastapi import APIRouter # type: ignore
from models.bill import Bill # type: ignore
from database import db

router = APIRouter()

@router.post("/bills")
async def add_bill(bill: Bill):
    result = await db.bills.insert_one(bill.dict())
    return {"id": str(result.inserted_id), **bill.dict()}
