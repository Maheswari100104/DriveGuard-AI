
from sqlalchemy import inspect, text

from app.database.database import engine
import app.database.models  # Ensure the models are loaded


def update_license_columns():
    inspector = inspect(engine)

    if not inspector.has_table("driver_profiles"):
        print("ERROR: driver_profiles table was not found.")
        return

    existing_columns = {
        column["name"]
        for column in inspector.get_columns("driver_profiles")
    }

    new_columns = {
        "license_document_path": "VARCHAR(500)",
        "license_verification_status": (
            "VARCHAR(30) NOT NULL DEFAULT 'not_submitted'"
        ),
        "license_rejection_reason": "TEXT",
    }

    with engine.begin() as connection:
        for column_name, column_type in new_columns.items():
            if column_name not in existing_columns:
                connection.execute(
                    text(
                        f"ALTER TABLE driver_profiles "
                        f"ADD COLUMN {column_name} {column_type}"
                    )
                )
                print(f"Added column: {column_name}")
            else:
                print(f"Already exists: {column_name}")

    print("Licence database update completed.")


if __name__ == "__main__":
    update_license_columns()
