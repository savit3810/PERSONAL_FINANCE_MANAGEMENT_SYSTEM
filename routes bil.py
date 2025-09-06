routes bill 
from fastapi import APIRouter
from models.bill import Bill
from database import db

router = APIRouter()

@router.post("/bills")
async def add_bill(bill: Bill):
    result = await db.bills.insert_one(bill.dict())
    return {"id": str(result.inserted_id), **bill.dict()}
