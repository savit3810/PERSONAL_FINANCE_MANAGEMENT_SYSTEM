from pydantic import BaseModel # type: ignore

class Goal(BaseModel):
    title: str
    target_amount: float
    current_amount: float
    deadline: str
