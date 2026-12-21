#!/bin/sh

set -eu
umask 077

if [ ! -f /app/keystore.jks ]; then
    keytool -genkeypair \
        -alias musicfever \
        -keyalg RSA \
        -keysize 2048 \
        -validity 365 \
        -storetype JKS \
        -keystore /app/keystore.jks \
        -storepass:env SSL_KEYSTORE_PASSWORD \
        -keypass:env SSL_KEY_PASSWORD \
        -dname "CN=localhost" \
        -ext "SAN=dns:localhost,ip:127.0.0.1" \
        -noprompt
fi

exec java -jar /app/app.jar