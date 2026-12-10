"""Re-encrypt personal data with the active key. Usage: add the new key to ENCRYPTION_KEYS,
set ENCRYPTION_ACTIVE_KEY to its id, restart, then run: python scripts/rotate_encryption_key.py"""
import asyncio
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
from core import ACTIVE_KEY, db, decrypt, encrypt  # noqa: E402

FIELDS = {"leads": ["phone_enc", "email_enc", "address_enc"], "waiting_list": ["phone_enc", "email_enc"]}


async def main():
    for coll, fields in FIELDS.items():
        count = 0
        async for doc in db[coll].find({}, {"_id": 0, "id": 1, **{f: 1 for f in fields}}):
            updates = {f: encrypt(decrypt(doc[f])) for f in fields if doc.get(f) and not doc[f].startswith(ACTIVE_KEY + ":")}
            if updates:
                await db[coll].update_one({"id": doc["id"]}, {"$set": updates})
                count += 1
        print(f"{coll}: {count} dokumen dienkripsi ulang")


asyncio.run(main())
