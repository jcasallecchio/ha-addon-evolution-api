# Evolution API for Home Assistant

Unofficial add-on packaging of the official Evolution API v2.3.8. See the [setup, database commands, and add-on option glossary](DOCS.md).

The API and upstream Manager are exposed on TCP port 8080. Use the Supervisor option schema and set an existing PostgreSQL or MySQL/MariaDB database. MariaDB 11.8.9 and PostgreSQL 16 are tested in CI. Full HAOS restore remains pending a controlled restore test. Only amd64 is currently declared.
