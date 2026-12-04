
import sqlite3
from pathlib import Path

DATABASE_PATH = (
    Path(__file__).resolve().parent
    / "data"
    / "driveguard.db"
)

new_columns = {
    "license_valid_from": "DATE",
    "license_expiry_date": "DATE",
    "license_document_path": "VARCHAR(500)",
    "license_verification_status": (
        "VARCHAR(30) NOT NULL DEFAULT 'not_submitted'"
    ),
    "license_rejection_reason": "TEXT",
}

connection = sqlite3.connect(DATABASE_PATH)

try:
    cursor = connection.cursor()

    existing_columns = {
        row[1]
        for row in cursor.execute(
            "PRAGMA table_info(driver_profiles)"
        ).fetchall()
    }

    if not existing_columns:
        raise RuntimeError(
            "driver_profiles table was not found."
        )

    for column_name, column_type in new_columns.items():
        if column_name in existing_columns:
            print(f"Already exists: {column_name}")
        else:
            cursor.execute(
                f"ALTER TABLE driver_profiles "
                f"ADD COLUMN {column_name} {column_type}"
            )
            print(f"Added: {column_name}")

    connection.commit()
    print("\nDatabase update completed successfully.")

except Exception:
    connection.rollback()
    raise

finally:
    connection.close()
