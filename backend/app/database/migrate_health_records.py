from sqlalchemy import text

from .database import engine


def migrate():
    with engine.begin() as connection:
        tables = connection.execute(
            text(
                """
                SELECT name
                FROM sqlite_master
                WHERE type = 'table'
                AND name = 'driver_health_records'
                """
            )
        ).fetchall()

        if tables:
            print("driver_health_records table already exists.")
            return

        connection.execute(
            text(
                """
                CREATE TABLE driver_health_records (
                    id INTEGER PRIMARY KEY,
                    user_id INTEGER NOT NULL,
                    drowsy BOOLEAN NOT NULL DEFAULT 0,
                    eye_status VARCHAR(50) NOT NULL DEFAULT 'unknown',
                    drowsiness_duration FLOAT NOT NULL DEFAULT 0.0,
                    emotion VARCHAR(50) NOT NULL DEFAULT 'Unknown',
                    emotion_confidence FLOAT NOT NULL DEFAULT 0.0,
                    face_detected BOOLEAN NOT NULL DEFAULT 0,
                    latitude FLOAT,
                    longitude FLOAT,
                    created_at DATETIME NOT NULL,
                    FOREIGN KEY(user_id) REFERENCES users(id)
                )
                """
            )
        )

        connection.execute(
            text(
                """
                CREATE INDEX ix_driver_health_records_user_id
                ON driver_health_records(user_id)
                """
            )
        )

        connection.execute(
            text(
                """
                CREATE INDEX ix_driver_health_records_created_at
                ON driver_health_records(created_at)
                """
            )
        )

        print("driver_health_records table created successfully.")


if __name__ == "__main__":
    migrate()