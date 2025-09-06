from pydantic import BaseModel, EmailStr # type: ignore

class User(BaseModel):
    name: str
    email: EmailStr

