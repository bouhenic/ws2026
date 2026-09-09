#!/bin/sh
# Wrapper autour du docker-entrypoint.sh officiel de l'image nginx.
#
# Problème résolu : le conteneur certbot renouvelle le certificat (volume
# `letsencrypt` partagé) mais ne redémarre jamais nginx — nginx continue de
# servir l'ancien certificat jusqu'à un restart manuel. Ici, on démarre nginx
# normalement (le script officiel gère le templating envsubst) puis on
# recharge périodiquement sa config pour prendre en compte un certificat
# renouvelé, sans coupure de service (`nginx -s reload`).
set -e

/docker-entrypoint.sh nginx -g "daemon off;" &
NGINX_PID=$!

trap 'kill -TERM "$NGINX_PID" 2>/dev/null' TERM INT

(
    while true; do
        sleep 21600 # 6h — certbot vérifie le renouvellement toutes les 12h
        kill -HUP "$NGINX_PID" 2>/dev/null || true
    done
) &
RELOAD_PID=$!

wait "$NGINX_PID"
kill "$RELOAD_PID" 2>/dev/null || true
