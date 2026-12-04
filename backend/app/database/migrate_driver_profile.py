from sqlalchemy import inspect
from sqlalchemy import text

from .database import engine


def migrate_driver_profile():
    print("Checking driver_profiles table...")

    inspector = inspect(engine)

    existing_columns = {
        column["name"]
        for column in inspector.get_columns(
            "driver_profiles"
        )
    }

    with engine.begin() as connection:

        # -------------------------------------------------
        # VEHICLE REGISTRATION
        # -------------------------------------------------

        if "vehicle_registration" not in existing_columns:

            print(
                "Adding vehicle_registration column..."
            )

            connection.execute(
                text(
                    """
                    ALTER TABLE driver_profiles
                    ADD COLUMN vehicle_registration
                    VARCHAR(50)
                    """
                )
            )

        else:

            print(
                "vehicle_registration already exists."
            )

        # -------------------------------------------------
        # DRIVER TYPE
        # -------------------------------------------------

        if "driver_type" not in existing_columns:

            print(
                "Adding driver_type column..."
            )

            connection.execute(
                text(
                    """
                    ALTER TABLE driver_profiles
                    ADD COLUMN driver_type
                    VARCHAR(30)
                    NOT NULL
                    DEFAULT 'traveler'
                    """
                )
            )

        else:

            print(
                "driver_type already exists."
            )

    print(
        "Driver profile database migration completed."
    )


if __name__ == "__main__":
    migrate_driver_profile()