import sqlite3
from pathlib import Path


# =========================================================
# DATABASE LOCATION
# =========================================================

BASE_DIR = Path(__file__).resolve().parent

DATABASE_PATH = (
    BASE_DIR
    / "data"
    / "driveguard.db"
)


# =========================================================
# CONNECT TO DATABASE
# =========================================================

connection = sqlite3.connect(
    DATABASE_PATH
)

cursor = connection.cursor()


# =========================================================
# CHECK EXISTING COLUMNS
# =========================================================

cursor.execute(
    "PRAGMA table_info(driver_profiles)"
)

columns = {
    row[1]
    for row in cursor.fetchall()
}


# =========================================================
# ADD LICENSE VALID FROM
# =========================================================

if "license_valid_from" not in columns:

    cursor.execute(
        """
        ALTER TABLE driver_profiles
        ADD COLUMN license_valid_from DATE
        """
    )

    print(
        "Added: license_valid_from"
    )

else:

    print(
        "Already exists: license_valid_from"
    )


# =========================================================
# ADD LICENSE EXPIRY DATE
# =========================================================

if "license_expiry_date" not in columns:

    cursor.execute(
        """
        ALTER TABLE driver_profiles
        ADD COLUMN license_expiry_date DATE
        """
    )

    print(
        "Added: license_expiry_date"
    )

else:

    print(
        "Already exists: license_expiry_date"
    )


# =========================================================
# SAVE CHANGES
# =========================================================

connection.commit()

connection.close()


print(
    "\nDatabase update completed successfully."
)