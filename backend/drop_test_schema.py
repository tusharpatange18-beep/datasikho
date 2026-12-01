# =====================================================================
# drop_test_schema.py
# Deletes a test schema (and all its tables) from the Neon database.
# Used after the browser tests, which run in their own schema.
#
#   .venv\Scripts\python drop_test_schema.py browser_test
#
# It refuses to delete the real "public" schema.
# =====================================================================

import sys

from database import drop_schema

if len(sys.argv) != 2:
    print("Usage: python drop_test_schema.py <schema_name>")
    sys.exit(1)

drop_schema(sys.argv[1])
print("Deleted test schema:", sys.argv[1])
