from sqlalchemy import inspect, text

from .database import Base
from .database import engine

from . import models


def migrate_emergency_events_table():
    """
    Add latitude and longitude columns to the existing
    emergency_events table if they do not already exist.
    """

    inspector = inspect(engine)

    # Check whether emergency_events table exists
    tables = inspector.get_table_names()

    if "emergency_events" not in tables:
        print("emergency_events table does not exist yet.")
        return

    # Get existing columns
    columns = inspector.get_columns("emergency_events")
    column_names = {column["name"] for column in columns}

    with engine.begin() as connection:

        if "latitude" not in column_names:
            print("Adding latitude column...")
            connection.execute(
                text(
                    "ALTER TABLE emergency_events "
                    "ADD COLUMN latitude REAL"
                )
            )
            print("latitude column added.")

        else:
            print("latitude column already exists.")

        if "longitude" not in column_names:
            print("Adding longitude column...")
            connection.execute(
                text(
                    "ALTER TABLE emergency_events "
                    "ADD COLUMN longitude REAL"
                )
            )
            print("longitude column added.")

        else:
            print("longitude column already exists.")


def initialize_database():
    print("Creating DriveGuard database...")

    # Create tables that do not exist
    Base.metadata.create_all(
        bind=engine
    )

    # Update existing emergency_events table
    migrate_emergency_events_table()

    print("DriveGuard database ready.")


if __name__ == "__main__":
    initialize_database()