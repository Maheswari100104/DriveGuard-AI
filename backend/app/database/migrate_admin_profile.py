from sqlalchemy import inspect
from sqlalchemy import text

from .database import engine


def migrate():
    print("Checking DriveGuard admin profile database...")

    inspector = inspect(engine)
    tables = inspector.get_table_names()

    if "admin_profiles" not in tables:
        print("Creating admin_profiles table...")

        with engine.begin() as connection:
            connection.execute(
                text(
                    """
                    CREATE TABLE admin_profiles (
                        id INTEGER NOT NULL PRIMARY KEY,
                        user_id INTEGER NOT NULL UNIQUE,
                        full_name VARCHAR(150) NOT NULL,
                        company_name VARCHAR(200) NOT NULL,
                        phone VARCHAR(30) NOT NULL,
                        address TEXT NOT NULL,
                        created_at DATETIME NOT NULL,
                        FOREIGN KEY(user_id) REFERENCES users(id)
                    )
                    """
                )
            )

        print("admin_profiles table created.")
    else:
        print("admin_profiles table already exists.")

    print("Admin profile migration complete.")


if __name__ == "__main__":
    migrate()