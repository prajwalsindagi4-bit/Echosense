"""EchoSense Setup Script — Run the Supabase database migration.

Usage:
    cd backend
    python setup_db.py

This script connects to your Supabase project and runs the SQL migration
to create all required tables. It uses the service role key (admin).
"""

import os
import sys
from dotenv import load_dotenv

load_dotenv()


def main():
    url = os.getenv("SUPABASE_URL", "")
    key = os.getenv("SUPABASE_SERVICE_KEY", "")

    if not url or not key:
        print("ERROR: SUPABASE_URL and SUPABASE_SERVICE_KEY must be set in .env")
        sys.exit(1)

    print(f"Supabase URL: {url}")
    print("Connecting with service role key...")

    try:
        from supabase import create_client
        client = create_client(url, key)
    except Exception as e:
        print(f"ERROR: Failed to create Supabase client: {e}")
        sys.exit(1)

    # Read the migration SQL
    migration_path = os.path.join(
        os.path.dirname(__file__), "..", "database", "migrations", "001_initial_schema.sql"
    )
    if not os.path.exists(migration_path):
        print(f"ERROR: Migration file not found: {migration_path}")
        sys.exit(1)

    with open(migration_path, "r") as f:
        sql = f.read()

    print(f"Loaded migration: {migration_path}")
    print(f"SQL length: {len(sql)} characters")
    print()
    print("NOTE: The Supabase Python client cannot execute raw DDL SQL directly.")
    print("You need to run the migration in one of these ways:")
    print()
    print("  OPTION 1 (Recommended): Supabase Dashboard")
    print("    1. Go to https://supabase.com/dashboard")
    print("    2. Open your project")
    print("    3. Go to SQL Editor (left sidebar)")
    print("    4. Click 'New Query'")
    print("    5. Paste the contents of:")
    print(f"       {os.path.abspath(migration_path)}")
    print("    6. Click 'Run'")
    print()
    print("  OPTION 2: Supabase CLI")
    print("    supabase db push")
    print()

    # Try to verify tables exist by querying them
    print("Checking if tables already exist...")
    tables = ["profiles", "sound_profiles", "sound_samples",
              "detection_settings", "desktop_devices", "detection_events",
              "user_preferences"]

    for table in tables:
        try:
            result = client.table(table).select("*", count="exact").limit(0).execute()
            count = result.count if result.count is not None else "?"
            print(f"  [OK] {table} (rows: {count})")
        except Exception as e:
            err_str = str(e)
            if "does not exist" in err_str or "42P01" in err_str:
                print(f"  [MISSING] {table} — needs migration")
            else:
                print(f"  [ERROR] {table}: {e}")

    print()
    print("If tables are MISSING, run the migration SQL in the Supabase SQL Editor.")
    print("If all tables show [OK], your database is ready!")


if __name__ == "__main__":
    main()
