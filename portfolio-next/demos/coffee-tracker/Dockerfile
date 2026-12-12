FROM php:8.3-apache

RUN apt-get update \
    && apt-get install -y --no-install-recommends libjpeg62-turbo-dev libpng-dev libwebp-dev \
    && docker-php-ext-configure gd --with-jpeg --with-webp \
    && docker-php-ext-install -j"$(nproc)" gd pdo_mysql \
    && rm -rf /var/lib/apt/lists/*
COPY . /var/www/html
COPY docker-entrypoint.sh /usr/local/bin/coffee-tracker-entrypoint
COPY coffee-tracker.ini /usr/local/etc/php/conf.d/coffee-tracker.ini
RUN chmod +x /usr/local/bin/coffee-tracker-entrypoint

ENTRYPOINT ["/usr/local/bin/coffee-tracker-entrypoint"]
