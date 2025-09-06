from pydantic import BaseModel # type: ignore
from typing import Optional

class Bill(BaseModel):
    name: str
    amount: float
    due_date: str
    status: Optional[str] = "Pending"
