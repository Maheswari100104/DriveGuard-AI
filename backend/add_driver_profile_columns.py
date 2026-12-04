import sqlite3
from pathlib import Path


BASE_DIR = Path(__file__).resolve().parent
DATABASE_PATH = BASE_DIR / "data" / "driveguard.db"


connection = sqlite3.connect(DATABASE_PATH)
cursor = connection.cursor()


cursor.execute("PRAGMA table_info(driver_profiles)")
columns = {row[1] for row in cursor.fetchall()}


if "admin_user_id" not in columns:
    cursor.execute("""
        ALTER TABLE driver_profiles
        ADD COLUMN admin_user_id INTEGER
    """)
    print("Added: admin_user_id")
else:
    print("Already exists: admin_user_id")


if "license_valid_from" not in columns:
    cursor.execute("""
        ALTER TABLE driver_profiles
        ADD COLUMN license_valid_from DATE
    """)
    print("Added: license_valid_from")
else:
    print("Already exists: license_valid_from")


if "license_expiry_date" not in columns:
    cursor.execute("""
        ALTER TABLE driver_profiles
        ADD COLUMN license_expiry_date DATE
    """)
    print("Added: license_expiry_date")
else:
    print("Already exists: license_expiry_date")


connection.commit()
connection.close()


print("\nDatabase update completed successfully.")