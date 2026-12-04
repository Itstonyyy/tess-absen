import sqlite3

source = sqlite3.connect(
    "file:prisma/custom.db?mode=ro",
    uri=True
)

def sql_value(value):
    if value is None:
        return "NULL"
    if isinstance(value, bool):
        return "1" if value else "0"
    if isinstance(value, (int, float)):
        return str(value)
    if isinstance(value, bytes):
        return "X'" + value.hex() + "'"
    return "'" + str(value).replace("'", "''") + "'"

def export_table(table):
    columns = [
        row[1] for row in source.execute(
            f"PRAGMA table_info({table})"
        ).fetchall()
    ]

    rows = source.execute(
        f"SELECT * FROM {table}"
    ).fetchall()

    statements = []

    for row in rows:
        column_names = ", ".join(
            '"' + column + '"' for column in columns
        )
        values = ", ".join(sql_value(value) for value in row)

        statements.append(
            f"INSERT OR IGNORE INTO {table} "
            f"({column_names}) VALUES ({values});"
        )

    return statements, len(rows)

sql = []
jabatan_sql, jabatan_count = export_table("jabatans")
employee_sql, employee_count = export_table("employees")

sql.extend(jabatan_sql)
sql.extend(employee_sql)

with open("d1-accounts-seed.sql", "w", encoding="utf-8") as file:
    file.write("\n".join(sql))

print("File SQL berhasil dibuat.")
print("Jumlah jabatan:", jabatan_count)
print("Jumlah akun:", employee_count)
print("File: d1-accounts-seed.sql")

source.close()
