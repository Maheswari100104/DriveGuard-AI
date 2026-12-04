import sqlite3

connection = sqlite3.connect("data/driveguard.db")

print("========== TABLES ==========")

tables = connection.execute(
    "SELECT name FROM sqlite_master "
    "WHERE type='table' "
    "ORDER BY name"
).fetchall()

for table in tables:
    print(table[0])

print("\n========== DRIVER PROFILE ==========")

columns = connection.execute(
    "PRAGMA table_info(driver_profiles)"
).fetchall()

for column in columns:
    print(column)

connection.close()