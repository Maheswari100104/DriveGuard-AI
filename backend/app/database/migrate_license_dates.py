from sqlalchemy import text

from app.database.database import engine


def migrate():
    with engine.begin() as connection:

        columns = connection.execute(
            text(
                "PRAGMA table_info(driver_profiles)"
            )
        ).fetchall()

        existing_columns = {
            column[1]
            for column in columns
        }

        if "license_valid_from" not in existing_columns:
            connection.execute(
                text(
                    """
                    ALTER TABLE driver_profiles
                    ADD COLUMN license_valid_from DATE
                    """
                )
            )

        if "license_expiry_date" not in existing_columns:
            connection.execute(
                text(
                    """
                    ALTER TABLE driver_profiles
                    ADD COLUMN license_expiry_date DATE
                    """
                )
            )

    print(
        "License date migration completed successfully."
    )


if __name__ == "__main__":
    migrate()