#!/bin/sh
set -eu

attempt=0
until php -r '
try {
    new PDO(
        "mysql:host=" . getenv("COFFEE_DB_HOST") . ";dbname=" . getenv("COFFEE_DB_NAME"),
        getenv("COFFEE_DB_USER"),
        getenv("COFFEE_DB_PASSWORD")
    );
    exit(0);
} catch (Throwable $e) {
    exit(1);
}
'; do
    attempt=$((attempt + 1))
    if [ "$attempt" -ge 30 ]; then
        echo "Coffee Tracker database did not become available." >&2
        exit 1
    fi
    sleep 2
done

php /var/www/html/database/seeds/seed-demo-if-empty.php
exec apache2-foreground
