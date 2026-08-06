#!/bin/bash

set -e

mkdir -p certs/nats
cd certs/nats

echo "Generating Intellisolar CRM NATS certificates..."

# Root CA
openssl genrsa -out ca-key.pem 4096

openssl req -x509 -new -nodes \
-key ca-key.pem \
-sha256 -days 3650 \
-out ca-cert.pem \
-subj "/C=IN/ST=Gujarat/L=Surat/O=Intellisolar/OU=CRM/CN=Intellisolar Root CA"

# Server key
openssl genrsa -out server-key.pem 2048

openssl req -new \
-key server-key.pem \
-out server.csr \
-subj "/C=IN/ST=Gujarat/L=Surat/O=Intellisolar/OU=NATS/CN=nats.intellisolar.internal"

# Sign certificate
openssl x509 -req \
-in server.csr \
-CA ca-cert.pem \
-CAkey ca-key.pem \
-CAcreateserial \
-out server-cert.pem \
-days 365 \
-sha256 \
-extfile <(printf "subjectAltName=DNS:localhost,DNS:nats,DNS:intellisolar-crm-nats,IP:127.0.0.1")

# Client cert
openssl genrsa -out client-key.pem 2048

openssl req -new \
-key client-key.pem \
-out client.csr \
-subj "/C=IN/ST=Gujarat/L=Surat/O=Intellisolar/OU=Clients/CN=intellisolar-nats-client"

openssl x509 -req \
-in client.csr \
-CA ca-cert.pem \
-CAkey ca-key.pem \
-CAcreateserial \
-out client-cert.pem \
-days 365 \
-sha256

rm *.csr *.srl

chmod 600 *.pem

echo "Certificates generated successfully."