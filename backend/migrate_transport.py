import sqlite3

DATABASE_PATH = "data/driveguard.db"


def column_exists(connection, table_name, column_name):
    columns = connection.execute(
        f"PRAGMA table_info({table_name})"
    ).fetchall()

    return any(
        column[1] == column_name
        for column in columns
    )


def table_exists(connection, table_name):
    result = connection.execute(
        """
        SELECT name
        FROM sqlite_master
        WHERE type = 'table'
        AND name = ?
        """,
        (table_name,),
    ).fetchone()

    return result is not None


connection = sqlite3.connect(DATABASE_PATH)

try:

    print("Starting transport database migration...")

    # =====================================================
    # TRANSPORT ORGANIZATIONS
    # =====================================================

    if not table_exists(
        connection,
        "transport_organizations",
    ):

        connection.execute(
            """
            CREATE TABLE transport_organizations (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                name VARCHAR(200) NOT NULL,

                organization_code VARCHAR(50)
                    NOT NULL UNIQUE,

                location VARCHAR(200) NOT NULL,

                phone VARCHAR(30),

                admin_user_id INTEGER,

                created_at DATETIME NOT NULL,

                FOREIGN KEY (admin_user_id)
                    REFERENCES users(id)
            )
            """
        )

        print(
            "Created table: "
            "transport_organizations"
        )

    else:

        print(
            "Table already exists: "
            "transport_organizations"
        )

    # =====================================================
    # VEHICLES
    # =====================================================

    if not table_exists(
        connection,
        "vehicles",
    ):

        connection.execute(
            """
            CREATE TABLE vehicles (

                id INTEGER PRIMARY KEY AUTOINCREMENT,

                organization_id INTEGER NOT NULL,

                vehicle_type VARCHAR(50) NOT NULL,

                registration_number VARCHAR(50)
                    NOT NULL UNIQUE,

                brand VARCHAR(100),

                model VARCHAR(100),

                assigned_driver_id INTEGER,

                created_at DATETIME NOT NULL,

                FOREIGN KEY (organization_id)
                    REFERENCES transport_organizations(id),

                FOREIGN KEY (assigned_driver_id)
                    REFERENCES users(id)
            )
            """
        )

        print(
            "Created table: vehicles"
        )

    else:

        print(
            "Table already exists: vehicles"
        )

    # =====================================================
    # DRIVER PROFILE → ORGANIZATION
    # =====================================================

    if not column_exists(
        connection,
        "driver_profiles",
        "organization_id",
    ):

        connection.execute(
            """
            ALTER TABLE driver_profiles
            ADD COLUMN organization_id INTEGER
            """
        )

        print(
            "Added column: "
            "driver_profiles.organization_id"
        )

    else:

        print(
            "Column already exists: "
            "driver_profiles.organization_id"
        )

    # =====================================================
    # DRIVER PROFILE → ASSIGNED VEHICLE
    # =====================================================

    if not column_exists(
        connection,
        "driver_profiles",
        "assigned_vehicle_id",
    ):

        connection.execute(
            """
            ALTER TABLE driver_profiles
            ADD COLUMN assigned_vehicle_id INTEGER
            """
        )

        print(
            "Added column: "
            "driver_profiles.assigned_vehicle_id"
        )

    else:

        print(
            "Column already exists: "
            "driver_profiles.assigned_vehicle_id"
        )

    # =====================================================
    # INDEXES
    # =====================================================

    connection.execute(
        """
        CREATE INDEX IF NOT EXISTS
        ix_transport_organizations_code
        ON transport_organizations(
            organization_code
        )
        """
    )

    connection.execute(
        """
        CREATE INDEX IF NOT EXISTS
        ix_vehicles_organization_id
        ON vehicles(
            organization_id
        )
        """
    )

    connection.execute(
        """
        CREATE INDEX IF NOT EXISTS
        ix_vehicles_assigned_driver_id
        ON vehicles(
            assigned_driver_id
        )
        """
    )

    connection.execute(
        """
        CREATE INDEX IF NOT EXISTS
        ix_driver_profiles_organization_id
        ON driver_profiles(
            organization_id
        )
        """
    )

    connection.execute(
        """
        CREATE INDEX IF NOT EXISTS
        ix_driver_profiles_assigned_vehicle_id
        ON driver_profiles(
            assigned_vehicle_id
        )
        """
    )

    connection.commit()

    print()
    print("========================================")
    print("Transport migration completed!")
    print("========================================")

except Exception as error:

    connection.rollback()

    print()
    print("Migration failed:")
    print(error)

    raise

finally:

    connection.close()