FROM postgres:15

# Install build dependencies for pg_uuidv7
RUN apt-get update && \
    apt-get install -y --no-install-recommends \
    build-essential \
    postgresql-server-dev-15 \
    git \
    ca-certificates && \
    rm -rf /var/lib/apt/lists/*

# Clone and build pg_uuidv7 extension
RUN cd /tmp && \
    git clone https://github.com/fboulnois/pg_uuidv7.git && \
    cd pg_uuidv7 && \
    make && \
    make install && \
    cd / && \
    rm -rf /tmp/pg_uuidv7

# Clean up build dependencies (optional, keeps image smaller)
RUN apt-get purge -y build-essential postgresql-server-dev-15 git && \
    apt-get autoremove -y && \
    apt-get clean
