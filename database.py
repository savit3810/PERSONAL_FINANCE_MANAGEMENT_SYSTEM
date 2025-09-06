import motor.motor_asyncio # type: ignore
import os
from dotenv import load_dotenv # type: ignore

load_dotenv()

MONGO_URI = os.getenv("MONGO_URI")
DB_NAME = os.getenv("DB_NAME")

client = motor.motor_asyncio.AsyncIOMotorClient(MONGO_URI)
db = client[DB_NAME]

# Select a collection
collection = db["your_collection_name"]

# Define an async function to insert data
async def insert_document(document):
    result = await collection.insert_one(document)
    return result.inserted_id

